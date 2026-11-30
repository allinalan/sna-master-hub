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
  const env = {calls:[], toasts:[], dismissed:[], status:[], timers:[], conflicts:0, store:new Map()};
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
    " get SYNC_LOCKED(){ return SYNC_LOCKED; }, setEdits(n){ OTHER_EDITS = n; }};");
  const team = {key:o.key === undefined ? "test-coach-key-not-real" : o.key};
  const api = run(fetchStub, localStorageStub, () => el,
    (msg, opt) => env.toasts.push({msg, opt}), k => env.dismissed.push(k), () => {}, d => d, () => {},
    () => { env.conflicts++; }, (fn, ms) => { env.timers.push({fn, ms}); return env.timers.length; }, () => {},
    team, "hubtest", () => "");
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

(async () => {
  let failed = 0;
  for(const [name, fn] of cases){
    try{ await fn(); }
    catch(e){ failed++; console.error("FAIL: " + name + "\n  " + (e && e.message)); }
  }
  if(failed){ console.error(`\n${failed} of ${cases.length} failing`); process.exit(1); }
  console.log(`\nall ${cases.length} passing`);
})();
