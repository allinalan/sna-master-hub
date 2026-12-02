/**
 * Sharp Ninja Academy — Master Hub shared storage
 * ─────────────────────────────────────────────────────────────────────────
 * Gives the hub (https://allinalan.github.io/sna-master-hub/) one shared copy
 * of its data so Alan and Ben both see each other's edits.
 *
 * SETUP — about three minutes, once:
 *   1. script.google.com  ▸  New project  ▸  paste this whole file over
 *      whatever is there  ▸  name it "SNA Hub Sync".
 *   2. Run  setup()  once. Approve the permission prompt (it's your own
 *      script asking to make a spreadsheet). The Execution log prints the
 *      new sheet's URL — that's where the data will live.
 *   3. Deploy ▸ New deployment ▸ type "Web app"
 *        Execute as:      Me
 *        Who has access:  Anyone
 *      ▸ Deploy ▸ copy the /exec URL.
 *   4. Send that URL to Claude (or paste it into SYNC.url in index.html).
 *
 * If you ever change this file, you must Deploy ▸ Manage deployments ▸ edit ▸
 * New version, or the web app keeps serving the old code.
 *
 * WHO MAY DO WHAT (2026-11-30). This file and the hub page are public, so
 * nothing in them can be a secret; the shared word that used to gate this
 * script is no longer read at all. The rules are the SNA auth v2 block below
 * (the same text in the Skills and check-in scripts). Script Properties hold
 * the secrets: COACH_KEY (22+ random characters; the Money script holds the
 * same as MONEY_KEY), REP_LINK_SECRET (the same value in all three scripts),
 * REP_LINK_SECRET_PREV + REP_LINK_SECRET_PREV_UNTIL during a rotation, and
 * REP_LINK_REGISTRY_ID (the private "SNA Rep Links" sheet: each mentee's link
 * version and revocation).
 *   GET                              the call calendar, topic tiers, the
 *                                    default call time and, per call, its
 *                                    make-up assignment and program, for
 *                                    anyone: what the mentee dashboards, the
 *                                    check-in script and the Mac jobs read.
 *                                    No notes, no names or RepIDs, no
 *                                    check-in squares or roll marks.
 *   POST {action:'read', key}        the whole hub copy (the coaches)
 *   POST {action:'read', rep, k}     the public part plus that mentee's own
 *                                    check-in squares and attendance marks
 *   POST {action:'save', key, baseRev, by, data}   replace the copy (coaches)
 *   POST {action:'repLinks', key, repIds}          signed dashboard links
 * Anything else is {ok:false, error:'unauthorized'} and nothing is written.
 */

var API = 3;   // 3 = SNA auth v2 (versioned, expiring links; registry; rotation; attempt limits). 2 = the first coach-key/signed-link copy. No "api" = the shared-word one.

/* What leaves this script without a coach key: an allow-list per object.
   Calendar notes (mainNotes, extra[].notes), the planning alternates
   (alt, altPresenter) and everything else in the hub copy stay private. */
var PUBLIC_CALL = ['date', 'time', 'topic', 'presenter', 'status', 'track', 'cid'];
var PUBLIC_EXTRA = ['cid', 'type', 'date', 'time', 'topic', 'presenter', 'speaker'];
var PUBLIC_ROLL = ['makeup', 'for'];                 // per call: its make-up assignment id and program, no RepIDs
var REP_ROLL = ['done', 'skip', 'makeup', 'for'];

// Filled in by setup(). Don't edit by hand.
var PROP_SHEET = 'HUB_SHEET_ID';
var TAB = 'HubData';
var CHUNK = 40000;          // a cell holds ~50k chars; leave headroom

/* ── one-time setup ─────────────────────────────────────────────────── */
function setup() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty(PROP_SHEET);
  var ss;
  if (id) {
    ss = SpreadsheetApp.openById(id);
    Logger.log('Already set up. Reusing: ' + ss.getUrl());
  } else {
    ss = SpreadsheetApp.create('SNA Master Hub Data');
    props.setProperty(PROP_SHEET, ss.getId());
    Logger.log('Created: ' + ss.getUrl());
  }
  var sh = ss.getSheetByName(TAB) || ss.insertSheet(TAB);
  if (!sh.getRange('A1').getValue()) {
    sh.getRange('A1:B4').setValues([
      ['rev', 0], ['updated', ''], ['by', ''], ['json', '']
    ]);
    sh.getRange('A1:A4').setFontWeight('bold');
    sh.setColumnWidth(1, 90);
  }
  // The JSON chunks live in B4 and below. Plain-text format so Sheets never
  // treats a chunk as a formula, number, date or boolean. Safe to re-run.
  sh.getRange(4, 2, sh.getMaxRows() - 3, 1).setNumberFormat('@');
  Logger.log('Tab "' + TAB + '" ready.');
  Logger.log('NEXT: Deploy > New deployment > Web app > Execute as Me, Access Anyone.');
  authSetupNotes_().forEach(function (n) { Logger.log('AND: Project Settings > Script properties: ' + n); });
  return ss.getUrl();
}

