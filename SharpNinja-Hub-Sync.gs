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
 * script is no longer read at all. Script Properties hold the secrets:
 *   COACH_KEY          the coach key (the value the hub keeps in the coach's
 *                      browser; the Money script holds the same as MONEY_KEY)
 *   REP_LINK_SECRET    32+ random characters, the SAME value as in the
 *                      Skills script: it signs the mentees' dashboard links
 *   REP_LINKS_REVOKED  (optional) comma-separated RepIDs to refuse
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

var API = 2;   // 2 = the access rules above. A copy without "api" is the shared-word one.

var COACH_KEY_PROP = 'COACH_KEY';
var REP_SECRET_PROP = 'REP_LINK_SECRET';
var REP_REVOKED_PROP = 'REP_LINKS_REVOKED';
var SIG_LEN = 32;            // base64url characters of the HMAC kept in a link (192 bits)
var MIN_SECRET = 32;
var REP_ID_RE = /^[A-Za-z0-9_.-]{1,40}$/;
var DASHBOARD_URL = 'https://allinalan.github.io/sna-dashboard/';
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
  if (!props.getProperty(COACH_KEY_PROP) || !repSecret_())
    Logger.log('AND: Project Settings > Script properties: set ' + COACH_KEY_PROP + ' and ' + REP_SECRET_PROP +
               ' (32+ characters, the same value as the Skills script). Until then every call but GET is refused.');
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
      if (!who) return denied_('a coach key or a signed rep link is required');
      var cur = current_(sheet_());
      if (who.role === 'rep')
        return json_({ ok: true, api: API, role: 'rep', data: repView_(cur.data, who.repId) });
      return json_({ ok: true, api: API, role: 'coach', rev: cur.rev, updated: cur.updated, by: cur.by, data: cur.data });
    }
    if (action === 'repLinks') {
      if (!who || who.role !== 'coach') return denied_('coach key required');
      return repLinks_(body);
    }
    if (action !== 'save') return json_({ ok: false, api: API, error: 'unknown action' });
    if (!who || who.role !== 'coach') return denied_('coach key required');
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

/* { key, action:'repLinks', repIds:[...] } → a signed dashboard link each */
function repLinks_(body) {
  if (!repSecret_()) return json_({ ok: false, api: API, error: REP_SECRET_PROP + ' is not set in Script Properties (32+ characters)' });
  if (!(body.repIds instanceof Array)) return json_({ ok: false, api: API, error: 'repIds must be a list of RepIDs' });
  var links = [], skipped = [];
  for (var i = 0; i < body.repIds.length && i < 500; i++) {
    var id = String(body.repIds[i] == null ? '' : body.repIds[i]).trim();
    if (!REP_ID_RE.test(id)) { skipped.push(id.slice(0, 40)); continue; }
    var k = repSig_(id);
    links.push({ repId: id, k: k, url: DASHBOARD_URL + '?rep=' + encodeURIComponent(id) + '&k=' + k, revoked: revoked_(id) });
  }
  return json_({ ok: true, api: API, links: links, skipped: skipped });
}

/* ── who is calling (same rules as the Skills script) ───────────────── */
function caller_(body) {
  if (isCoach_(body)) return { role: 'coach' };
  var rep = verifiedRep_(body);
  return rep ? { role: 'rep', repId: rep } : null;
}
function isCoach_(body) {
  var want = PropertiesService.getScriptProperties().getProperty(COACH_KEY_PROP) || '';
  return want !== '' && typeof body.key === 'string' && body.key !== '' && sameText_(body.key, want);
}
function verifiedRep_(body) {
  if (typeof body.rep !== 'string' || typeof body.k !== 'string') return '';
  var id = body.rep.trim(), k = body.k.trim();
  if (!REP_ID_RE.test(id) || k.length !== SIG_LEN || revoked_(id)) return '';
  var want = repSig_(id);
  return want && sameText_(k, want) ? id : '';
}
function repSecret_() {
  var s = PropertiesService.getScriptProperties().getProperty(REP_SECRET_PROP) || '';
  return s.length >= MIN_SECRET ? s : '';
}
function repSig_(repId) {
  var secret = repSecret_();
  if (!secret) return '';
  var mac = Utilities.computeHmacSha256Signature('rep:' + repId, secret, Utilities.Charset.UTF_8);
  return Utilities.base64EncodeWebSafe(mac).replace(/=+$/, '').slice(0, SIG_LEN);
}
function revoked_(repId) {
  var list = String(PropertiesService.getScriptProperties().getProperty(REP_REVOKED_PROP) || '');
  return list.split(',').some(function (x) { return x.trim() !== '' && x.trim().toLowerCase() === repId.toLowerCase(); });
}
/* constant time: both sides are hashed, so the loop always runs over 32 bytes */
function sameText_(a, b) {
  var x = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(a), Utilities.Charset.UTF_8);
  var y = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(b), Utilities.Charset.UTF_8);
  var diff = x.length ^ y.length;
  for (var i = 0; i < x.length && i < y.length; i++) diff |= (x[i] ^ y[i]);
  return diff === 0;
}
function denied_(why) { return json_({ ok: false, api: API, error: 'unauthorized', why: why }); }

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
