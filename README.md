# Sharp Ninja Academy — Master Hub

One page that holds everything Alan and Ben need to run the Academy program.
Built to be printed: plan the calls, then export a clean image.

**Live:** https://allinalan.github.io/sna-master-hub/

---

## What's in it

The bold tabs across the top: **Campaign Calendar** · **Performance** · **Mentees** ·
**Assignments** · **Scripts** · **Orders of Business** · **Money**. A tab with more than one page grows a row
of sub-tabs under it.

| Tab | What it's for |
|---|---|
| **Campaign Calendar** | Every call night, one year at a time — topic, track, who's hosting, second call, notes. Filter by campaign or by host. |
| **Orders of Business** | Everything you two still owe each other, one flat list. Add a task from the box at the top of the list, tick it off, put a name on it (Alan, Ben, or both), give it a note, a due date, a section, a topic, an urgency and an importance. Overdue goes red, due-within-a-fortnight goes amber. Filter by any of those, and sort by **Priority** (urgency and importance added together, so 1+1 is first), urgency, importance, due date or section. Sections aren't headers any more — each row wears its section as a chip; click it to move the item, or type a new section name right there. |
| **Performance** | The [mentee dashboard](https://allinalan.github.io/sna-dashboard/), embedded live (`?embed=1` drops its chrome). One codebase serves this tab and every rep's private `?rep=` link — so they can never drift out of sync. A bare visit to the old standalone URL redirects here. Every mentee now has **two boards** in there — **Performance** and **Skillset** — on their own tabs. |
| ↳ Skillset | The skills off Alan's skillset sheet, rated **1–10**. Reps rate themselves on their own tab; you read those ratings from **Rep ▸ pick a mentee ▸ Skillset**, and can put your own number beside theirs — **they never see your column**. Anywhere the two are **3 or more apart** is flagged as a blind spot. Reps star five focus skills, ranked, and the top three are the ones that count. Ratings are **versioned, never reset**: a board stays editable for a week, then the next rating opens a new dated one carrying everything forward, so you get the growth and not just the number. The team board at the foot of Performance says who has actually done it, who is moving, and **where the academy is thinnest** — which is where the next campaign's call topics should come from. Coaches can add, rename and retire skills from the board itself. |
| **Mentees ▸ Roster** | Everyone on the Academy, live from the private contacts sheet (behind the coach key). Each row links out to that mentee's **dashboard** and straight to their **skillset**. **Program** and **Coach** filters are multi-select — light up Path *and* Masters, or Alan *and* Ben, to see them side by side; **Group** splits the board into labelled blocks per coach or per program. Assign a coach on any Path or Masters row. Move someone to another program with the **Program** picker on their row (it asks first, and says what follows): the sheet keeps a program in two places and a move changes both. The **Pay** column shows what each mentee pays (a flat amount a month, an amount paid in full, or a percent of sales): click the chip to set or change it. The Dojo doesn't get check-in calls, so Dojo rows show no coach picker, never count as Unassigned, and sit in their own block when grouping by coach; the day someone's program changes to Path they flip to Unassigned on their own. A coach name left on a Dojo row from before shows faintly with a `clear` link. |
| ↳ Weekly Check-ins | One coloured square per Path/Masters mentee per Vector week (Tuesday to Monday) of the campaign, each column headed "Wk 1 · 9/1–9/7" (The Dojo doesn't get check-in calls, so it isn't on this board). Click a square: **green** check-in call · **purple** 1-1 call · **blue** voice note / texts · **red** missed · **black** not needed (vacation etc.). Same filters and grouping as the roster; the board starts clean each campaign and older campaigns stay in the picker. Marks are shared between Alan and Ben. A **purple** square also counts as that mentee's formal 1-on-1 for the month on the Performance tab's Calls board (booked while the week is running, completed once it ends) — so Ben's calls, which book on his calendar and never reach the Calls sheet, still show up there. |
| ↳ Call Attendance | A roll for every group call: one row per mentee, one column per call this campaign. Click a call to take its roll — tick who's **on**, mark anyone **excused** — and press **Roll's in**. Anyone the call was for who wasn't on it (excused included) gets a **make-up** on their dashboard: watch the recording, post takeaways in the GroupMe, then say what they posted, due the **Friday after the call at midnight**. Replays never count as attendance. You read and approve make-ups right on this board. Details in [Call attendance](#call-attendance). |
| **Assignments** | The homework loop, behind the coach key. **Catalog** (in the **⋯** menu beside Refresh since 2026-12-12: assignments are usually made by telling Claude, the sna-assignments skill): what each program owes this campaign (tick which programs an assignment applies to — a Dojo assignment pre-ticks Path and Masters). **Board**: one row per mentee, one column per assignment — yellow not turned in yet, red overdue (only a Dojo square goes red: Path and Masters aren't required to turn assignments in, so theirs stay yellow; their own dashboards still say overdue), black not applicable, green submitted (● waiting on you · ✎ waiting on them · ✓ approved), with the day it came in under the square (the latest version's; hover for the time). **Submissions**: everything turned in as one list, dated, **newest first** or **oldest first** (to work the queue in the order it came in), filtered by status (waiting on you, waiting on them, approved) and by the same program and Show former as the board; a resubmit moves back up with its new date, and a row opens the same drawer as its square. Click a cell to read the work, post feedback, approve, set a per-mentee due date, or email a reminder. Only the Dojo is required to turn assignments in, so **Waiting on you** and **Overdue** count the Dojo only; Path and Masters cells still show on the board and still count toward Submitted this week and Approved. The tab itself carries no count. Mentees submit from their dashboard; they get an email when you reply. Each submission emails **the coach who ran the call it came from**, not both of you: the Catalog's **Submissions email** column says who and why. Left on **Auto**, a make-up goes to its own call's host and anything else to the host of the latest Dojo call on the calendar on or before the day it was made; pick Alan, Ben or Alan & Ben on the form to set it yourself (do that for an assignment posted *before* its call). No host on the calendar means both of you. Mark someone **former** on the roster and they drop off the board and out of its counts straight away; their work stays in the sheet, and **reactivate** brings them back. **Show former** lists them at the foot of the board, faded and never counted, so you can still look up what they turned in — their cells open read only, so nobody emails someone who has left. |
| **Scripts** | The sales-script library every mentee reads on their dashboard's **Scripts** tab — behind the coach key. Folders go two levels deep, a category and its sub-folders, and start as **Booth**, **Demo** and **Service Call Scripts** (each with Cookware, Flatware and Business Gifts; Booth and Demo also with New Customer and Past Customer), **Phoning Scripts** and **Other Scripts**. **+ Script** uploads a file (PDF, Word, slides or a photo, 10 MB at most) or takes a pasted Google Doc or Drive link, with a title, an optional note, the programs that see it (all three unless you untick one) and a **Hide from mentees for now** box. **Edit** on a script changes any of that, moves it to another folder, swaps its file, or removes it; ↑ ↓ reorder it. A folder's **⋯** (or **Folder settings**) renames it, moves it into another category or makes it a category of its own, reorders it, or deletes it once it's empty. Details in [Scripts](#scripts). |
| **Money** | What came in, what went out, and who owes whom — behind the coach key. **+ Income** from a mentee as **% of commission sales** (type the sales and the rate; the hub does the multiplying) or **flat**, received by Ben unless you pick Alan; **+ Expense** with who paid, a category and a receipt photo or PDF; **Settle up**. Every entry starts from its campaign's split — **Ben 62.5 · Alan 37.5** (year 1–2 of the contract) until a later year's split goes in under **Splits** — and any one entry can still be changed on its own. Pick a campaign for its income, expenses, profit, each share and a card saying who owes whom; when the campaign ends, **Record settle-up** and the card reads **Settled ✓**. **Buyout** prices the contract's buyout from the last twelve months, with its terms kept on the private sheet. Details in [Money](#money). |
| ↳ Topic Bank | All 71 topics we can teach, by category. Each is auto-checked against the archive and the calendar, so you can see what's been run, what's still scheduled, and what's never been touched. A call that has already happened counts as run, automatically. |
| ↳ Call Archive | Every group call back to Dec 2024 — so we don't repeat a topic by accident. |
| ↳ Guest Speakers | The bench, what they'd teach, when we last asked. |

Source: the Google Sheet **Group Calls 2026**.

---

## Printing an image

On any tab, **Export** opens a small menu:

- **Save as PNG** — downloads a PNG of just that board (no toolbars, no browser chrome). Fonts are embedded, so it looks exactly like the screen. Filter to one campaign first if you want something short enough to read in a text.
- **Print or save as PDF** — opens the print dialog. Choose "Save as PDF" for a multi-page version.

Both always give you the light board, even with the Mac in dark mode. From the keyboard,
tab to **Export** and press Enter (or the down arrow), then the arrows and Enter.

---

## Editing

Hit **Edit** in the header, then click any field and type. It saves as you type — you
don't have to press anything. Enter or clicking away finishes the field. Escape backs out:
the field goes back to what it said when you clicked in, even if some of your typing had
already saved.

Edit mode also turns on the structural controls, so the hub never needs a code change. On the
calendar, a week's controls (its **+ Add…** menu, its `×`, the bank picker) show when the pointer
is over that week, so fifty-two weeks of buttons don't all shout at once; on a phone they're always
there.

| To do this | Where |
|---|---|
| Plan a week | Click the "+ open — click to plan" line |
| Move a call to a different night | Click that call's date and pick the night — see below |
| Change a call's time | Click its time and pick one — all times are Central |
| Change who's on a call | Click the name chip and pick — Alan, Ben, both, or any wording already in use |
| Move every call's time at once | Click the standing time in the line under the page title |
| Remove a week entirely | `×` next to the weekday |
| Add a call, hot seat or guest speaker to a week, a note under one of its calls, or a track, week note or long detail | **+ Add…** under the week's date |
| Take a week off the schedule, or put it back | **+ Add…** ▸ Mark as an off week / Back on the schedule |
| Wipe a week back to open | **+ Add…** ▸ Clear this week |
| Add a whole year | `+ 2028` next to the year picker |
| Add or delete a topic | `+ topic` at the bottom of a category, `×` on any topic |
| Add, rename, or delete a category | `+ category` in the toolbar; click a category's name to rename; `×` in its header |
| Add or delete a backlog list | `+ list` next to Backlog |
| Add or delete an archived call / guest speaker | `+ call` / `+ speaker` in the toolbar, `×` at the end of the row |
| Delete an order of business | `×` on the row. (Adding and renaming one don't need Edit — see below.) A new section is typed into the section chip's picker; a section empties itself out of existence when its last item leaves |

Emptying an optional field (track, note, 2nd call, detail) removes it rather than
leaving a blank chip behind.

### Orders of Business works without Edit mode

Adding a task, rewording its title, ticking a box, assigning an owner, setting a due date,
writing a note, and giving an item a section, a topic, an urgency and an importance are the
whole point of that tab, so they all work with Edit **off**. Edit mode there is only for
deleting (a ticked-off item's `×` shows without it). Click a title to fix a typo — Enter or
clicking away saves it. Click a due date to pick one off the calendar,
same as anywhere else in the hub. Every row has a note line — it reads as a faint `+ note`
until you click into it.

To add a task, type it in the **Add a task** box at the top of the list and press Enter
(or hit **Add**). The cursor stays in the box, so you can put in several in a row; Escape
empties it. A new task lands in the section you're filtered to, else the first one — the
box shows which — and the section chip on its row moves it anywhere else. If a filter
would hide the new task, the filters clear so you can see it.

### Urgency and importance are 1 to 5, and 1 is the top

Think of both scales as a countdown, not a score: **1 means do it now / it really
matters, 5 means whenever / barely matters.** The names are just labels for the numbers,
so sorting always puts the sharpest items first.

| | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| **Urgency** | Now | This week | Soon | Can wait | Whenever |
| **Importance** | Critical | High | Medium | Low | Minor |

Each item shows three small chips under its title: **topic**, **urgency**, **importance**.
Click one to set it. Unset chips, and an empty note's "+ note", stay out of sight until you
hover the row or tab into it (on a phone or an iPad they always show), and they never
print or export. A topic is a free tag (`Recruiting`, `Curriculum`, whatever you like):
the picker lists every topic already on the board so the spelling stays consistent, and
has a box for a new one. Topics aren't sections — a section is where an item lives, a
topic is what it's about, and an item in any section can carry any topic.

Ticking something off does **not** hide it. It gets crossed out, sinks to the bottom of
its section, and flashes for a moment so you can see where it went. Click the box again
to put it back. Once an item is ticked, a `×` appears on its row so you can bin it for
good without turning on Edit — that one asks for confirmation.

Filters across the top, in two rows:

- **Everything** (the default) · **Hide done** · **Done only**
- **Who** — Anyone / Alan / Ben / Unassigned
- **Due** — Any / Overdue / 7 days / 14 days / Dated / Undated. The 7- and 14-day windows
  include anything overdue: something due last Friday still needs doing this week.
- **Urgency** and **Importance** — Any / 1 / 2 / 3 / 4 / 5 / Unrated. These are
  multi-select, like the Mentees filters: light up 1 *and* 2 to see both.
- **Section** and **Topic** — pick one from the dropdown, or **No topic** for the untagged.
- **Sort** — Due date (the default), Urgency or Importance.

A **Clear filters** button appears whenever anything is narrowed. Sections sort open
items first, then by the chosen sort (urgency or importance, with the other as the
tie-break), then soonest date first, undated last, done at the bottom. Adding an item
while a filter would hide it clears the filters first, so a new task never lands out of
sight.

### Dates and times are picked, never typed

**Every date in the hub is a button.** Click it and a small calendar opens — pick the day
and you're done. Nothing anywhere asks you to type a date: not call nights, not due dates
on Orders of Business, not "last asked" on the guest bench, not the due dates in
Assignments.

**Times work the same way, and they are all Central.** Click any call's time and pick one
off the list — quarter-hour steps around the clock, opened scrolled to whatever it's on
now, the picker's header naming the zone once. Times are stored as plain 24-hour values
behind the scenes, so Alan's board and Ben's can never disagree about what "7PM" meant,
but **the board never shows you 24-hour time** — it reads `3:30PM CDT`, always with AM/PM,
even on a phone whose clock is set to 24 hours. The `CST` / `CDT` half of that label is
worked out from the call's own night, so a summer call says `CDT` and a January one says
`CST` without anyone maintaining it.

There are two levels:

- **The standing time**, in the line under the page title. Change it and every call moves
  with it — that's the one to touch when the whole programme shifts an hour.
- **One call's time.** Click the time on that call. The footer says what clearing it does:
  the first call on a week goes back to the standing time; an added call simply shows no
  time at all, which is what it does today when you never set one.

The calendar's columns run **Tue → Mon**, so **every row of it is one Vector week** — the
same week the check-in board counts in. Moving a call inside its own week is one step
sideways, and the week the call already sits in is shaded so you can see where it ends.

`‹` and `›` change month. Today has a ring around it. Where it makes sense the footer
offers a shortcut — **Today**, **Clear**, or, on an added call, **On the week's night**,
which drops the call back onto whatever night its week runs.

### Who's on the call

**Presenters are picked too.** Click the name chip on any call — **Alan**, **Ben** and
**Alan & Ben** sit at the top, and everything already in use on the board is listed
underneath: `Ben (no Alan)`, `Alan (Ben tiny part)`, `Alan–Ben (hunting)` and the rest,
spelled exactly the way they already are. The shades matter, so the picker keeps them
rather than flattening every call to one of three names. Clearing puts a call back to
**TBD**, and the Host TBD count at the top of the board follows.

The same chip does the job on the **Call Archive**, and on **Orders of Business** — where
it says who owns an item, offers Alan, Ben, or **Alan & Ben** for something you're both on,
and works without turning Edit on, same as the due date beside it. The **Who** filter's
Alan and Ben buttons include shared items; **Both** shows only the shared ones.

### Moving a call

**Every call has its own night.** In Edit mode each call on a week shows its date —
`Mon Sep 14`, `Tue Sep 8` — click it to pick a new one. A week isn't locked to Tuesday,
and neither is anything on it: a week can hold a Tuesday call, a Thursday hot seat and a
Monday call.

**Which date you click matters:**

- **The first (main) call's date** — or the big date on the left of the row — moves the
  **whole week**. Everything on it that hasn't been given its own night comes along, the
  weekday label and week numbers update themselves, and the board re-sorts. Page the
  picker into another year and the week moves to that year's board, taking you with it.
- **Any additional call's date** moves **just that call**. **On the week's night** in the
  picker's footer puts it back.

With Edit off, a date only shows on a call that has moved off the week's night — so the
printed board stays clean. The week lists its calls in the order they actually run —
Tuesday, then the Thursday hot seat, then the Monday that closes it — and **Next call
night** counts them one by one, so a call that has moved shows up when it actually runs.

If you move a call onto a night that already has one, it lets you — two calls in a night
is a real thing — but it says so.

### Shared editing is ON

Alan and Ben edit the same copy. Your changes push about a second after you stop
typing; theirs arrive within 25 seconds, or instantly when you switch back to the tab.
Other tabs of your own browser follow each other the instant one of them saves, so a
tab left open on another board never falls behind the one you're typing in.
The header shows `shared · Ben 3m ago` instead of `seed data`.

The shared copy lives in the Google Sheet **SNA Master Hub Data**, written by the
Apps Script project **SharpNinja Hub** ([`SharpNinja-Hub-Sync.gs`](SharpNinja-Hub-Sync.gs)).
Edits are labelled with the name your coach key carries (2026-12-02: each coach has their own key, and the
shared copy says whose it is on every read). Only a browser still on the old shared key, with no name kept,
is asked once whether you're Alan or Ben.

**Sharing needs a coach key** (since 2026-11-30): the key you sign in with once on the
Mentees tab (your name + your own key; Apple Passwords or Chrome fills both from an entry saved
for allinalan.github.io). Without it the header reads `not shared — enter the coach key on Mentees`,
one toast says so, and everything you change stays on this computer; enter the key and
those changes go up (if the other coach saved meanwhile you get the usual prompt).

If you edit the `.gs`, you must **Deploy ▸ Manage deployments ▸ edit ▸ New version** —
otherwise the web app keeps serving the old code. If you ever create a *new* deployment
instead, the /exec URL changes and `SYNC.url` in `index.html` has to be updated to match.

**If you both edit at once**, whoever saves second gets a "Both of you edited this"
prompt with *Keep mine* / *Take theirs*. Nothing is ever really lost — the Google Sheet
keeps its own version history (File ▸ Version history).

**The prompt names you?** Then another copy of the hub signed with your name saved —
your phone, another browser, or a tab that was already behind — and this copy hadn't
caught up before you edited it. It says so ("You saved this from another tab or device"),
and *Take the other copy* is the default: keeping this copy would silently overwrite
everything the other one saved, whereas taking it costs you just the one thing you last
changed here. Redo that and carry on.

**A save whose reply never came back** (lid closed on "saving…", a WiFi blip) does not
raise the prompt. The Sheet had already taken it, so the retry recognises its own copy
and just moves on. Until this was added, that retry read "Ben saved changes while you
were editing" on Ben's own screen — the hub only knows names, not tabs, so it couldn't
tell Ben from Ben.

**Who may read and write the shared copy** (2026-11-30, SNA auth v2). The page and the
script are public, so neither holds a secret; the old shared word in the page source is no
longer read. The rules are the `SNA_AUTH` block in `SharpNinja-Hub-Sync.gs`, the same text
as in SNA Money (`SNA-Money.gs`, since 2026-12-02), the dashboard's Skills script and the SharpNinja
check-in script (`tests/sna-auth.test.js` pins its hash and checks SNA Money carries the same block). The script's **Script properties** hold the
secrets (names here, values only in Project Settings):

| Property | What it is |
|---|---|
| `COACH_KEYS` | (2026-12-02) each coach's own key, as fingerprints: `{"Alan":"<fp>","Alan:mac":"<fp>","Ben":"<fp>"}`, the **same text** in all four scripts (check-in, Skills, hub, SNA Money). A fingerprint is SHA-256 of `sna-coach-key|` + the key, not a key. The label's name is what writes record as `by`. `appsscript/coach_keys.py` (sharpninja) makes the keys and puts this text on the clipboard; runbook: sharpninja `docs/COACH-KEYS-RUNBOOK.md`. |
| `COACH_KEY` | the old shared coach key (22+ random characters; the Money script's `MONEY_KEY`): still accepted, with no name, until the switch deletes it. A shorter or plainer value is off. |
| `REP_LINK_SECRET` | 43+ random characters (256 bits), the **same value** as in the Skills and check-in scripts; it signs the mentees' personal links |
| `REP_LINK_SECRET_PREV`, `REP_LINK_SECRET_PREV_UNTIL` | only during a rotation: the old secret and the last day (yyyy-mm-dd) it still verifies |
| `REP_LINK_REGISTRY_ID` | the private "SNA Rep Links" sheet (the check-in script's `setupRepLinks()` makes it): each mentee's link version, and Revoked=Y |

- **GET** (anyone): the calendar's dates, times, topics, presenters, tracks, status and call
  ids, the topic tiers, the default call time, the copy's `rev`, and per call only its
  make-up assignment id and program (`attendance[cid] = {makeup, for}`: what the check-in
  script's assignment routing, `group_call_summary.py` and the `sna-assignments` skill read).
  No notes, no planning alternates, no RepIDs, no check-in squares or roll marks.
- **POST `read` with the coach key**: the whole copy. **`save`** (coach key only) replaces it,
  with the same `baseRev` conflict check and script lock as before.
- **POST `read` with a mentee's link** (`rep`, `k`): the public calendar plus that mentee's
  own check-in squares and roll marks, nobody else's.
- **POST `repLinks`** (coach key, `repIds`): a fresh personal link per mentee,
  `https://allinalan.github.io/sna-dashboard/?rep=<RepID>#k=<v>.<e>.<sig>`: `v` the
  mentee's link version, `e` the last day (120 days on), `sig` HMAC-SHA256 of
  `sna-link-v2|RepID|v|e`. The token is after `#`, so it never reaches a server or a
  Referer. The Mentees roster's **dashboard ↗** / **skillset ↗** buttons are that link, so the
  link you copy there is the one to send. A revoked mentee, or a roster loaded before the
  script answered, shows **no link** and why: the hub never builds an unsigned `?rep=` link.
- **new link** on the roster retires every earlier link of that one mentee (the check-in
  script's `repLink` reissue) and copies the new one. Revoking is the registry sheet's
  Revoked column (Y). The Skills and hub scripts follow either change within a minute.
- Wrong guesses never shut out a right caller (the lockout fix, 2026-11-30): a right coach key
  or link is accepted whatever wrong ones came before it. A wrong key or forged link is turned
  away by the cheap checks and reads no sheet; wrong guesses are only counted (CacheService,
  per kind, 15 minutes) and the 20th wrong key in a row writes one line to the execution log.
- Anything else answers `{"ok":false,"error":"unauthorized","why":<reason>}` and writes nothing.

Tests: `node tests/sna-auth.test.js` (the auth block), `node tests/hub-sync.test.js` (the
script) and `node tests/sync-auth.test.js` (the page: key only in the POST body, no key =
nothing sent, a refusal said once and never retried on its own, the roster's links).

### Testing where the cursor goes

```bash
node tools/edit-focus-check.js
```

It clicks and types through the real page in a browser, against its own copy of the dev
server, and checks where the cursor ends up: Enter, Tab and Escape leave the field (and no
later refresh puts you back in it), clicking from a changed field into another lands in
the second one with the cursor where you clicked (not its whole text selected, ready to be
typed over), typing after clicking a `+ note` goes into the note whatever you clicked
before it, and clicking into a note never moves its text. It also checks that a Topic Bank
topic you rename keeps its tier, even if you paused long enough for the typing to save
before you finished, and that Escape puts a field back the way it was, saved copy and
all. `--chrome` runs it in the
installed Google Chrome instead of Playwright's Chromium; `--headed` lets you watch.

It needs Playwright, which this repo doesn't install. It uses the copy in
`~/projects/road-to-hyrox` (the MacBook), then the one in `~/.local/share/playwright` (the mini: `npm install playwright` there), or whichever one `PLAYWRIGHT=/path/to/node_modules/playwright`
points at. It doesn't cover Safari: check that one by hand.

**On the mini, never run `npx playwright install` in a new folder without checking the cache
afterwards.** On 2026-11-17 the install for these checks deleted Chromium builds 1223 and 1234
from `~/Library/Caches/ms-playwright`, which csp-autopilot, rsd-shift-picking, rsd-events-intake,
rsd-event-analyzer and The Block's VectorConnect worker launch. Playwright prunes every build
no registered install claims, and those projects' installs had never registered. They were put
back within minutes by running `./node_modules/.bin/playwright install chromium` inside
rsd-shift-picking and csp-autopilot, which also registers them, so a later install leaves them
alone. If a browser job ever fails with "Executable doesn't exist", that's the fix.

### Testing how it looks and behaves

```bash
node tools/design-check.js
```

The same kind of run (its own dev server, a real browser, the same Playwright lookup,
`--chrome` and `--headed`), for the design rules in **How it looks** below: Export is a menu
whose Save as PNG downloads a PNG and whose Print calls the print dialog; the menus, and the
Weekly Check-ins popover, work from the keyboard; Edit's **+ Add…** shows only on the week under the pointer and *Add a note
under …* leaves the caret in the new note; **+ Income** is Money's one primary and **⋯**
holds Splits, Buyout and Refresh; clicking the dimmed page closes an untouched drawer but
shakes one you've typed in; popovers spring out of what you clicked; a switch's knob moves
across when it's on; the boards' group labels stay in view when a board is scrolled
sideways (and show in print and in the PNG); the Assignments board's names stay put when it
scrolls sideways; on Assignments, Weekly Check-ins and Call Attendance a square (or a roll-call
heading) the keyboard lands on is never under the names, and a click never slides the board;
marking a square on those three boards (by click, or from the keyboard), or a render landing
while one has the focus, leaves the board where it was scrolled and the keyboard's focus on that
square; on a phone the Assignments name column is narrow, with every name whole; the calendar's
seasons run on across printed pages; and the Orders of Business placeholders wait for their row.

It unlocks the coach boards with the dev server's key (`dev`), so it only runs against
`tools/dev-server.js` on this machine: point `BASE` anywhere else and it refuses before a
page opens. It never turns an automation switch on, even a fake one: on the real sheet that
starts real sends. A switch's look is checked on a copy with the class set by hand.
Anything it adds to a board (assignments, calls, a due-date change) lives in that page only.

Exit 0 means every check passed, 1 that one failed, 2 that it couldn't run (no Playwright,
no browser, the dev server didn't start, or something it needs isn't on the page).

## Scripts

### What a mentee sees

Their dashboard's **Scripts** tab (`?rep=…&tab=scripts` opens straight onto it): every script
that isn't hidden or removed and is ticked for their program, grouped by category and
sub-folder, with a search box, a pill per category, and **New** on anything added in the last
14 days. A tap opens the script in Drive's own viewer over the page (**Open ↗** for the full
Drive or Docs app); a plain web link just opens. A coach on Performance ▸ Rep sees what the
mentee they picked sees.

**A pasted Google Doc has to be shared "Anyone with the link can view"**, or a mentee gets
Google's "request access" page. Uploaded files are shared that way by the script itself; if
Drive ever refuses, the save still goes through and the hub says so in a red toast.

### Nothing disappears

**Remove from library** takes a script off every dashboard but keeps its row (`Removed` = Y)
and leaves its file in Drive. Replacing a script's file keeps the old file in Drive too. A
folder deletes only when nothing is in it, and its row is kept the same way. The **SNA Scripts**
Drive folder is the one place files pile up; tidy it by hand if it ever matters.

### Where it lives

| What | Where |
|---|---|
| The library | Tabs **ScriptFolders** and **Scripts** in the **SNA Dashboard Data** sheet (the one the dashboard already reads). The first time the hub asks for the library, the script creates both tabs and seeds the folders. |
| The files | Drive folder **SNA Scripts** (its ID is the check-in script's `SCRIPTS_FOLDER_ID` property), shared "anyone with the link can view" |
| The code | The check-in script, `appsscript/SharpNinja-Setup.gs` in the private **sharpninja** repo: the `scripts` action (coach key), with its rules in the `SCRIPTS_BEGIN`/`SCRIPTS_END` block, tested by `node appsscript/tests/scripts.test.js` there |

Hidden scripts are hidden on the dashboard, not secret: the sheet is link-readable, like the
rest of the dashboard's data.

### Testing it

`node tools/dev-server.js` serves the tab at `http://localhost:8830/#scripts` (coach key `dev-only-coach-key-0123456789`)
running the check-in script's own `SCRIPTS` block on an in-memory library; uploaded files are
served back from memory. It finds the script in a `sharpninja` checkout beside this repo, then
in `~/automations/sharpninja`; `SNA_GS=/path/to/SharpNinja-Setup.gs` points it anywhere else.
Without one, the tab says the check-in script needs the Scripts version deployed, which is what
the live hub would say too.

## Money

What came in, what went out, and who owes whom — between Alan and Ben, settled once a
campaign. It sits behind the coach key like Mentees and Assignments, and it does **not** use
the shared hub copy: that copy is readable by anyone who reads this page's source, so the
books live in their own private Google Sheet.

### Logging

- **+ Income** — who paid (a mentee off the roster, someone who paid before, or anyone) and
  how: **% of commission sales** (type their commission sales and the rate; the amount shows
  as you type, and the sheet works it out again itself) or **Flat**. A mentee's next entry
  starts from the plan and rate they were on last time. **Received by** starts on **Ben**,
  because that's where the money lands; pick **Alan** for the odd Venmo.
- **+ Expense** — what it was for, a category (pick one or type a new one), the amount,
  **Paid by**, and a receipt photo or PDF if you have one. Big phone photos are shrunk before
  they're sent.
- **Settle up** — who paid whom, and how much.

Every income and expense entry carries its own split. A new one starts from its campaign's split
(below) — the first button under **Split**, lit — and you can pick 50 · 50, all Ben, all Alan or a
custom share on that entry instead. The split is stored on the entry, so if the deal changes, old
campaigns keep the math they were settled on. Move a new entry to another campaign and its split
follows, unless you'd already picked one by hand.

### Changing the split

The split follows the contract year, and a contract year never changes partway through a
campaign — so the split is set **per campaign**. One split covers income and expenses alike.
**Splits**, in the toolbar's **⋯** menu, is where it lives: pick the campaign the new split starts with, type
Ben's share, and **Save**. Alan's share is whatever's left, shown as you type.

It works like a price change in a shop: the new price is on everything rung up from the day it
starts, and receipts already printed don't change. So:

- **A split runs from its campaign until the next change.** Put in the next contract year's split
  from the campaign it starts with, and every campaign from then on starts there; the ones before
  keep the split they had. A charge for Fall 2026 that you log next January still starts at Fall
  2026's split, because it's Fall's entry.
- **Entries already saved keep their split.** A change never rewrites an entry, a total or a
  campaign you've settled. If you change the campaign you're in, the drawer says how many entries
  already in it were saved with another split. Open one and its campaign's split is the first
  button under **Split** — one click and Save; the drawer says when an entry's split isn't its
  campaign's.
- **Before any change it's Ben 62.5 · Alan 37.5**, year 1–2 of the contract, which is the year the
  Money tab started in. (The tab first shipped assuming 60 · 40; anything logged then keeps 60 · 40
  until you open it and change it.) The table at the top of the drawer lists every change and
  marks the one in force **now**; **remove** takes a change out, and its campaigns go back to the
  split before it.
- The **Ben's share** and **Alan's share** stats say the split behind their figures, or "mixed
  splits" when the entries in view don't all use the same one.

Changes live on the sheet's **Splits** tab (one row each: From, BenPct, SetBy, SetAt) and on its
History tab — the sheet, not this repo, because the repo is public. If the other person changed
the same campaign's split while you had the drawer open, Save says what theirs is; Save again to
put yours in its place. A row edited by hand so it no longer reads is listed in red and left out,
so its campaigns start from the change before it until the row is fixed. It never stops the
ledger reading.

Each entry also carries its **campaign** (Spring Jan–Apr · Summer May–Aug · Fall Sep–Dec). A
new entry goes into the campaign you're looking at, so a back-end charge for Fall that lands in
January still counts toward Fall — look at Fall, then add it. Under **All campaigns** the
campaign follows the date until you pick one.

Nothing autosaves. **Save** sends the entry, and the drawer only closes once the sheet has
said yes. If it didn't go through, the drawer stays open and says why in red. If the reply
never came back, it says the entry *may* be in — pressing Save again can't add it twice, and
closing the drawer reloads the list so you can see whether it landed.

### The buyout

**Buyout**, in the toolbar's **⋯** menu, prices the contract's buyout option from the ledger: what the partner
with the smaller share would pay to buy the rest of the bigger share, at a campaign's turn.

- **The terms live on the sheet, not here.** Type the slice bought and the multiple from the
  contract, and optionally the campaign the option opens with, then **Save terms**. They go on the
  sheet's **Buyout** tab (SlicePct, Multiple, OpensWith, SetBy, SetAt) and its History tab; this
  page's code is public, so it never holds them.
- **The price** is the slice of the trailing twelve months' net income, times the multiple.
  Net income is income − expenses over the three campaigns ending at the turn — twelve months —
  counted by campaign, so a late charge counts where it belongs. Say the terms were 10% at 3× and
  the twelve months made $2,900: the slice is $290 and the price $870. The card shows each
  campaign's net income, the slice and the price, so the math can be checked line by line.
- **When.** The buyout happens within two weeks of a campaign ending or the next starting — the
  card shows that window. It prices the turn whose window you're in, or else the end of the
  campaign you're in, marked **so far** while that campaign is still running. Pick another turn to
  see what it would have been.
- **Who pays whom** comes from the split in force at the turn: whoever holds more than half sells.
  The card shows both shares before and after, and says what to set Splits to afterwards.
- While you type new terms the card prices with them and says they aren't saved. If the other
  person changed the terms while you had the drawer open, Save says what theirs are; Save again
  to put yours in their place. A campaign with nothing logged is called out (the ledger started in
  Fall 2026, so the twelve months are short until Summer 2027 ends).
- The buyout payment itself isn't a ledger entry: it's between you two, not the program's income
  or an expense.

### Settling a campaign

Pick the campaign. The stats show its income, expenses, profit and each of your shares, and
the card says who owes whom:

- each person's **share** = their % of the income − their % of the expenses
- what each person **holds** = income they received − expenses they paid ± settle-ups
- the difference is what one of you owes the other.

Say $10,000 came in to Ben at 62.5 · 37.5, Alan paid $500 of expenses and Ben paid $300: profit
is $9,200, so Ben's share is $5,750 and Alan's $3,450. Ben holds $9,700 and Alan is $500 out of
pocket, so **Ben owes Alan $3,950.00**.

While a campaign runs the card reads **So far:** and offers **Settle up now**. Once it has
ended it reads **Ben owes Alan $3,950.00 for Fall 2026** with **Record settle-up**, which opens
a settle-up already filled in (change the amount for a part payment). After that the card
reads **Settled ✓**. Adding or changing an entry after the settle-up reopens it with whatever is
left. A campaign that ended and never settled shows as a red line at the top of every other
campaign until it is.

### Nothing disappears

- **Void** takes an entry out of every total but keeps it — crossed out, behind **Show
  voided** — and **Restore** brings it back.
- If the other person changed an entry while you had it open, saving asks whose version wins.
- Every change is also written to the sheet's **History** tab (who, when, what the entry
  became), on top of Google's own version history.
- A row edited by hand in the sheet so that it no longer reads (a word in the Amount column,
  say) is listed in red with its row number, its campaign's figures show as **—**, and it won't
  show a settlement until
  the row is fixed. The first 24 columns of the Ledger tab have to keep their headers, in
  order; add your own columns after them.

### Where it lives

| What | Where |
|---|---|
| The web app | Apps Script project **SNA Money**, code in [`SNA-Money.gs`](SNA-Money.gs); its `/exec` URL is `MONEY_API` in `index.html` |
| The ledger | Google Sheet **SNA Money** in Alan's Drive — tabs **Ledger**, **Splits**, **Buyout**, **History**, **Test**, **Test Splits** and **Test Buyout**. Only the published hub (allinalan.github.io) reads and writes **Ledger**, **Splits** and **Buyout**; any other copy of the page — your machine, a file, a LAN address — uses the **Test** ones, and says so in a yellow badge. |
| Receipts | Drive folder **SNA Money Receipts** (test receipts in its **Test** folder) |
| The keys | Script property `COACH_KEYS` in the SNA Money project, the same text as in the hub, Skills and check-in scripts (the SNA auth block, 2026-12-02); the old shared `MONEY_KEY` until the switch. An entry is signed with the name its key carries, and a key that is neither Alan's nor Ben's opens nothing here. The script records the sheet and folder IDs as script properties itself (`MONEY_SHEET_ID`, `MONEY_FOLDER_ID`, `MONEY_TEST_FOLDER_ID`). |

Changing a coach key? `coach_keys.py new <Name>` (sharpninja) puts the same `COACH_KEYS` in all four
scripts, SNA Money included, and reads each back; otherwise the Money tab says the sheet doesn't accept the key.

After editing `SNA-Money.gs`, paste it into the project and **Deploy ▸ Manage deployments ▸
edit ▸ New version**. A new deployment would change the `/exec` URL. (Version 2 of the script
added splits, version 3 the buyout terms. Until the version a drawer needs is deployed, it says
the script needs updating: Splits starts every campaign at Ben 62.5 · Alan 37.5, and Buyout shows
the twelve months' net income but can't save terms.)

### Trying it out and testing it

```bash
node tests/money-backend.test.js
```

```bash
node tests/money-math.test.js
```

```bash
node tools/dev-server.js
```

The backend test runs `SNA-Money.gs` on fake Apps Script services; the math test runs the
settlement arithmetic out of `index.html`. The dev server serves this page at
`http://localhost:8830/#money` (coach key `dev-only-coach-key-0123456789`) with hub sync switched off and both backends
replaced by in-memory fakes — invented mentees and the real `SNA-Money.gs` — so nothing it does
reaches Google. It refuses to start if it can't switch all three off.

## Weekly check-ins

Weeks are Vector weeks, **Tuesday to Monday**, headed with their dates ("Wk 1 · 9/1–9/7").
A week belongs to the campaign its **Friday** (the week's middle day) falls in
(Spring Jan–Apr · Summer May–Aug · Fall Sep–Dec), so the week that straddles a campaign
boundary shows up on exactly one board: Fall 2026 opens with Wk 1 = 9/1–9/7 and runs 17
weeks to 12/22–12/28. If Vector ever counts a boundary week differently, `weekCampaign()`
in `index.html` is the one place that decides. A month band runs across the top of the board.
Vector months aren't calendar months: each month of a campaign is **four weeks** and the
campaign's last month takes what's left, so Fall is Sep · Wk 1–4, Oct · Wk 5–8, Nov · Wk 9–12,
Dec · Wk 13–17 (Wk 13 starts 11/24 but counts as December). A heavier rule marks where each
month starts and alternate months are faintly shaded. `MONTH_SPLIT` in `index.html` holds the
split per campaign length; an 18-week campaign currently gives its last month six weeks —
change that line if the Vector calendar says otherwise. The current week's column is
highlighted; a past week left blank gets a dashed outline so an unrecorded check-in is easy to spot.

The stat strip counts what's on screen after filters: this week's tally, how many squares
are still blank this week, red squares this campaign, and coverage (green + purple + blue,
over every past week that wasn't marked black). The number at the end of each row is the
same thing per mentee.

Marks live in the shared hub data (`checkins[campaign][RepID][week]`), synced like the
calendar, so both coaches see the same board. Because you two will often be marking the
same board on the same call, a check-in mark (or a roll mark on Call Attendance) never
triggers the "Both of you edited this" prompt: if a save collides, the hub takes the other person's copy, puts your marks back on
top, and saves again. Any other kind of edit still asks, as before.

## Call attendance

**Mentees ▸ Call Attendance.** Group calls are mandatory, so every call gets a roll, and a
missed call means watching the replay.

### Taking the roll

Click a call's heading on the board, or **Take the roll →** under the call on the Campaign
Calendar. A drawer lists everyone the call was for:

- **✓ On** — they were on the call. **– Excused** — the absence isn't held against them, but
  they **still owe the replay**. Tap a lit button again to clear it.
- **✓ Everyone on** ticks everybody not marked yet; then un-tick whoever wasn't there.
- **+ someone the call wasn't for** adds a drop-in (a Dojo member on a Masters call, say).
- **Guests** is a count of prospects and visitors. Only the number is kept — the shared hub
  copy is readable by anyone who reads the page source, so names never go in it.
- **No roll for this call** is for a call nobody took a roll on. It then doesn't count for or
  against anyone.

Every tap saves and syncs, like the check-in board. While you're marking, unticked names show
as *not marked yet*. Press **Roll's in** when you're done: from then on, anyone the call
was for who isn't on it has **missed** it.

**Each call is for its own program**, set by its topic's tier on the calendar: **T1** is
The Dojo, **T2** The Path, **T3** The Masters. So a Masters mentee never owes the replay of
a Path call. An untagged topic (a hot seat, say) is for everyone. Anyone from another
program who joins is a drop-in: they count as on the call, and never owe a replay. The
drawer's **The call was for** switch (Everyone · Dojo · Path · Masters) changes it for that
one call. The list is fixed when the roll starts, so a mentee who joins later is never
counted as missing an earlier call.

### Make-ups

**Roll's in** sends a make-up to everyone who owes one: an assignment called
*Replay · Phoning 101 · Sep 22*. It shows up on the mentee's dashboard with the recording
link, and asks them to:

1. watch the recording,
2. post their takeaways in the GroupMe, then
3. answer on the dashboard: *did you post your takeaways in the GroupMe? What was it?*

It's due the **Friday after the call at midnight**, so a Tuesday call's replay is due that
Friday. It uses everything the Assignments tab already has:

- their answer emails you both;
- the reminder texts (the day before it's due, and once when it's late);
- the same review drawer for feedback and **Approve**.

Paste the **recording link** in the drawer when you put the roll in, or later with
**Save link**. Until there's a link, the make-up tells them it'll show up as soon as it's
posted.

On the board, a missed call is a red ✕ and an excused one is black. A small corner badge
shows how the replay is going: **!** late, **●** takeaways in and waiting on you, **✓** made
up, **?** not sent yet. Click that square to read their answer and approve it. The row total
counts calls they were **on** out of the calls that were for them, with excused calls left
out. Replays never count toward it.

How a make-up reaches only the people who missed: it's one assignment per call, for the
programs of the people who owe it. Everyone else in those programs is marked **not
applicable** on it. That needs nothing new from the check-in system's script. Make-ups stay
off the Assignments board; you read them here.

If the roll changes after the make-ups went out, the drawer and the board offer **Update
make-ups**. One change happens without anyone pressing anything: when the hub sees someone
who can see a make-up they don't owe (a mentee who joined after the call, or someone the
roll now has on it), it marks it not applicable for them. The hub never hands a make-up out
without a coach pressing the button.

### Where it lives

Rolls are in the shared hub data as `attendance[cid]`: RepIDs and marks only, like the
check-ins. A colliding save merges roll marks the same way it merges check-in marks. Every
call on the calendar carries a hidden `cid`, so a roll stays with its call when the call
moves to another night. Make-ups live in the check-in system's assignments sheet, the same
as any other assignment.

**Check before relying on the reminder texts:** the hub can't see the check-in system's
script. Test it with one real call and confirm the reminder texts skip anyone marked **not
applicable** on a make-up. The dashboard and the hub already skip them.

### Testing it

```bash
node tests/attend-math.test.js
```

That covers who a call is for, the due Friday, who owes a replay, and how a roll turns into
a make-up only the people who missed can see. `node tools/dev-server.js` serves the board at
`http://localhost:8830/#attend` against an in-memory assignments sheet.
`curl -X POST localhost:8830/__submit -d '{"repId":"t04","assignmentId":"A1","text":"posted it"}'`
plays a mentee turning a make-up in.

## Per-mentee automation switches

The Automations card on the Mentees tab holds the **program** switches (check-in texts, coach
digest, rep emails, rep dashboard links, assignment reminders). Under them, every mentee row has
three pills of its own in the Automations column:

| Pill | Turns off, for that one mentee |
|---|---|
| Check-ins | the Tuesday nudge, the Wednesday last call, the dashboard-link text |
| Assignments | the due-date reminder texts |
| Emails | assignment feedback and reminder emails, the monthly booking reminder, the onboarding assignments email |

A send needs the program switch **and** the mentee's own. Everyone starts ON; ON is quiet and
OFF is red, and the card names every active mentee with something off so a mute is not forgotten.
A former mentee shows "former · nothing sends" instead of pills.

A click calls the check-in script's coach-key action `setRepSwitch` (`{repId, kind, on}`), and the
row then shows what the sheet holds after the write (`r.Switches` from `coachRoster`). The values
live in three columns of the private contacts sheet, blank = ON; the texting Mac reads them from
its contacts feed at send time. Against a script that predates the switches the column shows a
dash. The Assignments drawer says when a mentee's emails are off, and so does the toast after a
review or a reminder (`emailsOff` in the answer).

The pure half is the `REP_SW` block of `index.html`:

```
node tests/rep-switches.test.js
```

`node tools/dev-server.js` fakes the switches too (two mentees start with one off), so the pills
can be clicked at `http://localhost:8830/#team` with the coach key `dev-only-coach-key-0123456789`. Design and the sending
side: `docs/rep-switches.md` in the private `sharpninja` repo.

## Moving a mentee to another program

The **Program** column on the Mentees tab is a picker: The Dojo · The Path · The Masters. It
works with Edit off, like the Coach picker. Pick another program and the hub asks first, saying
what follows:

- the assignments they owe (their dashboard and the Assignments board) and their due-date texts
  go by the new program from now on;
- down to the Dojo they leave Weekly Check-ins, and a coach's name stays on the row, faded, with
  its `clear` link; up from the Dojo they join Weekly Check-ins and show as Unassigned until a
  coach is picked; Path to Masters and back keeps the coach;
- the pay they're on stays (the Pay chip changes it);
- a former mentee can be moved too, and nothing is sent to them either way.

The sheet keeps a program in **two** cells, and a move writes both: **Program** on the private
Contacts sheet (`The Path`, the onboarding form's words, which this page shows) and **Tier** on
the dashboard's Roster tab (`Path`, which decides what they owe and which texts they get). Before
the picker, a move was a hand edit in each sheet, and missing one left the hub saying one program
while the assignments went by the other.

A move calls the check-in script's coach-key action `setProgram` (`{repId, program}`, program
`Dojo`, `Path` or `Masters`) and the row then shows what both cells hold after the write. The
picker only shows when the roster says the script can do it (`programEdit: true` on
`coachRoster`); against an older script the column is the plain chip it was. If the sheet
doesn't answer, the row stays as it was and an error says so, with Retry. Design and the
script's side: `docs/program-edit.md` in the private `sharpninja` repo.

The pure half is the `PROG` block of `index.html`:

```
node tests/program-edit.test.js
```

`node tools/dev-server.js` fakes the move (coach key `dev-only-coach-key-0123456789`, `http://localhost:8830/#team`);
`NO_PROGRAM=1 node tools/dev-server.js` shows the page against a script without it.

## What each mentee pays

The **Pay** column on the Mentees tab, beside Program. One chip per row:

| Chip | Means |
|---|---|
| `$300/mo` | a flat amount every month |
| `$120 in full` | a flat amount paid once |
| `6% of sales` | a percent of sales (`% of sales` when nobody has put the rate in) |
| `+ set` | nothing set yet |
| amber, in the cell's own words | typed in the sheet by hand, and not a plan the script can read |

Click a chip and the row opens: that program's one-click presets, and a line to type any other
amount and say what it is ($ a month, $ in full, % of sales). Enter or **Save** sends it,
**clear** empties it, Escape or **cancel** backs out. The preset a mentee is already on is lit.

It is a record the coaches keep, not a switch: nothing bills, texts or emails off it. It is not
read off the signed agreements either; the private repo's `docs/pay-plan.md` says why.

**No price is in this repo.** This page is public, so the presets come with the roster
(`payPresets` on `coachRoster`, `{Dojo:[{kind, amount}, …], Path:[…], Masters:[…]}`) from the
private check-in script, and `tests/pay-plan.test.js` fails if a price list is written into
`index.html`. The numbers above, in the tests and in the dev server are made up.

A save calls the script's coach-key action `setPayPlan` (`{repId, kind, amount}`; `kind` is
`monthly`, `full`, `pct` or `none` to clear), and the row then shows what the sheet holds after
the write (`r.Pay = {kind, amount, text}` or `null`). The value lives in one column of the
private contacts sheet, as words (`$300/mo`), so it reads there too and can be typed there.
Against a script that predates the column the cell shows a dash. Print and export leave the
cell empty for a mentee with nothing set.

The pure half is the `PAY` block of `index.html`:

```
node tests/pay-plan.test.js
```

`node tools/dev-server.js` fakes the column (coach key `dev-only-coach-key-0123456789`, `http://localhost:8830/#team`);
`NO_PAY=1 node tools/dev-server.js` shows the page against a script that predates it.

## How it looks (the rules to keep)

The design system lives at the top of `index.html`'s stylesheet. A few rules hold it together:

- **One type scale**: 11 · 12 · 13 · 14 · 16 · 18 · 22 · 28 · 40px. Nothing ships under 11px.
  Letter-spacing tightens as text grows; all caps (+.06em) is only for tiny section labels:
  eyebrows, stat labels, form labels, table headers.
- **Two families**: Fraunces for titles and topics, Hanken Grotesk for everything else.
  Hanken's figures are already tabular (every digit is the same width), so dates and amounts
  line up without a monospace. Fraunces has no tabular figures, so don't use it for numbers
  that change.
- **Weight carries hierarchy, not faded colour.** `--ink-faint` is for placeholders and
  decoration, never for text you read; secondary text is `--ink-soft`.
- **One primary per page** (filled ink, like **+ Income**). Everything else is a grey filled
  button or a plain tinted one. Rare actions go in a menu (`menuButton()`), whose buttons wait
  in a `<template>` and keep their `data-*` attributes, so the usual click handlers run them.
  Menus work from the keyboard: Enter, Space or an arrow on the button opens one with an item
  focused, the arrows, Home and End move, Enter runs one, and Escape or Tab closes it and puts
  the focus back on the button. A click opens it without moving the focus. The Weekly Check-ins
  popover works the same way: Enter or Space on a square opens it on what the square is marked
  (or the first option), Enter or Space picks, and picking, Escape and Tab all put the focus
  back on the square.
- **Placeholders wait for their row.** A board with a placeholder on every row (Orders of
  Business' dashed topic / urgency / importance chips and its "+ note") shows them only on the
  row under the pointer or holding the focus, like Edit's week tools; on a touch screen they
  always show. What's set always shows. They keep their room while hidden, so nothing jumps.
- **A board's group label stays put.** "Alan's mentees · 2", "The Dojo": the label sits in a
  `.glab` that holds at the left edge when the board scrolls sideways. Wrap a new group row's
  label the same way.
- **A board's names stay put too.** Weekly Check-ins, Call Attendance and Assignments freeze the
  mentee column (`th.mentee` and `td.an`: sticky at the left, on the card, with a hairline edge),
  so a row's squares never lose whose they are; a hovered row's band runs under the name. A
  square the keyboard lands on (or a roll-call heading on Call Attendance) is nudged out from
  under the names: the browser won't do it, because a control under a sticky column counts as
  in view. A click never slides the board. On Assignments, on paper and in the PNG it's the
  plain column it always was (nothing scrolls there). On a phone a name's chips go on a line
  under it (`.an-sub`, as on Weekly Check-ins), so the column stays narrow and the squares get
  the room; Assignments does that on screens 640px and narrower only, so print and the PNG keep
  the one line.
- **A board stays where you scrolled it.** Marking a square re-renders the whole tab, and a
  fresh board would start back at its first column with the focus on nothing: on a phone,
  marking Wk 11 threw you back to Wk 1. So `render()` puts each board back where it was
  scrolled sideways, and gives the focus back to the square that had it, found again by what
  it marks (`data-ci`, `data-atcell` or `data-cell`; a new board's squares need one of these,
  or add its attribute to `BOARD_SQUARE`). A pick made from inside the check-in popover sends
  the focus back to the week it was opened from. A click user sees the board where they left
  it; a keyboard user is still on the square they marked, and Tab carries on along the row.
  Another tab's board starts at its own beginning.
- **Popovers share one shell**: a frosted material that springs out of whatever you clicked
  (`popOrigin()`). The drawer comes in on the iOS sheet curve over a dimmed page. Clicking the
  dimmed page closes it, unless something in it changed since it opened; then it shakes
  instead and nothing is lost.
- **No coloured stripes down the side of things.** Tier is a dot before the topic, and a money
  card's state is the colour of its amount.
- **On screen, cards separate from the paper by fill. In print they get a hairline edge back.**
- **Print fills the page.** A week, a card or a table row never splits, and a heading (a
  season's, a section's) never sits alone at the foot of a page, but a whole season or list
  is never held together: that pushed each season to a fresh page.
- **Every colour is a token** at the top of the stylesheet; a component rule never carries a hex
  of its own. `--accent` is the brand vermilion (active tab, links, the one thing that's hot);
  `--bad` is for errors and overdue only. The solid squares and badges on the boards are
  `--mark-*` tokens: green is a call or a turned-in assignment, red is missed or overdue, black is
  not needed, on every board. Greys for fills and rings are mixed from `--ink`, so they work in
  both themes.
- **Dark mode follows the Mac** (`prefers-color-scheme`, screen only). It swaps the base colours;
  the masthead stays the dark cover. **Export and Print are always the light board**: the light
  tokens are restated on `body.exporting` and on the PNG's holder, and print never sees the dark
  set. Check both when you add a colour.
- **A failure never vanishes.** `toast(msg)` is for what just happened and goes after 2.6 s. A
  save or fetch that didn't go through uses `toast(msg, {err:true, retry})`: tinted, it stays until
  Dismiss or Retry, and the same failure twice replaces its own toast. Say what didn't happen
  ("Couldn't turn Check-in texts ON — it's still OFF."), not just "try again".
- **Loading shows the board's shape, not a sentence.** `skelTable()` draws placeholder rows like
  the table on its way; they wait 300 ms, so a quick load never flashes them. While a save is on
  its way the drawer's controls are disabled but stay at full strength, and the button you pressed
  becomes a spinner the width of its label.
- **An empty board** (`emptyState()`) is a 16px title, one line of why or what to do, and one way
  out where there is one: **Clear filters** when a filter or the search emptied it. No box.
- **One underline per tab row**, outside what `paintTabs()` rebuilds, so it slides from the tab
  you were on to the one you picked. Don't give tabs underlines of their own.

The checks for all of it: `node tools/design-check.js` and `node tools/edit-focus-check.js`
(each starts its own dev server; with `node tools/dev-server.js` already running, add
`BASE=http://localhost:8830/`), and Export / Print a board with the Mac in dark mode.

## Adding a tab

`index.html` is one self-contained file with no dependencies. To add a tab:

1. Add your data under a new key in `SEED` (near the top of the `<script>`).
2. Write a render function that returns an HTML string.
3. Add one line to the `TABS` array, naming the section it belongs under:

```js
{id:"notes", label:"Notes", sub:"Notes", section:"business", count:()=>DATA.notes.length, render:renderNotes}
```

Use `section:"calendar"` or `section:"business"` to nest it as a sub-tab, or add an
entry to `SECTIONS` to give it a bold tab of its own. A section with more than one page
grows its sub-tab row automatically.

The tab bar, routing, edit mode, saving, PNG export and printing all pick it up. Use
`ed("path.to.field", value)` to make a field editable, or `edLive(...)` for a field that
stays editable with Edit mode off.

---

## The calendar rolls itself forward

The hub always keeps **this year and next year** on the board. Open it any time in 2026
and Spring 2027 is already there to plan; on 1 January 2027 it quietly adds 2028. Nobody
has to remember, and I don't have to touch the code.

Switch years with the picker on the left of the calendar toolbar. `+ 2028` adds a year
by hand if you want to get further ahead. New years are generated on the same weekday
your existing calls use — read off the data, not hardcoded to Tuesday — so if the call
night ever moves, next year follows it.

Everything stays on one board: 2026 doesn't get archived when it ends, you just switch
the year. The **Call Archive** tab remains the record of the calls that predate this hub.

## Notes

- No build step, no dependencies, no framework. Double-clicking `index.html` works
  offline (PNG export falls back to system fonts in that case).
- The calendar shows an **alt draft** line on some weeks — a second 2026 plan that was
  sitting at the bottom of the sheet's archive tab. It's kept on screen so you can pick
  between the two, and it's hidden from exports and printouts.
- Four August weeks show a **proposed** topic (Summer Game Plan, Time/Energy/Health,
  Summer Standards, Obstacle Proofing). Those came from the "Units" column lined up
  against those rows — confirm or clear them.
- Related: the [SNA mentee dashboard](https://allinalan.github.io/sna-dashboard/), which
  reads live rep performance data from a separate sheet.
