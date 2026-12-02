// node tests/hub-sync.test.js
// SharpNinja-Hub-Sync.gs — the hub's shared copy — on in-memory Apps Script
// fakes: who may read and write it (2026-11-30). A coach key from Script
// Properties for the coaches, a signed personal link for a mentee, the public
// calendar for anyone, and the optimistic baseRev + script lock on every save.
// Links are SNA auth v2 (versioned, expiring, after #); the link rules themselves
// are tests/sna-auth.test.js. All data here is invented.
"use strict";
const assert = require("assert");
const crypto = require("crypto");
const path = require("path");
const {makeGas, loadGs, addRegistry, repToken} = require("./gas-fakes.js");

const GS = path.join(__dirname, "..", "SharpNinja-Hub-Sync.gs");
const COACH = "test-coach-key-not-real";
const SECRET = "test-rep-link-secret-0123456789abcdefghijklmnop";
const TODAY = () => Math.floor(Date.now() / 86400000);
/* a personal link token: v.e.HMAC-SHA256(secret, "sna-link-v2|id|v|e"), computed independently */
const sig = (id, secret, v, e) => repToken(secret || SECRET, id, v || 1, e || TODAY() + 120);
const repAuth = id => ({rep:id, k:sig(id)});
/* a key per coach (2026-12-02): invented keys and their fingerprints in COACH_KEYS */
const fp = key => crypto.createHash("sha256").update("sna-coach-key|" + key, "utf8").digest("hex");
const ALAN = "aLn7-Qx2wE9rT4yU8iO3pZk1", BEN = "bEn5_Hj8kL2mN6bV9cX4zS7d", MAC = "mAc3-Pq6wR1tY5uI0oP8aS2d";
const KEYS = JSON.stringify({Alan:fp(ALAN), "Alan:mac":fp(MAC), Ben:fp(BEN)});

/* an invented hub copy, with something private in every corner */
const HUB = () => ({
  calendar:[
    {date:"2026-12-01", time:"19:00", topic:"Closing Basics", presenter:"Coach A", status:"", track:"Demos", cid:"c1",
     alt:"Plan B topic", altPresenter:"Coach B", mainNotes:["private coach note"],
     extra:[{cid:"c2", type:"hotseat", topic:"Hot Seat", presenter:"Coach B", time:"", speaker:"", date:"2026-12-03", notes:["private extra note"]}]},
    {date:"2026-12-08", topic:"", status:"off", cid:"c3", extra:[]}
  ],
  topicTiers:{"Closing Basics":1, "Hot Seat":2},
  meta:{callTime:"19:00", private:"meta note"},
  checkins:{"Fall 2026":{t01:{"2026-11-24":"one"}, t02:{"2026-11-24":"done", "2026-12-01":"one"}}},
  attendance:{c1:{done:true, skip:false, expected:["t01", "t02"], marks:{t01:"on", t02:"x"}, makeup:"A9", for:"Path", note:"private roll note"},
               c2:{done:false, expected:["t01"], marks:{}}},
  business:{agenda:[{t:"Pay plan for t02", note:"private business note"}]},
  notes:"private hub notes"
});

function boot(props, seed, registry){
  const gas = makeGas({props: props || {COACH_KEY:COACH, REP_LINK_SECRET:SECRET}});
  if(registry !== false) addRegistry(gas, registry || []);
  const api = loadGs(GS, gas.globals);
  api.setup();
  const call = body => api.call(body);
  if(seed !== false){                           // put a first copy in, as a coach
    const j = call({action:"save", key:COACH, baseRev:0, by:"Coach A", data:HUB()});
    assert.strictEqual(j.ok, true, JSON.stringify(j));
  }
  const coachRead = () => call({action:"read", key:COACH});
  return {gas, api, call, coachRead};
}
const PRIVATE = ["private coach note", "private extra note", "Plan B topic", "meta note", "private roll note",
                 "private business note", "private hub notes"];

