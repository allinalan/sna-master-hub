// node tests/sync-auth.test.js
// The hub page's side of the shared-copy rules (2026-11-30): pull and push in
// index.html's SHARED SYNC block, run on stubs. The coach key goes in the POST
// body and never in a URL; no key means nothing is sent and the status line
// says so; a refusal is said once, is never retried on its own, and leaves the
// unsent edits counted so they go up after a key is entered.
"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const src = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const a = src.indexOf("const SYNC = {"), b = src.indexOf("/* both sides edited the same version");
if(a < 0 || b < a){ console.error("FAIL: can't find the SHARED SYNC block in index.html"); process.exit(1); }
const block = src.slice(a, b);

function page(opts){
  const o = opts || {};
  const env = {calls:[], toasts:[], dismissed:[], status:[], timers:[], conflicts:0, store:new Map(o.store || []), prompts:0};
  const replies = (o.replies || []).slice();
  const fetchStub = async (url, init) => {
    env.calls.push({url, init});
    const r = replies.length ? replies.shift() : {ok:true, rev:0, data:null};
    return {json:async () => r};
  };
  const localStorageStub = {getItem:k => (env.store.has(k) ? env.store.get(k) : null), setItem:(k, v) => env.store.set(k, String(v))};
  const el = {textContent:"", className:"", style:{}};
  const run = new Function("fetch", "localStorage", "$", "toast", "dismissToast", "render", "migrate", "replayMark",
    "showConflict", "setTimeout", "clearTimeout", "TEAM", "STORE_KEY", "prompt",
    "let DATA = {calendar:[]}, DF = null, OTHER_EDITS = " + (o.otherEdits || 0) + ", CI_JOURNAL = [];\n" + block +
    "\n;return {pull, push, scheduleSync, get OTHER_EDITS(){ return OTHER_EDITS; }, get PENDING(){ return PENDING; }," +
    " get SYNC_LOCKED(){ return SYNC_LOCKED; }, setEdits(n){ OTHER_EDITS = n; }, whoAmI, askWho};");
  const team = {key:o.key === undefined ? "test-coach-key-not-real" : o.key};
  const api = run(fetchStub, localStorageStub, () => el,
    (msg, opt) => env.toasts.push({msg, opt}), k => env.dismissed.push(k), () => {}, d => d, () => {},
    () => { env.conflicts++; }, (fn, ms) => { env.timers.push({fn, ms}); return env.timers.length; }, () => {},
    team, "hubtest", () => { env.prompts++; return o.answer || ""; });
  return {env, api, team, el};
}

const cases = [
  ["no coach key: pull and push send nothing, and the status line says why", async () => {
    const {env, api, el} = page({key:""});
    await api.pull(true);
    await api.push();
    assert.strictEqual(env.calls.length, 0);
    assert.ok(/coach key/.test(el.textContent), el.textContent);
    assert.strictEqual(api.SYNC_LOCKED, "nokey");
    assert.strictEqual(env.toasts.length, 1);                      // said once, not once per call
  }],

  ["the key travels in the POST body, never in the URL", async () => {
    const {env, api, team} = page({replies:[{ok:true, rev:0, data:null}, {ok:true, rev:1, updated:"2026-11-30T00:00:00Z"}]});
    await api.pull(true);
    await api.push();
    assert.strictEqual(env.calls.length, 2);
    for(const c of env.calls){
      assert.ok(!c.url.includes(team.key) && !/[?&](key|token)=/.test(c.url), c.url);
      assert.strictEqual(c.init.method, "POST");
      assert.strictEqual(JSON.parse(c.init.body).key, team.key);
      assert.ok(!("token" in JSON.parse(c.init.body)));
    }
    assert.strictEqual(JSON.parse(env.calls[0].init.body).action, "read");
    assert.strictEqual(JSON.parse(env.calls[1].init.body).action, "save");
  }],

  ["a refused save is said once, not retried, and the edit stays counted", async () => {
    const {env, api, el} = page({otherEdits:1, replies:[{ok:false, error:"unauthorized", why:"coach key required"}]});
    await api.push();
    assert.strictEqual(env.calls.length, 1);
    assert.strictEqual(env.timers.length, 0);                      // no quiet retry, no re-push
    assert.strictEqual(api.OTHER_EDITS, 1);
    assert.strictEqual(api.SYNC_LOCKED, "refused");
    assert.ok(/refused/.test(el.textContent));
    assert.strictEqual(env.toasts.length, 1);
    assert.ok(/this computer/.test(env.toasts[0].msg));
  }],

  ["a refused pull is said once across polls and replaces nothing", async () => {
    const no = {ok:false, error:"unauthorized"};
    const {env, api} = page({replies:[no, no, no]});
    await api.pull(); await api.pull(); await api.pull();
    assert.strictEqual(env.calls.length, 3);
    assert.strictEqual(env.toasts.length, 1);
    assert.strictEqual(env.store.get("hubtest"), undefined);       // nothing written over the local copy
  }],

  ["once the key works again the lock lifts and the toast goes", async () => {
    const {env, api} = page({replies:[{ok:false, error:"unauthorized"}, {ok:true, rev:0, data:null}]});
    await api.pull(true);
    assert.strictEqual(api.SYNC_LOCKED, "refused");
    await api.pull(true);
    assert.strictEqual(api.SYNC_LOCKED, "");
    assert.ok(env.dismissed.includes("sync"));
  }],
];

/* ── the roster's personal links (SNA auth v2): read off the page source ── */
cases.push(
  ["the roster's links come from repLinks and are never built or logged with a token here", async () => {
    assert.ok(/action:"repLinks", key:TEAM\.key/.test(src), "links are minted by the hub script with the coach key");
    assert.ok(!/[?&]k=/.test(src.replace(/\/\*[\s\S]*?\*\//g, "")), "a k= query parameter is built somewhere");
    assert.ok(!/console\.(log|warn)\([^)]*REP_LINKS\[/.test(src), "a signed link is logged");
  }],
  ["'new link' reissues through the check-in script with the coach key, after a confirm, and keeps the answer's link", async () => {
    const i = src.indexOf("async function repReissue(");
    assert.ok(i > 0);
    const fn = src.slice(i, i + 900);
    assert.ok(/confirm\(/.test(fn) && /teamCall\(\{action: "repLink", repId: String\(repId\), op: "reissue"/.test(fn));
    assert.ok(/REP_LINKS\[String\(repId\)\] = out\.link\.url/.test(fn));
    assert.ok(/data-repreissue=/.test(src));
  }],
  ["the roster never builds an unsigned ?rep= link: no signed link = a 'no link' note, not a link", async () => {
    const i = src.indexOf("function repLink(repId, tab)");
    assert.ok(i > 0);
    const fn = src.slice(i, src.indexOf("\n}", i) + 2);
    const repLink = new Function("REP_LINKS", fn + "\n;return repLink;")({r01:"https://allinalan.github.io/sna-dashboard/?rep=r01#k=1.20900.AAAA"});
    assert.strictEqual(repLink("r02"), "");
    assert.strictEqual(repLink("r02", "skills"), "");
    assert.strictEqual(repLink("r01", "skills"), "https://allinalan.github.io/sna-dashboard/?rep=r01#k=1.20900.AAAA&tab=skills");
    const code = src.replace(/\/\*[\s\S]*?\*\//g, "");
    assert.ok(!/sna-dashboard\/\?rep=" *\+/.test(code), "a ?rep= link is built by string concatenation");
    assert.ok(!/unsigned: opens with your coach key/.test(src));
    assert.ok(/no link<\/span>/.test(src));
  }],
  ["the hub page reads no sheet over gviz", async () => {
    assert.ok(!/gviz|\/tq\?/.test(src.replace(/\/\*[\s\S]*?\*\//g, "")));
  }],
  ["'locked' (only an old script says it) is not told as other people's wrong tries", async () => {
    const i = src.indexOf("function teamErrText(out)");
    const fn = src.slice(i, src.indexOf("\n}", i) + 2);
    const said = new Function(fn + "\n;return teamErrText;")()({ok:false, error:"locked"});
    assert.ok(!/15 minutes|repeated|paused|try again after/i.test(said), said);
    assert.ok(/key was kept/.test(said), said);
  }],
  ["a paused or unset coach key is said in words and does not wipe the key", async () => {
    assert.ok(/function teamErrText\(out\)/.test(src));
    const i = src.indexOf("async function teamLoad(");
    const fn = src.slice(i, i + 900);
    assert.ok(/TEAM\.err = teamErrText\(out\)/.test(fn));
    assert.ok(/out\.error === "bad key"\)\{\s*TEAM\.key = ""/.test(fn), "only 'bad key' forgets the key");
  }],
  ["a coach's own key: the first read names this browser after the key, nobody is asked, and saves say that name", async () => {
    const {env, api} = page({store:[["hubtest:who", "someone else"]],
      replies:[{ok:true, role:"coach", coach:"Ben", rev:0, data:null}, {ok:true, rev:1, updated:"2026-12-02T00:00:00Z"}]});
    await api.pull(true);
    assert.strictEqual(api.whoAmI(), "Ben");
    assert.strictEqual(env.store.get("hubtest:who"), "Ben");
    assert.strictEqual(env.prompts, 0);
    await api.push();
    assert.strictEqual(JSON.parse(env.calls[1].init.body).by, "Ben");
    api.askWho(true);                                             // clicking the status label explains instead of asking
    assert.strictEqual(env.prompts, 0);
    assert.ok(/Ben: the name your coach key carries/.test(env.toasts[env.toasts.length - 1].msg));
  }],
  ["the old shared key (no name) and no name yet: asked once, after the first read, never again on later polls", async () => {
    const {env, api} = page({answer:"Alan", replies:[{ok:true, role:"coach", coach:"", rev:0, data:null}, {ok:true, role:"coach", coach:"", rev:0, data:null}]});
    await api.pull(true);
    await api.pull();
    assert.strictEqual(env.prompts, 1);
    assert.strictEqual(api.whoAmI(), "Alan");
  }],
  ["the old shared key with a name already kept: never asked; an old script that sends no coach changes nothing", async () => {
    const {env, api} = page({store:[["hubtest:who", "Alan"]], replies:[{ok:true, rev:0, data:null}]});
    await api.pull(true);
    assert.strictEqual(env.prompts, 0);
    assert.strictEqual(api.whoAmI(), "Alan");
  }],
  ["no key: nobody is asked who they are (the sign-in form asks)", async () => {
    const {env, api} = page({key:""});
    await api.pull(true);
    assert.strictEqual(env.prompts, 0);
    assert.ok(!/\n\s*askWho\(\);/.test(src), "a boot-time askWho() is back");
  }],
  ["the key box is a sign-in form a password manager can fill: name + key, a real submit, no click-only unlock", async () => {
    const i = src.indexOf("function keyGateHtml(");
    const gate = src.slice(i, src.indexOf("\n}\n", i));
    assert.ok(/<form class="gate-form" data-teamform/.test(gate), "no form");
    assert.ok(/id="teamWho" name="username" autocomplete="username"/.test(gate));
    assert.ok(/id="teamKey" name="password" type="password" autocomplete="current-password"/.test(gate));
    assert.ok(/<button class="btn primary" type="submit">Unlock<\/button>/.test(gate));
    assert.ok(!/data-teamact="unlock"/.test(src), "an unlock button the click handler would cancel");
    assert.ok(/document\.addEventListener\("submit", e => \{\s*if\(!e\.target\.closest\("\[data-teamform\]"\)\) return;\s*e\.preventDefault\(\);\s*teamUnlock\(\);/.test(src));
    assert.ok(!/e\.target\.id === "teamKey"/.test(src), "the old Enter handler would unlock twice");
    const u = src.slice(src.indexOf("function teamUnlock("), src.indexOf("function teamUnlock(") + 700);
    assert.ok(/localStorage\.setItem\("sna_coach_key", TEAM\.key\)/.test(u) && !/console\.|Logger/.test(u));
  }],
  ["links off the hub leave no Referer", async () => {
    assert.ok(/<meta name="referrer" content="no-referrer">/.test(src));
  }]
);

(async () => {
  let failed = 0;
  for(const [name, fn] of cases){
    try{ await fn(); }
    catch(e){ failed++; console.error("FAIL: " + name + "\n  " + (e && e.message)); }
  }
  if(failed){ console.error(`\n${failed} of ${cases.length} failing`); process.exit(1); }
  console.log(`\nall ${cases.length} passing`);
})();
