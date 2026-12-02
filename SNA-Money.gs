/**
 * Sharp Ninja Academy — Master Hub · Money
 * ─────────────────────────────────────────────────────────────────────────
 * The private ledger behind the hub's Money tab: income, expenses and
 * settle-ups between Alan and Ben, one row each in the "SNA Money" Google
 * Sheet, receipts in the "SNA Money Receipts" Drive folder.
 *
 * Every call needs a coach key, checked by the SNA auth block further down
 * (the same text as in the hub, Skills and check-in scripts, 2026-12-02):
 * Alan's or Ben's own key, whose fingerprint is in the Script Property
 * COACH_KEYS, or the old shared key in MONEY_KEY until it is deleted. A save
 * is signed with the name the key carries, so an entry made with Ben's key
 * reads Ben whatever the page sent; a named key that is neither Alan's nor
 * Ben's is refused (this ledger is theirs). This file lives in a public repo
 * next to a public page, so it holds no secrets; the script records its own
 * sheet and folder IDs in Script Properties the first time it needs them.
 *
 * DEPLOY (once): script.google.com ▸ New project "SNA Money" ▸ paste this
 *   file ▸ Deploy ▸ New deployment ▸ Web app ▸ Execute as: Me ▸ Who has
 *   access: Anyone ▸ copy the /exec URL into MONEY_API in index.html.
 *   Project Settings ▸ Script properties ▸ COACH_KEYS = the same text as in
 *   the other three scripts (sharpninja appsscript/coach_keys.py puts it on
 *   the clipboard).
 * CHANGES: Deploy ▸ Manage deployments ▸ edit ▸ New version. Never a new
 *   deployment: the /exec URL would change under the live page.
 * Tests: node tests/money-backend.test.js
 * Design: docs/superpowers/specs/2026-09-16-money-tab-design.md
 */

var VERSION = 4;   // 4 = a key per coach (COACH_KEYS), saves signed with the key's name, authStatus

/* The first 24 columns of the Ledger and Test tabs, in this order. */
var HEAD = ['ID', 'Kind', 'Date', 'Campaign', 'Amount', 'Who', 'To', 'BenPct', 'Party', 'RepID', 'Plan', 'Rate',
            'Base', 'Category', 'Note', 'ReceiptID', 'ReceiptName', 'ReceiptSHA', 'Status', 'CreatedBy',
            'CreatedAt', 'UpdatedBy', 'UpdatedAt', 'Rev'];
var FIELD = {ID: 'id', Kind: 'kind', Date: 'date', Campaign: 'campaign', Amount: 'amount', Who: 'who', To: 'to',
             BenPct: 'benPct', Party: 'party', RepID: 'repId', Plan: 'plan', Rate: 'rate', Base: 'base',
             Category: 'category', Note: 'note', ReceiptID: 'receiptId', ReceiptName: 'receiptName',
             ReceiptSHA: 'receiptSha', Status: 'status', CreatedBy: 'createdBy', CreatedAt: 'createdAt', UpdatedBy: 'updatedBy',
             UpdatedAt: 'updatedAt', Rev: 'rev'};
var NUMBER_FORMAT = {Amount: '0.00', BenPct: '0.00', Rate: '0.00', Base: '0.00', Rev: '0'};   // every other column is plain text
/* What a person changes on an entry; the rest is bookkeeping. */
var CONTENT = ['kind', 'date', 'campaign', 'amount', 'who', 'to', 'benPct', 'party', 'repId', 'plan', 'rate',
               'base', 'category', 'note'];
var HISTORY_HEAD = ['At', 'By', 'Book', 'Action', 'ID', 'Entry'];
var TABS = {live: 'Ledger', test: 'Test'};
/* The split each campaign's new entries start from, income and expenses
   alike: one row per change, "from this campaign on, Ben's share is X%".
   Before the first row the hub uses its own starting split (M_FIRST_SPLIT in
   index.html). It's only where a new entry starts — every entry keeps the
   split it was saved with. */
var SPLIT_HEAD = ['From', 'BenPct', 'SetBy', 'SetAt'];
var SPLIT_FORMAT = ['@', '0.00', '@', '@'];
var SPLIT_TABS = {live: 'Splits', test: 'Test Splits'};
/* The contract's buyout terms, one row under the header: the slice of the
   split that can be bought, the multiple of that slice of the trailing twelve
   months' net income it costs, and (if known) the campaign the option opens
   with. They live here, not in the hub's public page. */
