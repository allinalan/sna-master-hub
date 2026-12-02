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
 * the secrets: COACH_KEYS (2026-12-02: each coach's key fingerprint, the same
 * text in all four scripts; the old shared COACH_KEY still works until it is
 * deleted), REP_LINK_SECRET (the same value in all three scripts),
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
 *   POST {action:'read', key}        the whole hub copy (the coaches), and
 *                                    `coach`: the name the key carries, so
 *                                    the hub labels edits without asking
 *   POST {action:'read', rep, k}     the public part plus that mentee's own
 *                                    check-in squares and attendance marks
 *   POST {action:'save', key, baseRev, by, data}   replace the copy (coaches);
 *                                    a named coach key signs it with its
 *                                    name, whatever `by` the page sent
 *   POST {action:'repLinks', key, repIds}          signed dashboard links
 *   POST {action:'authStatus', key}  which coach keys this copy holds, by
 *                                    name, never a key (a coach only)
 * Anything else is {ok:false, error:'unauthorized'} and nothing is written.
 */

var API = 4;   // 4 = a key per coach (COACH_KEYS): saves signed with the key's name, `coach` on a coach's read, authStatus. 3 = SNA auth v2 (versioned, expiring links; registry; rotation; attempt limits). 2 = the first coach-key/signed-link copy. No "api" = the shared-word one.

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
    signBy_(body, who);                      // a named coach key's save carries its name
    var action = body.action || 'save';      // the hub's save carried no action before API 2
    if (action === 'read') {
      if (!who) return denied_();
      var cur = current_(sheet_());
      if (who.role === 'rep')
        return json_({ ok: true, api: API, role: 'rep', data: repView_(cur.data, who.repId) });
      return json_({ ok: true, api: API, role: 'coach', coach: who.coach, rev: cur.rev, updated: cur.updated, by: cur.by, data: cur.data });
    }
    if (action === 'authStatus') {
      if (!who || who.role !== 'coach') return denied_(who ? 'coach_only' : '');
      var st = authStatus_(who);
      st.ok = true; st.api = API;
      return json_(st);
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
/* ── Who is calling: SNA auth v2 (2026-11-30; a key per coach 2026-12-02) ──
   THIS BLOCK IS THE SAME TEXT in four scripts: SNA-Skills-Sync.gs
   (sna-dashboard), SharpNinja-Hub-Sync.gs and SNA-Money.gs (sna-master-hub)
   and SharpNinja-Setup.gs (sharpninja, the check-in script). Change all four
   together. Each repo's tests check the same hash and vectors, so a copy that
   drifts fails a test.

   A COACH sends their own coach key as `key` in the POST body. Every coach
   (and the Mac jobs) has a key of their own, so one can be revoked or
   replaced without touching anyone else's, and a write made with one is
   signed with its name (signBy_). The keys are one Script Property, the same
   text in all four scripts:
       COACH_KEYS  {"Alan":"<fingerprint>","Alan:mac":"<fingerprint>","Ben":"<fingerprint>"}
     label        a coach's name, then optionally ":" and a device; letters
                  and digits. The name is what a write records as `by`, so
                  "Alan:mac" (the Mac jobs' key) signs as Alan.
     fingerprint  coachHash_(key): SHA-256 of "sna-coach-key|" + the key, as
                  64 lowercase hex characters. It is not a key and nobody can
                  sign in with it, so pasting it, or seeing it in Project
                  Settings, gives nothing away.
   A presented key is only ever compared if it is itself 22+ characters with
   10+ different ones (128 bits of random base64url): a weaker one is refused
   first, whatever COACH_KEYS holds. Revoking a coach = taking their entry out
   of COACH_KEYS; nothing here is cached, so the next call already refuses it.
   An entry whose fingerprint another entry (or an old shared key) also has
   names nobody, so it is refused. Anything malformed turns off what it
   touches and never lets more in.
   THE OLD SHARED KEY: COACH_KEY (MONEY_KEY in SNA Money) is still accepted,
   with no name, until it is deleted; a write made with it keeps the name
   the page sent, as before. A shorter or plainer one is off.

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
     COACH_KEYS                   the coaches' key fingerprints (above)
     COACH_KEY / MONEY_KEY        the old shared key, until it is deleted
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
   No credential, token, key or fingerprint is ever written to a log, a sheet
   or the cache. */
var AUTH = {
  coachKeysProp: 'COACH_KEYS', legacyProps: ['COACH_KEY', 'MONEY_KEY'],
  secretProp: 'REP_LINK_SECRET', prevProp: 'REP_LINK_SECRET_PREV',
  prevUntilProp: 'REP_LINK_SECRET_PREV_UNTIL', registryProp: 'REP_LINK_REGISTRY_ID',
  registryTab: 'RepLinks', registryHead: ['RepID', 'Version', 'Revoked', 'UpdatedAt', 'UpdatedBy', 'Note'],
  minCoach: 22, minCoachDistinct: 10, maxCoach: 200, maxCoachKeys: 20,
  minSecret: 43, sigLen: 32, linkDays: 120, regCacheS: 60,
  warnAt: { coach: 20, rep: 50, feed: 20 }, failWindowS: 900,
  labelRe: /^([A-Za-z][A-Za-z0-9]{0,19})(?::[A-Za-z0-9]{1,20})?$/,
  fpRe: /^[0-9a-f]{64}$/,
  repIdRe: /^[A-Za-z0-9_.-]{1,40}$/,
  tokenRe: /^([1-9][0-9]{0,5})\.([0-9]{5,6})\.([A-Za-z0-9_-]{32})$/,
  dashboard: 'https://allinalan.github.io/sna-dashboard/'
};
var AUTH_WHY = '';   // why the last caller_ found nobody (see authWhy_)

/* {role:'coach', coach:<the key's name; '' for the old shared key>, cred:<its
   COACH_KEYS label, or the old key's property>} | {role:'rep', repId} |
   null (then authWhy_() says why) */
function caller_(body) {
  AUTH_WHY = '';
  body = body || {};
  var hasKey = typeof body.key === 'string' && body.key !== '';
  if (hasKey) {
    var c = coachFor_(body.key);
    if (c) return { role: 'coach', coach: c.name, cred: c.cred };
  }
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

/* the coach a presented key belongs to, {name, cred}, or null (AUTH_WHY then
   says why). Script Properties are read on every call: a key taken out of
   COACH_KEYS is refused by the very next one. */
function coachFor_(key) {
  var c = coachCreds_();
  if (!c.named.length && !c.legacy.length) { AUTH_WHY = 'not_configured'; return null; }
  var hit = null;
  if (strongKey_(key)) {
    var fp = coachHash_(key);
    for (var i = 0; i < c.named.length; i++) if (sameText_(fp, c.named[i].fp)) hit = { name: c.named[i].name, cred: c.named[i].label };
    for (var j = 0; j < c.legacy.length; j++) if (!hit && sameText_(fp, c.legacy[j].fp)) hit = { name: '', cred: c.legacy[j].prop };
  }
  if (hit) return hit;
  authFail_('coach');
  AUTH_WHY = 'coach_key_invalid';
  return null;
}
/* the floor for every coach key, stored or presented: 22-200 characters, 10+ different */
function strongKey_(k) {
  k = String(k == null ? '' : k);
  if (k.length < AUTH.minCoach || k.length > AUTH.maxCoach) return false;
  var seen = {}, n = 0;
  for (var i = 0; i < k.length; i++) if (!seen[k.charAt(i)]) { seen[k.charAt(i)] = 1; n++; }
  return n >= AUTH.minCoachDistinct;
}
/* a key's fingerprint: SHA-256 of "sna-coach-key|" + key, 64 lowercase hex */
function coachHash_(key) {
  var d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'sna-coach-key|' + key, Utilities.Charset.UTF_8), h = '';
  for (var i = 0; i < d.length; i++) h += ('0' + (d[i] & 255).toString(16)).slice(-2);
  return h;
}
/* every coach key this script takes, from Script Properties, on every call:
   {named:[{label, name, fp}], legacy:[{prop, fp}], problems:[...], keysFp}.
   keysFp is the first 16 characters of COACH_KEYS's own fingerprint, so the
   guided script can check each script holds exactly the text it composed.
   problems name properties and labels, never a key or a fingerprint. */
function coachCreds_() {
  var p = authProps_(), out = { named: [], legacy: [], problems: [], keysFp: '' }, list = [];
  var raw = String(p.getProperty(AUTH.coachKeysProp) || '').trim();
  if (raw) {
    out.keysFp = coachHash_(raw).slice(0, 16);
    var obj = null;
    try { obj = JSON.parse(raw); } catch (err) { obj = null; }
    if (!obj || typeof obj !== 'object' || obj instanceof Array) {
      out.problems.push(AUTH.coachKeysProp + ' is not like {"Name":"fingerprint"}: no named coach key works.');
    } else {
      var bad = 0;
      for (var label in obj) {
        if (!Object.prototype.hasOwnProperty.call(obj, label)) continue;
        var m = AUTH.labelRe.exec(label), fp = String(obj[label] == null ? '' : obj[label]).trim().toLowerCase();
        if (!m || !AUTH.fpRe.test(fp) || list.length >= AUTH.maxCoachKeys) { bad++; continue; }
        list.push({ label: label, name: m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase(), fp: fp });
      }
      if (bad) out.problems.push(bad + (bad === 1 ? ' entry' : ' entries') + ' in ' + AUTH.coachKeysProp +
                                 ' not "Name" or "Name:device" with a 64-character fingerprint (or past ' + AUTH.maxCoachKeys + '): ignored.');
    }
  }
  for (var i = 0; i < AUTH.legacyProps.length; i++) {
    var k = String(p.getProperty(AUTH.legacyProps[i]) || '');
    if (!k) continue;
    if (strongKey_(k)) out.legacy.push({ prop: AUTH.legacyProps[i], fp: coachHash_(k) });
    else out.problems.push(AUTH.legacyProps[i] + ' is weaker than ' + AUTH.minCoach + ' random characters: it is off.');
  }
  for (var a = 0; a < list.length; a++) {
    var twice = false;
    for (var b = 0; b < list.length; b++) if (b !== a && list[b].fp === list[a].fp) twice = true;
    for (var c = 0; c < out.legacy.length; c++) if (out.legacy[c].fp === list[a].fp) twice = true;
    if (twice) out.problems.push(AUTH.coachKeysProp + ' "' + list[a].label + '" is the same key as another entry or the old shared key,' +
                                 ' so it names nobody: refused.');
    else out.named.push(list[a]);
  }
  return out;
}
/* a write made with a named coach key is signed with that name, whatever the
   page sent as `by`; the old shared key keeps the page's name; a mentee's
   body is left as it is */
function signBy_(body, who) {
  if (body && who && who.role === 'coach' && who.coach) body.by = who.coach;
  return body;
}
/* for a coach (the caller has to be one): the keys this script takes, by
   label, and which one the caller used. Fingerprints are not keys. */
function authStatus_(who) {
  var c = coachCreds_();
  return { you: { name: who.coach, key: who.cred },
           keys: c.named.map(function (n) { return { label: n.label, name: n.name, fp: n.fp }; }),
           oldShared: c.legacy.map(function (l) { return l.prop; }),
           keysFp: c.keysFp, problems: c.problems };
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
  var c = coachCreds_(), notes = c.problems.slice();
  if (!c.named.length && !c.legacy.length)
    notes.push('No coach key works (' + AUTH.coachKeysProp + ', or the old ' + AUTH.legacyProps.join(' / ') + '): coach access is off.');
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