const cases = [
  ["GET is the public calendar: topics, dates, tiers, call time and each call's make-up, nothing private", () => {
    const {api} = boot();
    for(const q of [{}, {token:"legacy-shared-word"}, {key:COACH}]){
      const j = api.get(q);
      assert.strictEqual(j.ok, true);
      assert.strictEqual(j.api, 4);
      const s = JSON.stringify(j);
      for(const p of PRIVATE) assert.ok(!s.includes(p), p);
      assert.ok(!s.includes("checkins") && !s.includes("business") && !s.includes("marks") && !s.includes("expected"));
      assert.ok(!/t0\d/.test(s), "a RepID leaked: " + s);
      assert.strictEqual(j.rev, 1);
      assert.deepStrictEqual(j.data.attendance, {c1:{makeup:"A9", for:"Path"}});   // what the check-in script and sna_assign read
      assert.deepStrictEqual(j.data.calendar[0], {date:"2026-12-01", time:"19:00", topic:"Closing Basics", presenter:"Coach A",
        status:"", track:"Demos", cid:"c1",
        extra:[{cid:"c2", type:"hotseat", date:"2026-12-03", time:"", topic:"Hot Seat", presenter:"Coach B", speaker:""}]});
      assert.deepStrictEqual(j.data.topicTiers, {"Closing Basics":1, "Hot Seat":2});
      assert.deepStrictEqual(j.data.meta, {callTime:"19:00"});
    }
  }],

  ["GET on an empty hub is an empty calendar, not an error", () => {
    const {api} = boot(null, false);
    assert.deepStrictEqual(api.get().data, {calendar:[], topicTiers:{}, meta:{callTime:""}, attendance:{}});
  }],

  ["the coach key reads the whole copy; a wrong, missing or non-string key reads nothing", () => {
    const {call, coachRead} = boot();
    const j = coachRead();
    assert.strictEqual(j.ok, true);
    assert.strictEqual(j.role, "coach");
    assert.strictEqual(j.rev, 1);
    assert.strictEqual(j.by, "Coach A");
    assert.deepStrictEqual(j.data, HUB());
    for(const bad of [{key:"nope"}, {}, {key:""}, {key:12345}, {token:"legacy-shared-word"}]){
      const r = call(Object.assign({action:"read"}, bad));
      assert.deepStrictEqual([r.ok, r.error, r.data], [false, "unauthorized", undefined]);
    }
  }],

  ["a save needs the coach key: the old shared token, a rep link or nothing is refused and writes nothing", () => {
    const {call, coachRead} = boot();
    const evil = {calendar:[], notes:"overwritten"};
    for(const who of [{token:"legacy-shared-word"}, repAuth("t01"), {}, {key:"nope"}]){
      for(const action of ["save", undefined]){                // the pre-API-2 page sent no action
        const body = Object.assign({baseRev:1, by:"x", data:evil}, who);
        if(action) body.action = action;
        const j = call(body);
        assert.strictEqual(j.ok, false);
        assert.strictEqual(j.error, "unauthorized");
      }
    }
    assert.strictEqual(coachRead().rev, 1);
    assert.deepStrictEqual(coachRead().data, HUB());
  }],

  ["a coach's save keeps the optimistic concurrency: a stale baseRev gets the current copy back", () => {
    const {call, coachRead} = boot();
    const mine = Object.assign(HUB(), {notes:"edited"});
    const ok = call({action:"save", key:COACH, baseRev:1, by:"Coach B", data:mine});
    assert.deepStrictEqual([ok.ok, ok.rev], [true, 2]);
    const stale = call({key:COACH, baseRev:1, by:"Coach A", data:HUB()});   // no action = save, as before
    assert.strictEqual(stale.ok, false);
    assert.strictEqual(stale.conflict, true);
    assert.strictEqual(stale.rev, 2);
    assert.strictEqual(stale.by, "Coach B");
    assert.strictEqual(stale.data.notes, "edited");
    assert.strictEqual(coachRead().data.notes, "edited");
  }],

  ["a busy lock is an error, not a silent drop", () => {
    const {gas, call, coachRead} = boot();
    gas.state.lockBusy = true;
    const j = call({action:"save", key:COACH, baseRev:1, by:"Coach A", data:{notes:"late"}});
    assert.strictEqual(j.ok, false);
    assert.ok(/Lock timeout/.test(j.error));
    gas.state.lockBusy = false;
    assert.strictEqual(coachRead().rev, 1);
  }],

  ["a save without a hub copy is refused", () => {
    const {call, coachRead} = boot();
    assert.strictEqual(call({action:"save", key:COACH, baseRev:1, by:"Coach A"}).ok, false);
    assert.strictEqual(coachRead().rev, 1);
  }],

  ["a mentee's signed link reads the calendar plus their own squares and marks, nobody else's", () => {
    const {call} = boot();
    const j = call(Object.assign({action:"read"}, repAuth("t01")));
    assert.strictEqual(j.ok, true);
    assert.strictEqual(j.role, "rep");
    const s = JSON.stringify(j);
    for(const p of PRIVATE) assert.ok(!s.includes(p), p);
    assert.ok(!s.includes("t02"), "another mentee's id leaked: " + s);
    assert.strictEqual(j.rev, undefined);
    assert.deepStrictEqual(j.data.checkins, {"Fall 2026":{t01:{"2026-11-24":"one"}}});
    assert.deepStrictEqual(j.data.attendance, {c1:{done:true, skip:false, makeup:"A9", for:"Path", expected:["t01"], marks:{t01:"on"}},
                                               c2:{done:false, expected:["t01"], marks:{}}});
    assert.strictEqual(j.data.calendar.length, 2);
    const other = call(Object.assign({action:"read"}, repAuth("t09")));     // on no roll and no board
    assert.deepStrictEqual(other.data.checkins, {});
    assert.deepStrictEqual(other.data.attendance.c1, {done:true, skip:false, makeup:"A9", for:"Path", expected:[], marks:{}});
  }],

  ["a tampered, foreign, short or missing signature reads nothing", () => {
    const {call} = boot();
    const good = sig("t01"), n = good.length;
    const flip = good.slice(0, n - 5) + (good[n - 5] === "A" ? "B" : "A") + good.slice(n - 4);
    for(const auth of [{rep:"t01", k:flip}, {rep:"t01", k:sig("t02")}, {rep:"t01", k:good.slice(0, 22)},
                       {rep:"t01"}, {rep:"T01", k:good}, {rep:"t01", k:sig("t01", "another-secret-0123456789abcdefghijklmnopq")},
                       {rep:"t01", k:sig("t01", null, 2)}, {rep:"t01", k:sig("t01", null, 1, TODAY() - 1)}]){
      const j = call(Object.assign({action:"read"}, auth));
      assert.strictEqual(j.error, "unauthorized", JSON.stringify(auth));
      assert.strictEqual(j.data, undefined);
    }
  }],

  ["repLinks is coach-only and signs exactly what the reads verify", () => {
    const {call} = boot();
    assert.strictEqual(call(Object.assign({action:"repLinks", repIds:["t01"]}, repAuth("t01"))).error, "unauthorized");
    assert.strictEqual(call({action:"repLinks", repIds:["t01"]}).error, "unauthorized");
    assert.ok(/repIds/.test(call({action:"repLinks", key:COACH}).error));
    const j = call({action:"repLinks", key:COACH, repIds:["t01", "t02", "no spaces allowed"]});
    assert.strictEqual(j.ok, true);
    assert.deepStrictEqual(j.links.map(l => [l.repId, l.k]), [["t01", sig("t01")], ["t02", sig("t02")]]);
    assert.deepStrictEqual(j.skipped, ["no spaces allowed"]);
    assert.strictEqual(j.links[0].url, "https://allinalan.github.io/sna-dashboard/?rep=t01#k=" + sig("t01"));
    assert.strictEqual(call(Object.assign({action:"read"}, {rep:"t02", k:j.links[1].k})).role, "rep");
  }],

  ["without COACH_KEY or REP_LINK_SECRET in Script Properties, only GET answers", () => {
    const {call, api} = boot({}, false);
    assert.strictEqual(call({action:"read", key:""}).error, "unauthorized");
    assert.strictEqual(call({action:"save", key:"", baseRev:0, data:HUB()}).error, "unauthorized");
    assert.strictEqual(call(Object.assign({action:"read"}, {rep:"t01", k:sig("t01", "")})).error, "unauthorized");
    assert.strictEqual(api.get().ok, true);
    const short = boot({COACH_KEY:COACH, REP_LINK_SECRET:"too-short"});
    assert.strictEqual(short.call(Object.assign({action:"read"}, {rep:"t01", k:sig("t01", "too-short")})).error, "unauthorized");
    const nolinks = short.call({action:"repLinks", key:COACH, repIds:["t01"]});
    assert.strictEqual(nolinks.error, "not_configured");
    assert.ok(/REP_LINK_SECRET/.test(nolinks.why));
    const noreg = boot(null, true, false);
    assert.strictEqual(noreg.call(Object.assign({action:"read"}, repAuth("t01"))).why, "not_configured");
    assert.strictEqual(noreg.coachRead().ok, true);                       // the coach doesn't need the registry
  }],

  ["a revoked mentee's link reads nothing; a reissued one's old link is 'replaced'", () => {
    const {call} = boot(null, true, [["t01", 1, "Y"], ["t02", 2, ""]]);
    assert.strictEqual(call(Object.assign({action:"read"}, repAuth("t01"))).error, "unauthorized");
    assert.strictEqual(call(Object.assign({action:"read"}, repAuth("t02"))).why, "link_replaced");
    assert.strictEqual(call(Object.assign({action:"read"}, {rep:"t02", k:sig("t02", null, 2)})).ok, true);
    const links = call({action:"repLinks", key:COACH, repIds:["t01", "t02"]}).links;
    assert.deepStrictEqual(links.map(l => [l.repId, l.v, !!l.url]), [["t01", 1, false], ["t02", 2, true]]);
  }],

  ["a weak COACH_KEY is no coach key: the copy can't be read or saved with it", () => {
    const {call} = boot({COACH_KEY:"sna2026", REP_LINK_SECRET:SECRET}, false);
    assert.strictEqual(call({action:"read", key:"sna2026"}).why, "not_configured");
    assert.strictEqual(call({action:"save", key:"sna2026", baseRev:0, data:HUB()}).error, "unauthorized");
  }],

  ["each coach's own key reads the copy and is told its name; the old shared key reads it with no name", () => {
    const {call} = boot({COACH_KEY:COACH, COACH_KEYS:KEYS, REP_LINK_SECRET:SECRET});
    const ben = call({action:"read", key:BEN});
    assert.deepStrictEqual([ben.ok, ben.role, ben.coach], [true, "coach", "Ben"]);
    assert.deepStrictEqual(ben.data, HUB());
    assert.strictEqual(call({action:"read", key:MAC}).coach, "Alan");
    assert.strictEqual(call({action:"read", key:COACH}).coach, "");
  }],
  ["a save with a coach's own key is signed with its name, whatever the page sent; the old shared key keeps the page's", () => {
    const {call} = boot({COACH_KEY:COACH, COACH_KEYS:KEYS, REP_LINK_SECRET:SECRET});
    assert.strictEqual(call({action:"save", key:BEN, baseRev:1, by:"Alan", data:HUB()}).ok, true);
    assert.strictEqual(call({action:"read", key:ALAN}).by, "Ben");
    const stale = call({action:"save", key:ALAN, baseRev:1, by:"someone", data:HUB()});
    assert.strictEqual(stale.conflict, true);
    assert.strictEqual(stale.by, "Ben");                                // the conflict names who really saved
    assert.strictEqual(call({action:"save", key:COACH, baseRev:2, by:"Coach A", data:HUB()}).ok, true);
    assert.strictEqual(call({action:"read", key:BEN}).by, "Coach A");
  }],
  ["Ben's entry taken out of COACH_KEYS: his key reads and saves nothing from the next call on", () => {
    const {call, gas} = boot({COACH_KEYS:KEYS, REP_LINK_SECRET:SECRET}, false);
    assert.strictEqual(call({action:"read", key:BEN}).ok, true);
    gas.state.props.set("COACH_KEYS", JSON.stringify({Alan:fp(ALAN), "Alan:mac":fp(MAC)}));
    assert.strictEqual(call({action:"read", key:BEN}).why, "coach_key_invalid");
    assert.strictEqual(call({action:"save", key:BEN, baseRev:0, data:HUB()}).error, "unauthorized");
    assert.strictEqual(call({action:"read", key:ALAN}).ok, true);
  }],
  ["authStatus: a coach is told which coach keys this copy holds, by name, never a key; a mentee or nobody is refused", () => {
    const {call} = boot({COACH_KEY:COACH, COACH_KEYS:KEYS, REP_LINK_SECRET:SECRET});
    const s = call({action:"authStatus", key:MAC});
    assert.deepStrictEqual([s.ok, s.api, s.you.name, s.you.key], [true, 4, "Alan", "Alan:mac"]);
    assert.deepStrictEqual(s.keys.map(k => k.label), ["Alan", "Alan:mac", "Ben"]);
    assert.deepStrictEqual(s.oldShared, ["COACH_KEY"]);
    assert.strictEqual(s.keysFp, fp(KEYS).slice(0, 16));
    for(const k of [ALAN, BEN, MAC, COACH]) assert.ok(!JSON.stringify(s).includes(k));
    assert.strictEqual(call(Object.assign({action:"authStatus"}, repAuth("t01"))).why, "coach_only");
    assert.strictEqual(call({action:"authStatus"}).why, "no_credential");
  }],
  ["an unknown action or a body that isn't JSON is an error, not a crash", () => {
    const {api, call} = boot();
    assert.strictEqual(call({action:"wipe", key:COACH}).error, "unknown action");
    const raw = JSON.parse(api.doPost({postData:{contents:"{nope"}}).getContent());
    assert.strictEqual(raw.ok, false);
  }],
];

let failed = 0;
for(const [name, fn] of cases){
  try{ fn(); }
  catch(e){ failed++; console.error("FAIL: " + name + "\n  " + (e && e.message)); }
}
if(failed){ console.error(`\n${failed} of ${cases.length} failing`); process.exit(1); }
console.log(`\nall ${cases.length} passing`);