var BUYOUT_HEAD = ['SlicePct', 'Multiple', 'OpensWith', 'SetBy', 'SetAt'];
var BUYOUT_FORMAT = ['0.00', '0.00', '@', '@', '@'];
var BUYOUT_TABS = {live: 'Buyout', test: 'Test Buyout'};
var FOLDER_PROP = {live: 'MONEY_FOLDER_ID', test: 'MONEY_TEST_FOLDER_ID'};
var KINDS = ['income', 'expense', 'settle'];
var WHO_LABEL = {income: 'Received by', expense: 'Paid by', settle: 'From'};
var CAMPAIGN_RE = /^(Spring|Summer|Fall) \d{4}$/;
var MAX_AMOUNT = 1000000, MAX_BASE = 10000000;
var MAX_RECEIPT = 5 * 1024 * 1024;
var RECEIPT_MIME = /^(image\/(jpeg|png|gif|webp|heic|heif)|application\/pdf)$/;

/* ── entry points ───────────────────────────────────────────────────── */
function doGet() {
  return json_({ok: true, service: 'SNA Money', version: VERSION});
}

function doPost(e) {
  var out;
  try {
    out = route_(JSON.parse((e && e.postData && e.postData.contents) || '{}'));
  } catch (err) {
    console.error('SNA Money: ' + errText_(err));                 // Executions log — the reply alone isn't a record
    out = {ok: false, error: errText_(err)};
  }
  return json_(out);
}

/* The page reads two answers: 'key not set' (no coach key in Script
   Properties at all) and 'bad key' (this one isn't accepted). */
function route_(b) {
  var who = caller_(b);
  if (!who || who.role !== 'coach') {
    var c = coachCreds_();
    return {ok: false, error: c.named.length || c.legacy.length ? 'bad key' : 'key not set'};
  }
  if (who.coach && !person_(who.coach)) return {ok: false, error: 'this ledger is Alan and Ben\'s, and this coach key is neither\'s'};
  signBy_(b, who);                                              // a save made with Ben's key is Ben's
  if (b.action === 'authStatus') {
    var st = authStatus_(who);
    st.ok = true; st.version = VERSION;
    return st;
  }
  if (b.book !== 'live' && b.book !== 'test') return {ok: false, error: 'book must be live or test'};
  switch (b.action) {
    case 'list':    return list_(b.book);
    case 'receipt': return receipt_(b.book, b);
    case 'save':    return locked_(function () { return save_(b.book, b); });
    case 'void':    return locked_(function () { return setStatus_(b.book, b, 'void'); });
    case 'restore': return locked_(function () { return setStatus_(b.book, b, 'live'); });
    case 'split':   return locked_(function () { return split_(b.book, b); });
    case 'buyout':  return locked_(function () { return setBuyout_(b.book, b); });
  }
  return {ok: false, error: 'unknown action'};
}

function locked_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return {ok: false, error: 'the sheet is busy with another save — try again'};
  try { return fn(); } finally { lock.releaseLock(); }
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

/* ── actions ────────────────────────────────────────────────────────── */
function list_(book) {
  var ss = sheet_(false);
  if (!ss) return {ok: true, entries: [], problems: [], splits: [], splitProblems: [], buyout: null, buyoutProblem: '', sheetUrl: ''};
  var t = load_(ss, book), s = splits_(ss, book), by = buyout_(ss, book);
  return {ok: true, entries: t.entries, problems: t.problems, splits: splitsOut_(s), splitProblems: s.problems,
          buyout: by.terms, buyoutProblem: by.problem, sheetUrl: ss.getUrl()};
}

/* Create or change one entry. A create carries an ID the page minted, so a
   retry after a lost reply finds its own row instead of adding a second. An
   update carries the rev it was based on; if the other person saved first
   they get a conflict with the current row — unless the row already holds
   exactly what they sent, which is the same lost-reply retry. */
function save_(book, b) {
  var by = person_(b.by);
  if (!by) return {ok: false, error: 'who are you? The entry has to be signed Alan or Ben'};
  var c = clean_(b.entry || {});
  if (c.error) return {ok: false, error: c.error};
  var e = c.entry, upload = null;
  if (b.receipt) {
    upload = receiptIn_(b.receipt);
    if (upload.error) return {ok: false, error: upload.error};
  }
  var drop = !upload && b.removeReceipt === true;

  var ss = sheet_(true);
  writable_(ss);
  var sh = tab_(ss, TABS[book], HEAD), t = load_(ss, book);
  var item = t.byId[e.id], now = new Date().toISOString();
  var expects = (b.entry && b.entry.status) === 'void' ? 'void' : 'live';     // the status the sender was looking at

  if (!item) {
    if (Number(b.rev || 0) !== 0) return {ok: false, error: 'that entry isn\'t in the sheet any more — reload the tab'};
    e.status = 'live'; e.receiptId = ''; e.receiptName = ''; e.receiptSha = '';
    e.createdBy = by; e.createdAt = now; e.updatedBy = by; e.updatedAt = now; e.rev = 1;
    if (upload) storeReceipt_(book, e, upload);
    writeRow_(sh, sh.getLastRow() + 1, e);
    return logged_(ss, by, book, 'create', e);
  }
  if (item.problem) return {ok: false, error: needsLook_(book, item)};
  var cur = item.entry;
  if (cur.kind !== e.kind) return {ok: false, error: 'an entry can\'t change kind — void it and add a new one'};
  if (sameContent_(cur, e) && cur.status === expects && receiptSame_(cur, upload, drop)) return {ok: true, entry: cur};
  if (Number(b.rev) !== cur.rev) return {ok: false, conflict: true, entry: cur};

  var next = copy_(cur);
  CONTENT.forEach(function (f) { next[f] = e[f]; });
  if (upload) storeReceipt_(book, next, upload);
  else if (drop) { next.receiptId = ''; next.receiptName = ''; next.receiptSha = ''; }
  next.updatedBy = by; next.updatedAt = now; next.rev = cur.rev + 1;
  writeRow_(sh, item.row, next);
  return logged_(ss, by, book, 'update', next);
}

