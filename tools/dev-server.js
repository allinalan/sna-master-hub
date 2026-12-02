#!/usr/bin/env node
// Preview the hub on this machine with fake backends, so the Money tab and the
// Call Attendance make-ups can be driven end to end without touching Google or
// the shared hub copy.
//
//   node tools/dev-server.js        → http://localhost:8830/#money   (coach key: dev-only-coach-key-0123456789)
//                                     http://localhost:8830/#attend
//
// The page it serves is index.html with three constants rewritten; nothing in
// index.html knows about this server:
//   SYNC.url  → ""        hub sync off — the shared calendar is never read or written
//   TEAM_API  → /__team   invented mentees, and an in-memory assignments sheet
//                         (catalog, per-mentee overrides, submissions)
//   MONEY_API → /__money  the real SNA-Money.gs, running on in-memory fakes
// It refuses to start if any of the three can't be found, rather than serve a
// page that talks to the real backends.
//
//   SLOW=1500 node tools/dev-server.js      every backend reply takes 1.5 s
//   MONEY_KEY=other-dev-key-9876543210 node tools/dev-server.js   the money script expects a different key
//                                           than the roster (any coach key is 22+ characters, 10+ different)
//   NO_KEY=1 node tools/dev-server.js        the money script has no MONEY_KEY set at all
//   NO_PAY=1 node tools/dev-server.js        the check-in script predates the Pay column: the roster
//                                           carries no Pay and setPayPlan is an unknown action
//   NO_PROGRAM=1 node tools/dev-server.js    the check-in script can't move programs: no programEdit
//                                           on the roster, and setProgram is an unknown action
//   FAIL_HISTORY=1 node tools/dev-server.js  every History write fails (the entry itself still saves)
//   SNA_GS=/path/SharpNinja-Setup.gs ...     where the check-in script lives, for the Scripts tab: its
//                                           SCRIPTS block runs on an in-memory library (default: a
//                                           sharpninja checkout next to this repo, then ~/automations).
//                                           No such block = Scripts answers "unknown action", like
//                                           the live script before the library was deployed
//   curl -X POST localhost:8830/__fail -d 2  the next 2 money calls get an HTML error page,
//                                           the way Apps Script's /exec sometimes answers
//   curl -X POST localhost:8830/__cell -d '{"book":"test","row":2,"col":5,"value":"lots"}'
//                                           a hand edit in the sheet (row 1 is the header); add
//                                           "tab":"Test Splits" to edit a tab other than the ledger
//   curl -X POST localhost:8830/__submit -d '{"repId":"t02","assignmentId":"A1","text":"posted it"}'
//                                           a mentee turns something in from their dashboard
//                                           (add "at":"2026-10-14T22:05:00Z" to date it in the past)
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const {makeGas, loadGs} = require("../tests/gas-fakes.js");

const ROOT = path.join(__dirname, "..");
const PORT = Number(process.env.PORT || 8830);
const SLOW = Number(process.env.SLOW || 0);
const KEY = "dev-only-coach-key-0123456789";        // the SNA auth block's floor: 22+ characters, 10+ different