function sheet_() {
  var id = PropertiesService.getScriptProperties().getProperty(PROP_SHEET);
  if (!id) throw new Error('Run setup() first');
  return SpreadsheetApp.openById(id).getSheetByName(TAB);
}

/* ── read ───────────────────────────────────────────────────────────── */
function doGet(e) {
  try {
    var cur = current_(sheet_());
    return json_({ ok: true, api: API, rev: cur.rev, data: publicView_(cur.data) });
  } catch (err) {
    return json_({ ok: false, api: API, error: String(err) });
  }
}

/* ── read with a key or a link, and write ───────────────────────────── */
function doPost(e) {
  var body;
  try {
    body = JSON.parse(e.postData.contents);
    if (!body || typeof body !== 'object') throw new Error('body must be a JSON object');
  } catch (err) {
    return json_({ ok: false, api: API, error: String(err) });
  }
  try {
    var who = caller_(body);
    var action = body.action || 'save';      // the hub's save carried no action before API 2
    if (action === 'read') {
      if (!who) return denied_();
      var cur = current_(sheet_());
      if (who.role === 'rep')
        return json_({ ok: true, api: API, role: 'rep', data: repView_(cur.data, who.repId) });
      return json_({ ok: true, api: API, role: 'coach', rev: cur.rev, updated: cur.updated, by: cur.by, data: cur.data });
    }
    if (action === 'repLinks') {
      if (!who || who.role !== 'coach') return denied_(who ? 'coach_only' : '');
      return repLinks_(body);
    }
    if (action !== 'save') return json_({ ok: false, api: API, error: 'unknown action' });
    if (!who || who.role !== 'coach') return denied_(who ? 'coach_only' : '');
  } catch (err) {
    return json_({ ok: false, api: API, error: String(err) });
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var sh = sheet_();
    var rev = Number(sh.getRange('B1').getValue() || 0);

    // someone else saved since the sender last synced — hand back their copy
    if (Number(body.baseRev) !== rev) {
      var text = readChunks_(sh);
      return json_({
        ok: false, api: API, conflict: true, rev: rev,
        by: String(sh.getRange('B3').getValue() || ''),
        updated: String(sh.getRange('B2').getValue() || ''),
        data: text ? JSON.parse(text) : null
      });
    }
    if (!body.data || typeof body.data !== 'object')
      return json_({ ok: false, api: API, error: 'data must be the hub copy (an object)' });

    var next = rev + 1;
    var stamp = new Date().toISOString();
    writeChunks_(sh, JSON.stringify(body.data));
    sh.getRange('B1').setValue(next);
    sh.getRange('B2').setValue(stamp);
    sh.getRange('B3').setValue(String(body.by || '').slice(0, 60));
    SpreadsheetApp.flush();
    return json_({ ok: true, api: API, rev: next, updated: stamp });
  } catch (err) {
    return json_({ ok: false, api: API, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

function current_(sh) {
  var text = readChunks_(sh);
  return {
    rev: Number(sh.getRange('B1').getValue() || 0),
    updated: String(sh.getRange('B2').getValue() || ''),
    by: String(sh.getRange('B3').getValue() || ''),
    data: text ? JSON.parse(text) : null
  };
}

/* ── what leaves without a coach key ─────────────────────────────────── */
function pick_(o, keys) {
  var out = {};
  if (!o || typeof o !== 'object') return out;
  for (var i = 0; i < keys.length; i++) if (o[keys[i]] !== undefined) out[keys[i]] = o[keys[i]];
  return out;
}
function publicView_(d) {
  d = d || {};
  var cal = (d.calendar instanceof Array) ? d.calendar : [];
  var tiers = {}, src = (d.topicTiers && typeof d.topicTiers === 'object') ? d.topicTiers : {};
  for (var t in src) if (Object.prototype.hasOwnProperty.call(src, t)) tiers[t] = src[t];
  var rolls = {}, at = (d.attendance && typeof d.attendance === 'object') ? d.attendance : {};
  for (var cid in at) {
    if (!Object.prototype.hasOwnProperty.call(at, cid)) continue;
    var r = pick_(at[cid], PUBLIC_ROLL);
    if (r.makeup !== undefined || r['for'] !== undefined) rolls[cid] = r;
  }
  return {
    calendar: cal.map(function (r) {
      var row = pick_(r, PUBLIC_CALL);
      row.extra = ((r && r.extra instanceof Array) ? r.extra : []).map(function (x) { return pick_(x, PUBLIC_EXTRA); });
      return row;
    }),
    topicTiers: tiers,
    meta: { callTime: String(((d.meta || {}).callTime) || '') },
    attendance: rolls
  };
}
/* the public part, plus this one mentee's squares and roll marks, keyed the
   way the hub keeps them so the dashboard reads them unchanged */
function repView_(d, repId) {
  d = d || {};
  var out = publicView_(d);
  var checkins = {}, attendance = {};
  var ci = (d.checkins && typeof d.checkins === 'object') ? d.checkins : {};
  for (var camp in ci) {
    if (!Object.prototype.hasOwnProperty.call(ci, camp)) continue;
    var mine = ci[camp] && ci[camp][repId];
    if (mine && typeof mine === 'object') { checkins[camp] = {}; checkins[camp][repId] = mine; }
  }
  var at = (d.attendance && typeof d.attendance === 'object') ? d.attendance : {};
  for (var cid in at) {
    if (!Object.prototype.hasOwnProperty.call(at, cid)) continue;
    var roll = at[cid] || {};
    var r = pick_(roll, REP_ROLL);
    r.expected = ((roll.expected instanceof Array) ? roll.expected : []).map(String).indexOf(repId) >= 0 ? [repId] : [];
    r.marks = {};
    if (roll.marks && roll.marks[repId] !== undefined) r.marks[repId] = roll.marks[repId];
    attendance[cid] = r;
  }
  out.checkins = checkins;
  out.attendance = attendance;
  return out;
}

/* { key, action:'repLinks', repIds:[...] } → a fresh personal link each
   (mintLink_ in the auth block); a revoked mentee comes back with no url */
function repLinks_(body) {
  if (!linkSecrets_().length || !linkRegistry_())
    return json_({ ok: false, api: API, error: 'not_configured', why: authSetupNotes_().join(' ') });
  if (!(body.repIds instanceof Array)) return json_({ ok: false, api: API, error: 'repIds must be a list of RepIDs' });
  var links = [], skipped = [];
  for (var i = 0; i < body.repIds.length && i < 500; i++) {
    var l = mintLink_(body.repIds[i]);
    if (l) links.push(l); else skipped.push(String(body.repIds[i] == null ? '' : body.repIds[i]).slice(0, 40));
  }
  return json_({ ok: true, api: API, links: links, skipped: skipped });
}

/*SNA_AUTH_BEGIN*/
/* ── Who is calling: SNA auth v2 (2026-11-30) ─────────────────────────────
   THIS BLOCK IS THE SAME TEXT in three scripts: SNA-Skills-Sync.gs
   (sna-dashboard), SharpNinja-Hub-Sync.gs (sna-master-hub) and
   SharpNinja-Setup.gs (sharpninja, the check-in script). Change all three
   together. Each repo's tests check the same signature vector, so a copy that
   drifts fails a test.

   A COACH sends the coach key as `key` in the POST body. It is the Script
   Property COACH_KEY: 22+ characters of random base64url (128 bits or more).
   A shorter or plainer value turns coach access off; it never makes it easier.

   A MENTEE sends `rep` and `k` from their personal link:
       https://allinalan.github.io/sna-dashboard/?rep=<RepID>#k=<v>.<e>.<sig>
     v    the mentee's link version. The private registry sheet's RepLinks tab
          holds it (no row = 1). Raising it voids every older link of that one
          mentee and nobody else's. Revoked=Y there refuses all of their links.
     e    the last day the link works, in whole days since 1970-01-01 (UTC).
          A link is minted for LINK_DAYS days; every text that carries a link
          carries a fresh one, so an active mentee never sees one expire.
     sig  HMAC-SHA256(secret, "sna-link-v2|" + RepID + "|" + v + "|" + e),
          base64url, the first 32 characters (192 bits).
   The part after # never reaches a server, a log or a Referer. The page reads
   it, keeps it for the tab, and takes it out of the address bar.

   Script Properties (names here; values only in Project Settings):
     COACH_KEY                    the coach key
     REP_LINK_SECRET              43+ characters of random base64url (256 bits)
     REP_LINK_SECRET_PREV         the secret before the last rotation (optional)
     REP_LINK_SECRET_PREV_UNTIL   yyyy-mm-dd, the last day PREV still verifies
     REP_LINK_REGISTRY_ID         the private "SNA Rep Links" spreadsheet
   Anything missing or too weak fails closed: no coach, no mentee.

   A RIGHT CREDENTIAL IS ALWAYS ACCEPTED, whatever wrong ones came before it
   (the lockout fix, 2026-11-30). Wrong guesses used to pause the check for
   everyone of that kind, which let anyone switch off every coach, one
   mentee's links or the Mac jobs' feed key by sending junk. Now:
   - what bounds an unauthenticated request is the ORDER of the checks: the
     cheap ones first (the shape of the key or token, the constant-time key
     compare, the link's HMAC, its dates), and the registry sheet only for a
     link whose signature is already good. A wrong key or a forged link reads
     no sheet and writes none.
   - wrong guesses are COUNTED, never used to refuse: one CacheService number
     per kind (coach, rep, feed), kept AUTH.failWindowS after the last one.
     Reaching AUTH.warnAt[kind] writes one line to the script's execution log
     (the kind and the count, nothing a caller sent). A wrong value is never
     remembered and refused from memory: after a rotation, or a key changed
     in one script before another, yesterday's wrong value is today's right
     one.
   No credential, token or key is ever written to a log, a sheet or the
   cache. */
var AUTH = {
  coachProp: 'COACH_KEY', secretProp: 'REP_LINK_SECRET', prevProp: 'REP_LINK_SECRET_PREV',
  prevUntilProp: 'REP_LINK_SECRET_PREV_UNTIL', registryProp: 'REP_LINK_REGISTRY_ID',
  registryTab: 'RepLinks', registryHead: ['RepID', 'Version', 'Revoked', 'UpdatedAt', 'UpdatedBy', 'Note'],
  minCoach: 22, minCoachDistinct: 10, minSecret: 43, sigLen: 32, linkDays: 120, regCacheS: 60,
  warnAt: { coach: 20, rep: 50, feed: 20 }, failWindowS: 900,
  repIdRe: /^[A-Za-z0-9_.-]{1,40}$/,
  tokenRe: /^([1-9][0-9]{0,5})\.([0-9]{5,6})\.([A-Za-z0-9_-]{32})$/,
  dashboard: 'https://allinalan.github.io/sna-dashboard/'
};
var AUTH_WHY = '';   // why the last caller_ found nobody (see authWhy_)

/* {role:'coach'} | {role:'rep', repId} | null (then authWhy_() says why) */
function caller_(body) {
  AUTH_WHY = '';
  body = body || {};
  var hasKey = typeof body.key === 'string' && body.key !== '';
  if (hasKey && isCoach_(body)) return { role: 'coach' };
  var hasLink = typeof body.rep === 'string' && body.rep !== '' && typeof body.k === 'string' && body.k !== '';
  if (hasLink) {
    var rep = verifiedRep_(body);
    if (rep) { AUTH_WHY = ''; return { role: 'rep', repId: rep }; }
    return null;
  }
  if (!AUTH_WHY) AUTH_WHY = 'no_credential';
  return null;
}
/* no_credential · coach_key_invalid · link_invalid · link_replaced · link_expired · not_configured */
function authWhy_() { return AUTH_WHY || 'no_credential'; }

function authProps_() { return PropertiesService.getScriptProperties(); }
/* the configured coach key, or '' when it is missing or too weak to use */
function coachKey_() {
  var k = String(authProps_().getProperty(AUTH.coachProp) || '');
  if (k.length < AUTH.minCoach) return '';
  var seen = {}, n = 0;
  for (var i = 0; i < k.length; i++) if (!seen[k.charAt(i)]) { seen[k.charAt(i)] = 1; n++; }
  return n >= AUTH.minCoachDistinct ? k : '';
}
function isCoach_(body) {
  var want = coachKey_();
  if (!want) { AUTH_WHY = 'not_configured'; return false; }
  if (typeof body.key === 'string' && body.key !== '' && sameText_(body.key, want)) return true;
  authFail_('coach');
  AUTH_WHY = 'coach_key_invalid';
  return false;
}

/* the RepID a (rep, k) pair proves, or '' (AUTH_WHY then says why). The
   cheap checks come first; the registry is read only for a link whose
   signature is good and whose dates are inside the policy. */
function verifiedRep_(body) {
  var id = String(body.rep || '').trim(), k = String(body.k || '').trim();
  var m = AUTH.tokenRe.exec(k);
  if (!AUTH.repIdRe.test(id) || !m) { AUTH_WHY = 'link_invalid'; return ''; }
  var v = Number(m[1]), e = Number(m[2]), sig = m[3];
  var secrets = linkSecrets_();
  if (!secrets.length) { AUTH_WHY = 'not_configured'; return ''; }
  var good = false;
  for (var i = 0; i < secrets.length; i++) if (sameText_(sig, linkSig_(secrets[i], id, v, e))) good = true;
  if (!good) { authFail_('rep'); AUTH_WHY = 'link_invalid'; return ''; }
  var today = authDay_();
  if (today > e) { AUTH_WHY = 'link_expired'; return ''; }
  if (e > today + AUTH.linkDays + 1) { AUTH_WHY = 'link_invalid'; return ''; }
  var st = linkState_(id);
  if (!st) { AUTH_WHY = 'not_configured'; return ''; }
  if (st.off || v > st.v) { AUTH_WHY = 'link_invalid'; return ''; }
  if (v < st.v) { AUTH_WHY = 'link_replaced'; return ''; }
  return id;
}

/* [current] or [current, previous] while the previous one is still honoured */
function linkSecrets_() {
  var p = authProps_(), out = [];
  var cur = String(p.getProperty(AUTH.secretProp) || '');
  if (cur.length >= AUTH.minSecret) out.push(cur);
  var prev = String(p.getProperty(AUTH.prevProp) || ''), until = String(p.getProperty(AUTH.prevUntilProp) || '');
  var mu = /^(\d{4})-(\d{2})-(\d{2})$/.exec(until);
  if (out.length && prev.length >= AUTH.minSecret && mu &&
      authDay_() <= Math.floor(Date.UTC(+mu[1], +mu[2] - 1, +mu[3]) / 86400000)) out.push(prev);
  return out;
}
function linkSig_(secret, repId, v, e) {
  var mac = Utilities.computeHmacSha256Signature('sna-link-v2|' + repId + '|' + v + '|' + e, secret, Utilities.Charset.UTF_8);
  return Utilities.base64EncodeWebSafe(mac).replace(/=+$/, '').slice(0, AUTH.sigLen);
}
function authDay_() { return Math.floor(Date.now() / 86400000); }

/* RepID (any case) -> {v, off}, from the registry sheet, cached AUTH.regCacheS
   seconds. null when no registry is configured or it can't be read. */
function linkRegistry_() {
  var id = String(authProps_().getProperty(AUTH.registryProp) || '');
  if (!id) return null;
  var cache = null, hit = null;
  try { cache = CacheService.getScriptCache(); hit = cache.get('authreg:v2'); } catch (ignore) {}
  if (hit) { try { return JSON.parse(hit); } catch (ignore) {} }
  var map = {};
  try {
    var sh = SpreadsheetApp.openById(id).getSheetByName(AUTH.registryTab);
    if (!sh) return null;
    var last = sh.getLastRow();
    var head = sh.getRange(1, 1, 1, 3).getValues()[0];
    if (String(head[0]).trim() !== 'RepID' || String(head[1]).trim() !== 'Version') return null;
    var rows = last >= 2 ? sh.getRange(2, 1, last - 1, 3).getValues() : [];
    for (var i = 0; i < rows.length; i++) {
      var rid = String(rows[i][0] || '').trim().toLowerCase();
      if (!rid) continue;
      map[rid] = { v: Math.max(1, Math.floor(Number(rows[i][1])) || 1),
                   off: /^(y|yes|true|1|revoked|off)$/i.test(String(rows[i][2] == null ? '' : rows[i][2]).trim()) };
    }
  } catch (err) { return null; }
  try { if (cache) cache.put('authreg:v2', JSON.stringify(map), AUTH.regCacheS); } catch (ignore) {}
  return map;
}
function linkState_(repId) {
  var reg = linkRegistry_();
  if (!reg) return null;
  return reg[String(repId).toLowerCase()] || { v: 1, off: false };
}
/* a fresh personal link for one RepID: {repId, v, e, k, url, revoked}, or null
   when there is no secret or no registry to mint it from */
function mintLink_(repId) {
  var id = String(repId == null ? '' : repId).trim();
  if (!AUTH.repIdRe.test(id)) return null;
  var secrets = linkSecrets_(), st = linkState_(id);
  if (!secrets.length || !st) return null;
  if (st.off) return { repId: id, v: st.v, revoked: true };          // a revoked mentee gets no link
  var e = authDay_() + AUTH.linkDays, k = st.v + '.' + e + '.' + linkSig_(secrets[0], id, st.v, e);
  return { repId: id, v: st.v, e: e, k: k, revoked: false,
           url: AUTH.dashboard + '?rep=' + encodeURIComponent(id) + '#k=' + k };
}

/* wrong guesses, counted (CacheService): telemetry only. Nothing reads these
   to refuse anyone, so a cache that is down or full changes no answer. One
   number per kind, whatever was sent, so junk can't fill the cache. */
function authFailKey_(kind) { return 'authfail:' + kind; }
function authFailCount_(kind) {
  try { return Number(CacheService.getScriptCache().get(authFailKey_(kind)) || 0); }
  catch (err) { return 0; }
}
function authFail_(kind) {
  try {
    var c = CacheService.getScriptCache(), key = authFailKey_(kind), n = Number(c.get(key) || 0) + 1;
    c.put(key, String(n), AUTH.failWindowS);
    if (n === AUTH.warnAt[kind])
      console.warn('SNA auth: ' + n + ' wrong ' + kind + ' credentials within ' + Math.round(AUTH.failWindowS / 60) +
                   ' minutes of each other (counted only; every right credential is still accepted)');
  } catch (ignore) {}
}
/* compares two strings in time that doesn't depend on where they differ:
   both are hashed first, so the loop always runs over 32 bytes */
function sameText_(a, b) {
  var x = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(a), Utilities.Charset.UTF_8);
  var y = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(b), Utilities.Charset.UTF_8);
  var diff = x.length ^ y.length;
  for (var i = 0; i < x.length && i < y.length; i++) diff |= (x[i] ^ y[i]);
  return diff === 0;
}
/* what setup() prints about the properties: names and states, never values */
function authSetupNotes_() {
  var notes = [];
  if (!coachKey_()) notes.push(AUTH.coachProp + ' is missing or weaker than ' + AUTH.minCoach + ' random characters: coach access is off.');
  if (!linkSecrets_().length) notes.push(AUTH.secretProp + ' is missing or shorter than ' + AUTH.minSecret + ' characters: no mentee link verifies.');
  if (!linkRegistry_()) notes.push(AUTH.registryProp + ' is missing, or its ' + AUTH.registryTab + ' tab is not readable: no mentee link verifies.');
  return notes;
}
/*SNA_AUTH_END*/

/* refused: why is the auth block's reason unless the caller names another */
function denied_(why) { return json_({ ok: false, api: API, error: 'unauthorized', why: why || authWhy_() }); }

/* ── the blob is split across cells so it can grow past one cell's limit ──
   Two guards keep Sheets from interpreting a chunk: the cells are formatted as
   plain text, and every chunk is stored with a leading "~" so it can never
   begin with "=" (a formula), a digit (a number or date) or TRUE/FALSE — the
   JSON carries all of those inside strings, and a chunk boundary can land
   just before any of them. readChunks_() strips the "~", and still reads
   chunks written before it existed. ── */
var CHUNK_MARK = '~';

function writeChunks_(sh, text) {
  var parts = [];
  for (var i = 0; i < text.length; i += CHUNK) parts.push([CHUNK_MARK + text.substr(i, CHUNK)]);
  if (!parts.length) parts = [[CHUNK_MARK]];
  var last = Math.max(sh.getLastRow(), 4);
  if (last >= 4) sh.getRange(4, 2, last - 3, 1).clearContent();
  // Plain-text format, or a chunk that happens to start with "=" (or look like
  // a number/date/TRUE) gets interpreted by Sheets and the blob stops parsing.
  var target = sh.getRange(4, 2, parts.length, 1);
  target.setNumberFormat('@');
  target.setValues(parts);
}
function readChunks_(sh) {
  var last = sh.getLastRow();
  if (last < 4) return '';
  var vals = sh.getRange(4, 2, last - 3, 1).getValues();
  return vals.map(function (r) {
    var s = String(r[0] || '');
    return s.charAt(0) === CHUNK_MARK ? s.slice(1) : s;
  }).join('');
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}