function setStatus_(book, b, status) {
  var by = person_(b.by);
  if (!by) return {ok: false, error: 'who are you? The change has to be signed Alan or Ben'};
  var ss = sheet_(false), item = ss ? load_(ss, book).byId[String(b.id || '')] : null;
  if (!item) return {ok: false, error: 'that entry isn\'t in the sheet any more — reload the tab'};
  if (item.problem) return {ok: false, error: needsLook_(book, item)};
  var cur = item.entry;
  if (cur.status === status) return {ok: true, entry: cur};
  if (Number(b.rev) !== cur.rev) return {ok: false, conflict: true, entry: cur};
  writable_(ss);
  var next = copy_(cur);
  next.status = status; next.updatedBy = by; next.updatedAt = new Date().toISOString(); next.rev = cur.rev + 1;
  writeRow_(ss.getSheetByName(TABS[book]), item.row, next);
  return logged_(ss, by, book, status === 'void' ? 'void' : 'restore', next);
}

/* Set or take out the split that starts at one campaign. The sender says what
   it saw there (was: Ben's share, or null for no change there); if the other
   person changed it first they get a conflict with the schedule as it is now
   — unless it already reads what was asked for, which is the same lost-reply
   retry as a save. */
function split_(book, b) {
  var by = person_(b.by);
  if (!by) return {ok: false, error: 'who are you? The change has to be signed Alan or Ben'};
  var from = String(b.from === null || b.from === undefined ? '' : b.from).trim();
  if (!CAMPAIGN_RE.test(from)) return {ok: false, error: 'Campaign must look like "Fall 2026"'};
  var want = null;
  if (b.remove !== true) {
    want = pct_(b.benPct);
    if (want === null) return {ok: false, error: 'Ben\'s share must be from 0 to 100%'};
  }
  var ss = sheet_(true);
  writable_(ss);
  var s = splits_(ss, book), stuck = s.problems.filter(function (p) { return p.row === 1 || p.from === from; })[0];
  if (stuck) return {ok: false, error: 'row ' + stuck.row + ' of the ' + SPLIT_TABS[book] + ' tab needs a look first: ' + stuck.error};
  var cur = s.byFrom[from] || null, now = cur ? cur.benPct : null;
  if (now === want) return {ok: true, splits: splitsOut_(s)};
  var was = b.was === null || b.was === undefined ? null : pct_(b.was);
  if (now !== was) return {ok: false, conflict: true, splits: splitsOut_(s)};

  var sh = tab_(ss, SPLIT_TABS[book], SPLIT_HEAD), at = new Date().toISOString();
  var row = cur ? cur.row : sh.getLastRow() + 1;
  room_(sh, row);
  var range = sh.getRange(row, 1, 1, SPLIT_HEAD.length);
  range.setNumberFormats([SPLIT_FORMAT]);
  range.setValues([want === null ? ['', '', '', ''] : [guard_(from), want, by, at]]);
  if (want === null) delete s.byFrom[from];
  else s.byFrom[from] = {from: from, benPct: want, setBy: by, setAt: at, row: row};
  var warning = recorded_(ss, by, book, want === null ? 'unsplit' : 'split', from,
                          want === null ? {from: from, removed: true} : {from: from, benPct: want});
  var out = {ok: true, splits: splitsOut_(s)};
  if (warning) out.warning = warning;
  return out;
}

/* Set the buyout terms. The sender says what it saw (was: the terms, or null
   for none yet); if the other person changed them first they get a conflict
   with the terms as they are now — unless they already read what was asked
   for, which is the same lost-reply retry as a save. */