const REWRITES = [
  [/(url:\s*)"https:\/\/script\.google\.com\/macros\/s\/[^"]+\/exec"/, '$1""', "SYNC.url"],
  [/(const TEAM_API = )"https:\/\/script\.google\.com\/macros\/s\/[^"]+\/exec"/, '$1"/__team"', "TEAM_API"],
  [/(const MONEY_API\s*= )"[^"]*"/, '$1"/__money"', "MONEY_API"],
];
function page(){
  let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  for(const [re, to, name] of REWRITES){
    if(!re.test(html)) throw new Error(`couldn't find ${name} in index.html — refusing to serve a page that would talk to a real backend`);
    html = html.replace(re, to);
  }
  if(/script\.google\.com\/macros\/s\//.test(html)) throw new Error("a script.google.com web app URL is still in the page after the rewrites — refusing to serve it");
  return html;
}
page();                                              // fail at start, not on the first request

const gas = makeGas({props:process.env.NO_KEY ? {} : {MONEY_KEY:process.env.MONEY_KEY || KEY},
                    failSheet:process.env.FAIL_HISTORY ? {History:"Service Spreadsheets timed out"} : {}});
const money = loadGs(path.join(ROOT, "SNA-Money.gs"), gas.globals);
const ROSTER = [
  ["t01", "Jordan Sample", "The Path", "Alan"], ["t02", "Casey Example", "The Dojo"], ["t03", "Riley Placeholder", "Masters", "Ben"],
  ["t04", "Morgan Testcase", "The Path", "Ben"], ["t05", "Quinn Former", "The Path", "", false],
  ["t06", "Sam Standin", "The Dojo"], ["t07", "Drew Dummy", "The Dojo"], ["t08", "Kai Mockup", "Masters", "Alan"],
].map(([RepID, Name, Program, Coach = "", Active = true]) => ({RepID, Name, Program, Tier:Program.replace("The ", ""), Active, OnRoster:true,
  CutcoRepNo:"", Phone:"", Email:"", Division:"", Manager:"", ManagerPhone:"", ManagerEmail:"", CareerSales:"", Joined:"", Coach, Goal:"", JoinWeek:"",
  /* per-mentee switches, as coachRoster hands them over; two start off so the card has something to say */
  Switches:{checkins:RepID !== "t06", assignments:true, emails:RepID !== "t04"}}));
/* What each invented mentee pays, the way the check-in script's PayPlan cell reads
   (its PAYPLAN block): the words in the cell, and {kind, amount, text} from them.
   t07's cell was typed by hand and doesn't read as a plan. */
const NO_PAY = !!process.env.NO_PAY;
const NO_PROGRAM = !!process.env.NO_PROGRAM;
const payMoney = n => { const c = Math.round(n * 100), f = c % 100; return String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (f ? "." + String(f).padStart(2, "0") : ""); };
const payText = (kind, amount) => kind === "pct" ? (amount === null ? "" : String(amount)) + "% of sales" : "$" + payMoney(amount) + (kind === "full" ? " in full" : "/mo");
const pay = (kind, amount) => ({kind, amount, text:payText(kind, amount)});
const PAY = {t01:pay("monthly", 275), t02:pay("full", 120), t03:pay("pct", 6), t04:pay("pct", null), t07:{kind:"other", amount:null, text:"ask Ben"}};
if(!NO_PAY) for(const r of ROSTER) r.Pay = PAY[r.RepID] || null;
/* the one-click plans per program. The real ones are the programs' prices and live in the private
   script, never in this repo: these are made up. */
const PAY_PRESETS = {
  Dojo:[{kind:"full", amount:120}, {kind:"monthly", amount:34.5}],
  Path:[{kind:"monthly", amount:300}, {kind:"monthly", amount:275}, {kind:"pct", amount:6}],
  Masters:[{kind:"monthly", amount:400}, {kind:"pct", amount:6}],
};
/* the assignments sheet, the way the check-in script's assignmentBoard hands
   it over: catalog rows, per-mentee overrides (a date, or "NA"), submissions */
const BOARD = {assignments:[], overrides:[], submissions:[]};
let nextAssign = 0, nextSub = 0;
let failNext = 0;
/* the Scripts library: the check-in script's own pure half, on an in-memory library.
   Uploaded files stay in memory and are served back at /__scriptfile/<id>. */
const SCRIPTS_GS = [process.env.SNA_GS, path.join(ROOT, "..", "sharpninja", "appsscript", "SharpNinja-Setup.gs"),
  path.join(require("os").homedir(), "automations", "sharpninja", "appsscript", "SharpNinja-Setup.gs")]
  .filter(Boolean).find(f => { try{ return fs.readFileSync(f, "utf8").includes("/*SCRIPTS_BEGIN*/"); }catch(e){ return false; } });
const SC = SCRIPTS_GS ? new Function(fs.readFileSync(SCRIPTS_GS, "utf8").match(/\/\*SCRIPTS_BEGIN\*\/([\s\S]*?)\/\*SCRIPTS_END\*\//)[1] +
  ";return {scriptSeedRows_, scriptsApply_, scriptsOut_, SCRIPT_FILE_MAX};")() : null;
const SC_LIB = SC ? {folders:SC.scriptSeedRows_(new Date().toISOString()), scripts:[]} : null;
const SC_FILES = {};
function scripts(b){
  if(!SC) return {ok:false, error:"unknown action"};
  if((b.op || "list") === "list") return {ok:true, library:SC.scriptsOut_(SC_LIB)};
  const file = b.file && b.file.b64 ? b.file : null;
  if(file && String(file.b64).length > SC.SCRIPT_FILE_MAX * 4 / 3 + 4) return {ok:false, error:"file too big (10 MB at most)"};
  const res = SC.scriptsApply_(SC_LIB, {op:b.op, name:b.name, parentId:b.parentId, id:b.id, dir:b.dir, script:b.script},
    {now:new Date().toISOString(), by:b.by, file:file ? {name:file.name, type:file.type} : null});
  if(res.error) return {ok:false, error:res.error, library:SC.scriptsOut_(SC_LIB)};
  if(file){
    const id = "dev" + (Object.keys(SC_FILES).length + 1);
    SC_FILES[id] = {type:file.type || "application/octet-stream", buf:Buffer.from(file.b64, "base64")};
    res.script.FileID = id; res.script.URL = "/__scriptfile/" + id;
  }
  return {ok:true, id:res.id, warning:"", library:SC.scriptsOut_(SC_LIB)};
}

function team(body){
  if(body.key !== KEY) return {ok:false, error:"bad key"};
  if(body.action === "coachRoster") return Object.assign({ok:true, reps:ROSTER, coaches:[{Name:"Alan", Phone:""}, {Name:"Ben", Phone:""}]},
    NO_PAY ? {} : {payPresets:PAY_PRESETS}, NO_PROGRAM ? {} : {programEdit:true});
  /* a move writes both cells, the way the check-in script's setProgram_ does:
     Contacts ▸ Program ("The Path") and Roster ▸ Tier ("Path") */
  if(body.action === "setProgram" && !NO_PROGRAM){
    const r = ROSTER.find(x => x.RepID === String(body.repId || "").trim());
    if(/^coach/i.test(String(body.repId || ""))) return {ok:false, error:"not a mentee"};
    if(!r) return {ok:false, error:"unknown rep"};
    const k = String(body.program || "").trim().replace(/^the\s+/i, "").toLowerCase();
    const tier = {dojo:"Dojo", path:"Path", masters:"Masters"}[k];
    if(!tier || !Object.prototype.hasOwnProperty.call({dojo:1, path:1, masters:1}, k)) return {ok:false, error:"unknown program"};
    r.Tier = tier; r.Program = "The " + tier;
    console.log(`[program] ${r.RepID} → ${r.Program}`);
    return {ok:true, repId:r.RepID, program:r.Program, tier:r.Tier, onRoster:true};
  }
  if(body.action === "setProgram") return {ok:false, error:"unknown action"};
  if(body.action === "setRepSwitch"){
    const r = ROSTER.find(x => x.RepID === body.repId);
    if(!r) return {ok:false, error:"unknown rep"};
    if(!(body.kind in r.Switches)) return {ok:false, error:"unknown switch"};
    if(typeof body.on !== "boolean") return {ok:false, error:"on must be true or false"};
    r.Switches[body.kind] = body.on;
    console.log(`[switches] ${r.RepID} ${body.kind} ${body.on ? "ON" : "OFF"}`);
    return {ok:true, repId:r.RepID, switches:Object.assign({}, r.Switches)};
  }
  if(body.action === "setPayPlan" && !NO_PAY){
    const r = ROSTER.find(x => x.RepID === body.repId), kind = String(body.kind || "").toLowerCase();
    if(!r) return {ok:false, error:"unknown rep"};
    if(kind === "none"){ r.Pay = null; console.log(`[pay] ${r.RepID} cleared`); return {ok:true, repId:r.RepID, pay:null}; }
    if(!["monthly", "full", "pct"].includes(kind)) return {ok:false, error:"unknown plan"};
    let a = body.amount;
    if(kind === "pct" && (a === undefined || a === null)) a = null;
    else{
      if(typeof a !== "number" || !isFinite(a) || a <= 0) return {ok:false, error:"amount must be a number above zero"};
      a = Math.round(a * 100) / 100;
      if(kind === "pct" && a > 100) return {ok:false, error:"a percent cannot be over 100"};
      if(kind !== "pct" && a > 100000) return {ok:false, error:"amount is too large"};
    }
    r.Pay = pay(kind, a);
    console.log(`[pay] ${r.RepID} ${r.Pay.text}`);
    return {ok:true, repId:r.RepID, pay:Object.assign({}, r.Pay)};
  }
  if(body.action === "setPayPlan") return {ok:false, error:"unknown action"};
  if(body.action === "getSettings") return {ok:true, switches:{texts:false, digest:false, emails:false, replinks:false, assignments:false}};
  if(body.action === "assignmentBoard") return {ok:true, assignments:BOARD.assignments, overrides:BOARD.overrides, submissions:BOARD.submissions,
    reps:ROSTER.map(r => ({RepID:r.RepID, Name:r.Name, Tier:r.Tier, Active:r.Active, HasEmail:false, EmailsOff:!r.Switches.emails}))};
  if(body.action === "saveAssignment"){
    const a = body.a || {};
    let row = a.id && BOARD.assignments.find(x => x.AssignmentID === a.id);
    if(a.id && !row) return {ok:false, error:"no assignment " + a.id};
    if(!row){ row = {AssignmentID:"A" + (++nextAssign)}; BOARD.assignments.push(row); }
    Object.assign(row, {Programs:(a.programs || []).join(", "), Campaign:a.campaign || "", Title:a.title || "", Instructions:a.instructions || "",
      MaterialsURL:a.materialsUrl || "", DueDate:a.dueDate || "", Active:a.active === false ? "N" : "Y"});
    console.log(`[assignments] ${a.id ? "saved" : "created"} ${row.AssignmentID} · ${row.Title} · ${row.Programs} · active ${row.Active}`);
    return {ok:true, id:row.AssignmentID};
  }
  if(body.action === "setOverride"){
    const i = BOARD.overrides.findIndex(o => o.AssignmentID === body.assignmentId && o.RepID === body.repId);
    if(i >= 0) BOARD.overrides.splice(i, 1);
    if(body.dueDate) BOARD.overrides.push({AssignmentID:body.assignmentId, RepID:body.repId, DueDate:body.dueDate});
    return {ok:true};
  }
  if(body.action === "reviewSubmission"){
    const sub = BOARD.submissions.find(x => x.SubmissionID === body.submissionId);
    if(!sub) return {ok:false, error:"no submission " + body.submissionId};
    Object.assign(sub, {Status:body.status, Feedback:body.feedback || "", ReviewedBy:body.by || "", ReviewedAt:new Date().toISOString()});
    return {ok:true, emailed:false, hasEmail:false};
  }
  if(body.action === "scripts") return scripts(body);
  if(body.action === "remindAssignment") return {ok:true, emailed:false, hasEmail:false};
  return {ok:false, error:"the dev server doesn't fake " + body.action};
}

http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const send = (code, type, body) => { res.writeHead(code, {"Content-Type":type, "Cache-Control":"no-store"}); res.end(body); };
  if(req.method === "POST" && ["/__money", "/__team", "/__fail", "/__cell", "/__submit"].includes(url.pathname)){
    let data = "";
    req.on("data", chunk => { data += chunk; });
    req.on("end", () => {
      if(url.pathname === "/__fail"){ failNext = Number(data) || 1; return send(200, "text/plain", `next ${failNext} money call(s) fail\n`); }
      if(url.pathname === "/__submit"){
        try{
          const b = JSON.parse(data), prior = BOARD.submissions.filter(x => x.AssignmentID === b.assignmentId && x.RepID === b.repId).length;
          BOARD.submissions.push({SubmissionID:"S" + (++nextSub), AssignmentID:b.assignmentId, RepID:b.repId, Version:String(prior + 1), Text:b.text || "",
            LinkURL:"", FileURL:"", FileName:"", SubmittedAt:b.at || new Date().toISOString(), Status:"submitted", Feedback:"", ReviewedBy:"", ReviewedAt:""});
          return send(200, "text/plain", `${b.repId} turned in ${b.assignmentId}\n`);
        }catch(e){ return send(400, "text/plain", String(e.message) + "\n"); }
      }
      if(url.pathname === "/__cell"){
        try{
          const c = JSON.parse(data), ss = [...gas.state.spreadsheets.values()][0];
          const sh = ss && ss.getSheetByName(c.tab || (c.book === "live" ? "Ledger" : "Test"));
          if(!sh) throw new Error("that tab doesn't exist yet — save something to it first");
          sh.put(Number(c.row), Number(c.col), c.value);
          return send(200, "text/plain", `row ${c.row} col ${c.col} is now ${JSON.stringify(sh.get(Number(c.row), Number(c.col)))}\n`);
        }catch(e){ return send(400, "text/plain", String(e.message) + "\n"); }
      }
      if(url.pathname === "/__money" && failNext > 0){
        failNext--;
        return setTimeout(() => send(200, "text/html", "<html><body>Sorry, unable to open the file at this time.</body></html>"), SLOW);
      }
      let out;
      try{
        out = url.pathname === "/__team" ? team(JSON.parse(data || "{}"))
                                         : JSON.parse(money.doPost({postData:{contents:data}}).getContent());
      }catch(e){ out = {ok:false, error:String((e && e.message) || e)}; }
      for(const line of gas.state.logs.splice(0)) console.log("[SNA-Money.gs] " + line);     // what Apps Script's Executions log would show
      setTimeout(() => send(200, "application/json", JSON.stringify(out)), SLOW);
    });
    return;
  }
  if(req.method === "GET" && url.pathname.startsWith("/__scriptfile/")){
    const f = SC_FILES[url.pathname.split("/").pop()];
    return f ? (res.writeHead(200, {"Content-Type":f.type, "Cache-Control":"no-store"}), res.end(f.buf)) : send(404, "text/plain", "no such file");
  }
  if(req.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")){
    try{ return send(200, "text/html; charset=utf-8", page()); }
    catch(e){ return send(500, "text/plain", e.message); }
  }
  send(404, "text/plain", "not found");
}).listen(PORT, () => console.log(`hub with fake backends: http://localhost:${PORT}/#money · coach key "${KEY}" · data lives in memory until this stops` +
  (SCRIPTS_GS ? `\nScripts tab runs the SCRIPTS block of ${SCRIPTS_GS}` : "\nScripts tab: no check-in script with a SCRIPTS block found, so it answers unknown action")));