function setBuyout_(book, b) {
  var by = person_(b.by);
  if (!by) return {ok: false, error: 'who are you? The change has to be signed Alan or Ben'};
  var c = buyoutTerms_(b.terms || {}, BUYOUT_SAYS);
  if (c.error) return {ok: false, error: c.error};
  var want = c.terms;
  var ss = sheet_(true);
  writable_(ss);
  var cur = buyout_(ss, book);
  if (cur.problem) return {ok: false, error: 'the ' + BUYOUT_TABS[book] + ' tab needs a look first: ' + cur.problem};
  if (sameTerms_(cur.terms, want)) return {ok: true, buyout: cur.terms};
  var was = b.was ? buyoutTerms_(b.was, BUYOUT_SAYS).terms || {} : null;
  if (!sameTerms_(cur.terms, was)) return {ok: false, conflict: true, buyout: cur.terms};

  var sh = tab_(ss, BUYOUT_TABS[book], BUYOUT_HEAD), at = new Date().toISOString();
  room_(sh, 2);
  var range = sh.getRange(2, 1, 1, BUYOUT_HEAD.length);
  range.setNumberFormats([BUYOUT_FORMAT]);
  range.setValues([[want.slicePct, want.multiple, want.opensWith, by, at]]);
  var stored = {slicePct: want.slicePct, multiple: want.multiple, opensWith: want.opensWith, setBy: by, setAt: at};
  var warning = recorded_(ss, by, book, 'buyout', 'terms', want);
  var out = {ok: true, buyout: stored};
  if (warning) out.warning = warning;
  return out;
}

/* The row is already written when this runs: commit it, then add the History
   line. A History failure must not read as "nothing was saved" — the entry
   went in; only its History line didn't, and the reply says exactly that. */
function logged_(ss, by, book, action, e) {
  var warning = recorded_(ss, by, book, action, e.id, e);
  return warning ? {ok: true, entry: e, warning: warning} : {ok: true, entry: e};
}
function recorded_(ss, by, book, action, id, what) {
  SpreadsheetApp.flush();
  try {
    history_(ss, by, book, action, id, what);
    SpreadsheetApp.flush();
  } catch (err) {
    console.error('SNA Money: ' + action + ' ' + id + ' is saved, but History failed: ' + errText_(err));
    return 'Saved, but the sheet\'s History tab couldn\'t record it (' + errText_(err) + ').';
  }
  return '';
}

/* Hands back one entry's receipt. It looks the file up through the entry and
   checks it sits in that book's receipts folder; it never takes a Drive file
   ID from the caller, because this script runs as Alan with his whole Drive. */
function receipt_(book, b) {
  var ss = sheet_(false), item = ss ? load_(ss, book).byId[String(b.id || '')] : null;
  if (!item) return {ok: false, error: 'that entry isn\'t in the sheet any more — reload the tab'};
  if (item.problem) return {ok: false, error: needsLook_(book, item)};
  var e = item.entry;
  if (!e.receiptId) return {ok: false, error: 'this entry has no receipt'};
  var file;
  try { file = DriveApp.getFileById(e.receiptId); }
  catch (err) { return {ok: false, error: 'couldn\'t open the receipt file: ' + errText_(err)}; }
  if (file.isTrashed()) return {ok: false, error: 'the receipt file is in Drive\'s trash — restore it to see it here'};
  var folderId = PropertiesService.getScriptProperties().getProperty(FOLDER_PROP[book]);
  var home = false, parents = file.getParents();
  while (folderId && parents.hasNext()) if (parents.next().getId() === folderId) { home = true; break; }
  if (!home) return {ok: false, error: 'that receipt isn\'t in the SNA Money receipts folder, so it won\'t be sent'};
  var blob = file.getBlob();
  return {ok: true, name: e.receiptName || file.getName(), mime: blob.getContentType(),
          b64: Utilities.base64Encode(blob.getBytes())};
}

function needsLook_(book, item) {
  return 'row ' + item.row + ' of the ' + TABS[book] + ' tab needs a look first: ' + item.problem;
}

/* ── the sheet ──────────────────────────────────────────────────────── */
/* The spreadsheet, created on the first write; reads before then get null.
   A recorded sheet that won't open is an error with Google's reason — often a
   passing outage — and never a fresh start, which would split the ledger. */
function sheet_(create) {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('MONEY_SHEET_ID');
  if (id) {
    try { return SpreadsheetApp.openById(id); }
    catch (err) {
      throw new Error('couldn\'t open the SNA Money sheet: ' + errText_(err) +
                      ' — try again in a minute; if it keeps failing, check the sheet is still in Alan\'s Drive');
    }
  }
  if (!create) return null;
  var ss = SpreadsheetApp.create('SNA Money');
  ss.getSheets()[0].setName(TABS.live);
  props.setProperty('MONEY_SHEET_ID', ss.getId());
  return ss;
}

/* openById happily opens a sheet sitting in Drive's trash, and saves would
   keep landing there until Drive purges it 30 days later. Refuse to write. */
function writable_(ss) {
  var trashed;
  try { trashed = DriveApp.getFileById(ss.getId()).isTrashed(); }
  catch (err) { throw new Error('couldn\'t check the SNA Money sheet in Drive: ' + errText_(err) + ' — try again in a minute'); }
  if (trashed) throw new Error('the SNA Money sheet is in Drive\'s trash — restore it before anything more is saved');
}

/* A new tab has 1,000 rows, and writing below the last one throws — add room first. */
function room_(sh, row) {
  var max = sh.getMaxRows();
  if (row > max) sh.insertRowsAfter(max, Math.max(500, row - max));
}

function tab_(ss, name, head) {
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    var r = sh.getRange(1, 1, 1, head.length);
    r.setNumberFormat('@');
    r.setValues([head]);
    sh.setFrozenRows(1);
  }
  return sh;
}

/* Every row of one book, parsed. A row that doesn't read cleanly is a
   problem, reported with its row number — never dropped — and the hub won't
   state a settlement for its campaign until someone fixes it. */
function load_(ss, book) {
  var out = {entries: [], problems: [], byId: {}};
  var sh = ss.getSheetByName(TABS[book]);
  if (!sh || sh.getLastRow() === 0) return out;
  var values = sh.getRange(1, 1, sh.getLastRow(), Math.max(sh.getLastColumn(), HEAD.length)).getValues();
  checkHeader_(values[0], TABS[book]);
  var tz = ss.getSpreadsheetTimeZone();
  for (var i = 1; i < values.length; i++) {
    var cells = values[i].slice(0, HEAD.length);
    if (cells.every(function (v) { return v === '' || v === null; })) continue;
    var item = readRow_(cells, tz);
    item.row = i + 1;
    if (item.id && out.byId[item.id]) {
      item.problem = 'the ID ' + item.id + ' is also on row ' + out.byId[item.id].row;
      item.entry = null;
    } else if (item.id) {
      out.byId[item.id] = item;
    }
    if (item.problem) out.problems.push({row: item.row, id: item.id, campaign: item.campaign, error: item.problem});
    else out.entries.push(item.entry);
  }
  return out;
}

function checkHeader_(row, name) {
  for (var i = 0; i < HEAD.length; i++) {
    if (String(row[i] === null ? '' : row[i]).trim() !== HEAD[i]) {
      throw new Error('the ' + name + ' tab\'s header row was changed (column ' + (i + 1) + ' should read "' + HEAD[i] +
                      '"). Its first ' + HEAD.length + ' columns must read: ' + HEAD.join(', '));
    }
  }
}

function readRow_(cells, tz) {
  var g = {};
  HEAD.forEach(function (h, i) { g[h] = cells[i]; });
  var id = text_(g.ID), campaign = text_(g.Campaign);
  var bad = function (why) { return {id: id, campaign: campaign, problem: why}; };
  var c = clean_({id: id, kind: text_(g.Kind), date: day_(g.Date, tz), campaign: campaign, amount: g.Amount,
                  who: text_(g.Who), to: text_(g.To), benPct: g.BenPct, party: text_(g.Party), repId: text_(g.RepID),
                  plan: text_(g.Plan), rate: g.Rate, base: g.Base, category: text_(g.Category), note: text_(g.Note)});
  if (c.error) return bad(c.error);
  var e = c.entry;
  if (numIn_(g.Amount) !== e.amount) {
    return bad(e.plan === 'pct'
      ? 'Amount ' + g.Amount + ' isn\'t ' + e.rate + '% of ' + e.base + ' (that\'s ' + e.amount.toFixed(2) + ')'
      : 'Amount ' + g.Amount + ' has to be dollars and cents');
  }
  e.status = text_(g.Status);
  if (e.status !== 'live' && e.status !== 'void') return bad('Status must be live or void');
  e.rev = numIn_(g.Rev);
  if (!(e.rev >= 1) || e.rev % 1 !== 0) return bad('Rev must be a whole number, 1 or more');
  e.receiptId = text_(g.ReceiptID); e.receiptName = text_(g.ReceiptName); e.receiptSha = text_(g.ReceiptSHA);
  e.createdBy = text_(g.CreatedBy); e.createdAt = text_(g.CreatedAt);
  e.updatedBy = text_(g.UpdatedBy); e.updatedAt = text_(g.UpdatedAt);
  return {id: id, campaign: campaign, entry: e};
}

function writeRow_(sh, row, e) {
  var values = [], formats = [];
  HEAD.forEach(function (h) {
    var v = e[FIELD[h]];
    if (NUMBER_FORMAT[h]) {
      formats.push(NUMBER_FORMAT[h]);
      values.push(v === null || v === undefined || v === '' ? '' : Number(v));
    } else {
      formats.push('@');
      values.push(guard_(v));
    }
  });
  room_(sh, row);
  var range = sh.getRange(row, 1, 1, HEAD.length);
  range.setNumberFormats([formats]);
  range.setValues([values]);
}

function history_(ss, by, book, action, id, what) {
  var sh = tab_(ss, 'History', HISTORY_HEAD), row = sh.getLastRow() + 1;
  room_(sh, row);
  var range = sh.getRange(row, 1, 1, HISTORY_HEAD.length);
  range.setNumberFormat('@');
  range.setValues([[new Date().toISOString(), by, book, action, id, JSON.stringify(what)]]);
}

/* One book's split changes, oldest campaign first. A row that doesn't read is
   reported with its row number and left out, so the campaigns it covered start
   from the change before it until someone fixes it; a changed header row
   leaves out the whole tab. None of it stops the ledger reading. */
function splits_(ss, book) {
  var out = {byFrom: {}, problems: []};
  var sh = ss.getSheetByName(SPLIT_TABS[book]);
  if (!sh || sh.getLastRow() === 0) return out;
  var values = sh.getRange(1, 1, sh.getLastRow(), SPLIT_HEAD.length).getValues();
  for (var i = 0; i < SPLIT_HEAD.length; i++) {
    if (text_(values[0][i]) !== SPLIT_HEAD[i]) {
      out.problems.push({row: 1, from: '', error: 'the header row was changed (column ' + (i + 1) + ' should read "' +
                         SPLIT_HEAD[i] + '"). Its first ' + SPLIT_HEAD.length + ' columns must read: ' + SPLIT_HEAD.join(', ')});
      return out;
    }
  }
  for (var r = 1; r < values.length; r++) {
    var cells = values[r];
    if (cells.every(function (v) { return v === '' || v === null; })) continue;
    var from = text_(cells[0]), share = pct_(cells[1]);
    var why = !CAMPAIGN_RE.test(from) ? 'From must look like "Fall 2026"'
      : share === null ? 'BenPct must be a number from 0 to 100'
      : out.byFrom[from] ? 'the split from ' + from + ' is also on row ' + out.byFrom[from].row : '';
    if (why) { out.problems.push({row: r + 1, from: from, error: why}); continue; }
    out.byFrom[from] = {from: from, benPct: share, setBy: text_(cells[2]), setAt: text_(cells[3]), row: r + 1};
  }
  return out;
}
/* The buyout terms as the Buyout tab holds them: null when none are set, and
   a problem (the terms left out) when row 2 or the header doesn't read. */
function buyout_(ss, book) {
  var sh = ss.getSheetByName(BUYOUT_TABS[book]);
  if (!sh || sh.getLastRow() === 0) return {terms: null, problem: ''};
  var values = sh.getRange(1, 1, Math.max(2, sh.getLastRow()), BUYOUT_HEAD.length).getValues();
  for (var i = 0; i < BUYOUT_HEAD.length; i++) {
    if (text_(values[0][i]) !== BUYOUT_HEAD[i]) {
      return {terms: null, problem: 'the header row was changed (column ' + (i + 1) + ' should read "' + BUYOUT_HEAD[i] +
              '"). Its first ' + BUYOUT_HEAD.length + ' columns must read: ' + BUYOUT_HEAD.join(', ')};
    }
  }
  var row = values[1];
  if (row.every(function (v) { return v === '' || v === null; })) return {terms: null, problem: ''};
  var c = buyoutTerms_({slicePct: row[0], multiple: row[1], opensWith: text_(row[2])}, BUYOUT_READS);
  if (c.error) return {terms: null, problem: 'row 2: ' + c.error};
  c.terms.setBy = text_(row[3]);
  c.terms.setAt = text_(row[4]);
  return {terms: c.terms, problem: ''};
}
/* One set of terms, from the hub (says it in the drawer's words) or from the
   sheet (names the column). index.html's mBuyoutCheck() says the hub's words. */
var BUYOUT_SAYS = {slice: 'The slice must be more than 0% and no more than 100%',
                   multiple: 'The multiple must be more than 0 and no more than 100',
                   opens: 'Opens with must be a campaign like "Fall 2028", or left empty'};
var BUYOUT_READS = {slice: 'SlicePct must be a number more than 0 and no more than 100',
                    multiple: 'Multiple must be a number more than 0 and no more than 100',
                    opens: 'OpensWith must look like "Fall 2028", or be empty'};
function buyoutTerms_(raw, says) {
  var slice = numIn_(raw.slicePct), mult = numIn_(raw.multiple);
  var opens = String(raw.opensWith === null || raw.opensWith === undefined ? '' : raw.opensWith).trim();
  if (slice === null || isNaN(slice) || slice <= 0 || slice > 100) return {error: says.slice};
  if (mult === null || isNaN(mult) || mult <= 0 || mult > 100) return {error: says.multiple};
  if (opens && !CAMPAIGN_RE.test(opens)) return {error: says.opens};
  return {terms: {slicePct: Math.round(slice * 100) / 100, multiple: Math.round(mult * 100) / 100, opensWith: opens}};
}
function sameTerms_(a, b) {
  return a === null || b === null ? a === b
    : a.slicePct === b.slicePct && a.multiple === b.multiple && a.opensWith === b.opensWith;
}

function splitsOut_(s) {
  return Object.keys(s.byFrom).map(function (k) {
    var x = s.byFrom[k];
    return {from: x.from, benPct: x.benPct, setBy: x.setBy, setAt: x.setAt};
  }).sort(function (a, b) { return campaignKey_(a.from) - campaignKey_(b.from); });
}
function campaignKey_(label) {
  var p = String(label).split(' ');
  return Number(p[1]) * 3 + ({Spring: 0, Summer: 1, Fall: 2}[p[0]] || 0);
}

/* Sheets runs a string that starts with = as a formula whatever the cell's
   format says (hub sync PR #15), and reads + - @ as the start of one too. A
   leading ' keeps it text; text_() takes it back off if Sheets kept it. */
function guard_(v) {
  var s = String(v === null || v === undefined ? '' : v);
  return /^[=+\-@]/.test(s) ? '\'' + s : s;
}
function text_(v) {
  var s = isDate_(v) ? v.toISOString() : String(v === null || v === undefined ? '' : v);
  if (s.charAt(0) === '\'' && /^[=+\-@]/.test(s.charAt(1))) s = s.slice(1);
  return s.trim();
}
/* A Date cell (someone typed a date into a cell that lost its text format)
   still means the day it shows in the sheet's own time zone. */
function day_(v, tz) {
  return isDate_(v) ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : text_(v);
}
function isDate_(v) {
  return Object.prototype.toString.call(v) === '[object Date]';
}
function errText_(err) {
  return String((err && err.message) || err);
}
function copy_(o) {
  var out = {};
  for (var k in o) out[k] = o[k];
  return out;
}

/* ── receipts ───────────────────────────────────────────────────────── */
function receiptIn_(r) {
  var mime = String(r.mime || '').toLowerCase();
  if (!RECEIPT_MIME.test(mime)) return {error: 'a receipt has to be a photo or a PDF'};
  var bytes;
  try { bytes = Utilities.base64Decode(String(r.b64 || '')); }
  catch (err) { return {error: 'the receipt didn\'t arrive intact — attach it again'}; }
  if (!bytes.length) return {error: 'the receipt file is empty'};
  if (bytes.length > MAX_RECEIPT) return {error: 'that receipt is too big — 5 MB max'};
  var name = String(r.name || '').replace(/[\\\/:*?"<>| -]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  return {bytes: bytes, mime: mime, name: name || 'receipt', sha: sha256_(bytes)};
}

/* Files the receipt and points the entry at it. The entry keeps the file's
   SHA-256 (ReceiptSHA), which is how a retried save recognises a receipt it
   already filed — phones name every photo image.jpg, so the name can't tell,
   and the check needs no trip to Drive that could fail on its own. */
function storeReceipt_(book, e, up) {
  var ext = up.mime === 'application/pdf' ? 'pdf' : up.mime.split('/')[1].replace('jpeg', 'jpg');
  var fileName = e.date + ' ' + e.kind + ' ' + e.amount.toFixed(2) + ' ' + e.id + '.' + ext;
  var file = folder_(book).createFile(Utilities.newBlob(up.bytes, up.mime, fileName));
  e.receiptId = file.getId();
  e.receiptName = up.name;
  e.receiptSha = up.sha;
}

function receiptSame_(cur, upload, drop) {
  if (upload) return !!cur.receiptId && cur.receiptSha === upload.sha;
  if (drop) return !cur.receiptId;
  return true;
}

/* The receipts folder, made the first time a receipt arrives. A recorded
   folder that won't open, or sits in the trash, is an error with the reason —
   never a reason to start another, which would lose every receipt filed. */
function folder_(book) {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty(FOLDER_PROP[book]);
  if (id) {
    var f;
    try { f = DriveApp.getFolderById(id); }
    catch (err) { throw new Error('couldn\'t open the receipts folder: ' + errText_(err) + ' — try again in a minute'); }
    if (f.isTrashed()) throw new Error('the receipts folder is in Drive\'s trash — restore it (Script Property ' + FOLDER_PROP[book] + ')');
    return f;
  }
  var made = book === 'test' ? folder_('live').createFolder('Test') : DriveApp.createFolder('SNA Money Receipts');
  props.setProperty(FOLDER_PROP[book], made.getId());
  return made;
}

function sha256_(bytes) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes).map(function (b) {
    return ('0' + (b & 255).toString(16)).slice(-2);
  }).join('');
}

/* ── validation ─────────────────────────────────────────────────────── */
/* One entry, as the hub sends it or as a sheet row reads. Returns {entry},
   every field normalised, or {error} in words the hub shows as they are.
   index.html's mCheck() says the same things; a test holds them together. */
function clean_(raw) {
  var t = function (v, max) {
    return String(v === null || v === undefined ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);
  };
  var e = {id: t(raw.id, 40), kind: t(raw.kind, 10), date: t(raw.date, 10), campaign: t(raw.campaign, 20),
           amount: null, who: person_(raw.who), to: '', benPct: null, party: '', repId: '', plan: '',
           rate: null, base: null, category: '', note: t(raw.note, 500)};
  var a;
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(e.id)) return {error: 'the entry\'s ID is missing or malformed'};
  if (KINDS.indexOf(e.kind) < 0) return {error: 'Kind must be income, expense or settle'};
  if (!validDay_(e.date)) return {error: 'Date must be a real day, written YYYY-MM-DD'};
  if (!CAMPAIGN_RE.test(e.campaign)) return {error: 'Campaign must look like "Fall 2026"'};
  if (!e.who) return {error: WHO_LABEL[e.kind] + ' must be Alan or Ben'};
  if (e.kind === 'settle') {
    e.to = person_(raw.to);
    if (!e.to || e.to === e.who) return {error: 'A settle-up goes from one of you to the other'};
    a = dollars_(raw.amount, 'Amount', MAX_AMOUNT);
    if (a.error) return a;
    e.amount = a.value;
    return {entry: e};
  }
  e.party = t(raw.party, 120);
  if (!e.party) return {error: e.kind === 'income' ? 'Say who paid' : 'Say what the expense was for'};
  var share = numIn_(raw.benPct);
  if (share === null || isNaN(share) || share < 0 || share > 100) return {error: 'Ben\'s share must be from 0 to 100%'};
  e.benPct = Math.round(share * 100) / 100;
  if (e.kind === 'expense') {
    e.category = t(raw.category, 40);
    a = dollars_(raw.amount, 'Amount', MAX_AMOUNT);
    if (a.error) return a;
    e.amount = a.value;
    return {entry: e};
  }
  e.repId = t(raw.repId, 20);
  if (e.repId && !/^[A-Za-z0-9_-]+$/.test(e.repId)) return {error: 'the mentee\'s RepID is malformed'};
  e.plan = t(raw.plan, 4);
  if (e.plan === 'flat') {
    a = dollars_(raw.amount, 'Amount', MAX_AMOUNT);
    if (a.error) return a;
    e.amount = a.value;
    return {entry: e};
  }
  if (e.plan !== 'pct') return {error: 'Plan must be % of commission sales or flat'};
  a = dollars_(raw.base, 'Commission sales', MAX_BASE);
  if (a.error) return a;
  e.base = a.value;
  var rate = numIn_(raw.rate);
  if (rate === null || isNaN(rate) || rate <= 0 || rate > 100) return {error: 'The rate must be more than 0% and no more than 100%'};
  e.rate = Math.round(rate * 10000) / 10000;
  var cents = Math.round(Number((e.base * e.rate).toFixed(4)));          // base × rate% in dollars = base × rate in cents
  if (cents <= 0) return {error: 'That works out to $0.00'};
  e.amount = cents / 100;
  return {entry: e};
}

function dollars_(v, label, max) {
  var n = numIn_(v);
  if (n === null || isNaN(n)) return {error: label + ' must be a number'};
  var cents = Math.round(Number((n * 100).toFixed(4)));
  if (cents <= 0) return {error: label + ' must be more than $0.00'};
  if (cents > max * 100) return {error: label + ' can\'t be more than $' + String(max).replace(/\B(?=(\d{3})+$)/g, ',')};
  return {value: cents / 100};
}

/* A number from JSON or from a cell. "$1,200.50" reads as 1200.5, blank as
   null; anything else that isn't a plain number is NaN. A negative number
   passes through so the caller can say it must be more than $0.00. */
function numIn_(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return isFinite(v) ? v : NaN;
  var s = String(v).trim().replace(/^\$/, '').replace(/,/g, '');
  if (s === '') return null;
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}

/* Ben's share of something, 0–100 to the hundredth; null if it isn't one. */
function pct_(v) {
  var n = numIn_(v);
  return n === null || isNaN(n) || n < 0 || n > 100 ? null : Math.round(n * 100) / 100;
}

function person_(v) {
  var s = String(v === null || v === undefined ? '' : v).trim().toLowerCase();
  return s === 'alan' ? 'Alan' : s === 'ben' ? 'Ben' : '';
}

function validDay_(s) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s));
  if (!m) return false;
  var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

function sameContent_(a, b) {
  for (var i = 0; i < CONTENT.length; i++) {
    var x = a[CONTENT[i]], y = b[CONTENT[i]];
    if (String(x === null || x === undefined ? '' : x) !== String(y === null || y === undefined ? '' : y)) return false;
  }
  return true;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
