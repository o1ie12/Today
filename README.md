# Today

A minimal to-do list for your Mac. Write down what's next, tick it off, and watch the days fill in on your streak heatmap. It lives in your Dock and your menu bar.

Today was called **Daytick** until version 2.0. Updating keeps all your tasks and history.

## Download (Mac)

1. Grab the latest **`Today-<version>.dmg`** from the [latest release](https://github.com/o1ie12/Today/releases/latest).
2. Open it and drag **Today** into **Applications**.
3. The first time you open it, macOS will block it (see below). After that it opens normally.

Requires macOS 13 or later.

### "Today can't be opened": is it safe?

Yes. macOS shows this warning for any app that isn't registered with Apple's paid developer program; it doesn't mean anything is wrong with the app. Today is:

- **Open source:** every line of code is in this repo, and you can build it yourself (see below).
- **Private:** your tasks are stored only on your Mac. Nothing is uploaded or tracked. The app goes online only if you list web pages in your own `today/watch.json`; then it reads those pages. If you name a basketball team in `today/personal.json`, it also reads public scores and news from ESPN.
- **Tiny:** about 1 MB, no installers, no background services.

**To open it the first time:**

1. Double-click **Today** in Applications. macOS says it can't be opened. Click **Done** (or **OK**).
2. Open **System Settings → Privacy & Security**.
3. Scroll down to the message about "Today" and click **Open Anyway**, then confirm with your password or Touch ID.

On macOS 14 (Sonoma) and earlier you can instead **right-click** the app → **Open** → **Open**.

<details>
<summary>Prefer the Terminal?</summary>

```sh
xattr -cr "/Applications/Today.app"
```

This removes the "downloaded from the internet" flag so macOS stops asking.
</details>

## Using it

- **Enter** to add · **checkbox** to complete · **double-click** to edit · **✕** to delete · **drag** to reorder.
- Tasks you finish stay crossed off for the rest of the day, then move into your history. Unfinished tasks carry over to the next day with a small **↻ 2d** tag showing how long they've been waiting.
- The header shows the day, the date, how many items are open and how many carried over.
- The heatmap shows how many tasks you finished each day (brighter = more, up to 10). Click a day to see what you did.
- **Menu bar:** click the checklist icon or press **⌥⌘T** anywhere. Right-click it for **Open Today**, **Open at Login** and **Quit**.
- **Settings** (bottom of the list): accent color, **day starts at** (midnight, 2 am or 4 am, so late nights count as the same day), font size, menu bar layout (*Full* or *Minimal*), **count in menu bar** and **Show in Dock**.
- **Keyboard:** **↓/↑** move between tasks · **space** ticks off · **return** edits · **⌫** deletes · **⌘↑/⌘↓** reorder · **esc** back to the input.
- **Backup:** Settings → **save backup** writes your tasks, history and settings to a file. **restore…** loads one back (Daytick backups work too).

## Status file

If the folder `~/Downloads/claude` exists, Today writes `today_status.json` there (what's open, what's done, what's been waiting). It stays on your Mac. Suggestions from the dashboard files below join your list only when you click them.

### Brief, applications, projects and shop

- **Brief:** `today/brief.json` is `{"date":"YYYY-MM-DD","tasks":[{"id","title","mins","how","out","why","after","for"}]}`. `mins` is the expected time, `out` is what finished means, `after` ("16:00") is the earliest start, and `for` attaches the entry to a task that is already on the list instead of suggesting a new one. `area` is the small line under the name. To plan ahead, add `"days":[{"date","tasks"}]`: the app then uses the entry for each date and the strip on Today shows the rest. The day ends at `cutoff` ("22:30") in `today_dashboard.json`.
- **Applications:** `apps` in `today_dashboard.json` is `[{"name","due","page","steps":[{"t","done","note","from","mins","out"}]}]`. `page` is the matching name in `watch.json`. `done` is a date or false.
- **Projects:** `today/operations.json` is `{"projects":[{"id","name","area","what","tool","app","since","say":[],"finish":{"text","date"},"steps":[{"t","date","note","done"}],"count":[{"k","name","of"}],"proof":[{"d","t"}],"parked"}]}`. `tool` is the instrument on the right: `left`, `count`, `hours` or `fly`. `app` ties a project to an application of that name, so steps are ticked in one place. Leave a step without a date if nobody has set one. Ticks, counts, flights and logs are kept in `state.json`.
- **Shop:** `shop` in `watch.json` is `{"name","url"}`. Every sale is read from the site once a week, Monday at 10:05 PM or the next time the app opens after that. `bakery` in `today_dashboard.json` is `{"log":[{"date","text","kind","money","n"}],"tests":[{"name","from","to","watch"}]}`. `kind` is sale, cost, me or note. Sales totals come only from the site; the log never changes them, and only its costs are added up.

## Web version

Open `index.html` in any browser, or use https://o1ie12.github.io/Today/. In Safari, **File → Add to Dock** installs it like an app. The web version keeps its own list, separate from the Mac app.

## Build it yourself

Needs Xcode Command Line Tools (`xcode-select --install`).

```sh
./mac/build.sh             # builds mac/build/Today.app
./mac/build.sh --install   # builds and installs into /Applications
./mac/package.sh           # builds mac/build/Today-<version>.dmg
```

## License

MIT: free to use, change and share.

## Dashboard (20.0)

The app window is made of macOS glass and opens on a welcome screen. The menu bar panel stays the quick task list, and both share the same tasks.

There are no tabs. Click what you need, and the page breaks into dots that become it.

- **Home:** a greeting and the agent, a slowly turning ball of dots. The red dots circling it are your open tasks and the dark ones are dates in the next 45 days. Click one and it fills the screen on its own. Click the agent and it opens into five small worlds, one for each place.
- **One thing:** a single task or date, written in dots, with only what you can do about it. Finish it and the dots become a tick, then the next thing.
- **Today:** the date, a strip of days, four numbers, your tasks with their times, a progress ring and what is coming up. Click a day to see its plan. Click a task to move it to tomorrow, rename it or delete it.
- **Scout:** one line of time. What you finished is stacked behind today, what is due stands ahead of it. It can read official pages once a day and flag a date that changed. Applications and the Sunday review, with goals and monthly numbers, sit next to it.
- **Operations:** every project is a line from today to its finish, with its steps as dots. The page names the one that needs you most. A line fades when nothing was written down for two weeks. Open a project for its next step, its log, proof for applications and one instrument of its own.
- **Memory:** search the notes in your folder, and bring a "should I" question to the Council, which argues both sides.
- **Whiteboard:** write, draw, or put a worksheet under the pen.

On every page the small agent at the bottom takes you back. The button at the bottom right (or **⌘,**) opens the settings.

Press **⌘K** to find or do anything and **⌘Z** to undo.

### Talking to it

Press **⌥J** in any app and it keeps listening until you press it again, or hold it for one sentence. It always uses the Mac's own microphone, because opening the one on Bluetooth earbuds drops them to phone call quality. It stops by itself after 3 quiet minutes. Say it your own way: common orders run at once, and anything else goes to Apple's own model on your Mac, which picks one action from a fixed list in about 2 seconds (`mac/brain.swift`). Talk that is not meant for the app should do nothing. The agent shakes with your voice: low sounds swell it, high ones make it fizz. When it answers, the same dots come apart, spell the answer, and turn back into the ball. Plain questions work too, like "what time is it" or "when is the essay due". Speech is recognised on your Mac. The model runs on your Mac too, with no account and nothing sent. It needs macOS 26 and Apple Intelligence on; without them the fixed orders still work. When no rule fits, Apple's on-device model replies in one or two sentences from your tasks, dates and shop numbers, and any sentence with a number that is not in them is dropped before it is spoken.

Answers appear as text.

### Whiteboard

Any number of boards. Pen, red pen, highlighter, eraser, text and move, on a grid, lines or plain paper. Drop, paste or choose a picture or a PDF and write on top of it. Hold Shift for a straight line, right drag slides, the wheel zooms.

**Show Claude** saves what is on the board to `today/shot.png`. Claude Code can then read it and write notes back through `today/board.json`: `{"id": "new each time", "page": "name of the board", "notes": [{"text": "Check this line", "at": [x, y]}]}`. A place in the picture is turned into a place on the board with `x / scale + shot.x`, using `shot` in `today/state.json`.

### Things to say

- **Moving around:** "open up", "go to Scout", "show me SAT practice", "what's first", "done", "next", "go back", "scroll down", "look ahead two weeks", "dark mode", "undo", "stop listening"
- **Projects:** "what needs me most", "open" and a project, "log 40 minutes on" a project
- **Journal:** "open my journal", "record my journal", "dictate"
- **Whiteboard:** "new board", "write hello", "show Claude", "zoom in"

### Files

Everything is plain JSON in `~/Downloads/claude`, so you (or Claude) can edit it by hand. All of it is optional.

| File | What it holds |
|---|---|
| `today/media` | Worksheets and pictures used on the whiteboard |
| `today/operations.json` | Your projects, their steps and finish lines |
| `today/shot.png` | What Show Claude saved last |
| `today_dashboard.json` | Your name for the greeting, events, countdowns, weekly blocks, areas, goals, numbers, reviews |
| `today/brief.json` | Planned tasks and notes, for one date or several |
| `today/watch.json` | Pages to check once a day, an optional shop to count, names for notes |
| `today/council.json` | Answers to the questions you asked the Council: `{"answers":[{"id","q","verdict","for":[],"against":[],"ignored","chief","judges":[{"seat":"money, time, college, thirty or against","vote":"for or against","says"}]}]}` |
| `today/personal.json` | Your team, shows, movies, books and workout plan, for Personal and Fitness |
| `today/state.json` | Written by the app. Do not edit it |

## Personal, Fitness and Council (14.0)

- **Personal:** a pick for tonight that fits the time you have, your team (the score stays covered until you open it), yesterday's scores with the best five players, and your shows, movies and books. In Watch, the circle checks something off and the box at the bottom adds to the list: a title is a movie, and "Suits, 134 episodes" is a show. Press a title to edit, move or remove it. Your changes are kept in `state.json`, on top of the list in `personal.json`.
- **Fitness:** the person on the page is made of dots in true human proportions (`tools/figure.mjs` sculpts it and writes `figure.js`; run `node tools/figure.mjs` after a change): drag to turn, press an exercise to see what it works. Say or type "push-ups, 2 sets of 25" and those muscles light up. It shows the plan for today, your last set and your best. The glass fills as you drink water: press plus, or say "I drank a glass of water". It starts empty each day.
- **Council:** ask a question and five judges and a chief argue it. Later you mark which side was right and each judge builds a record.
- **Memory:** ask your notes a question and get the line, its date and its file, or a plain no. **Later** records a message of up to a minute that stays locked until the day you pick.
- **Your Mac by voice:** open or quit an app, change the volume, play, pause or skip in Spotify, find a file. It never deletes anything.
- **Highlight to task:** select text in any app and press **⌥G**. A task from a web page opens the page at those words again. macOS asks for Accessibility the first time.

## The journal and the Bible page (20.0)

Both are in Personal. The journal is a two-page book that holds only the days you wrote on. Type on the page, dictate, or record; a recording stays a recording and shows as the shape of your voice. The calendar shades each day by how much you said (a minute of talking counts as 130 words), and a click turns the book to that day. When you finish a page it asks if the day was important.

The Bible page is for a paper Bible: one chapter a week, one thing you will do because of it, and on Sunday what happened and what you learned. Sunday's page goes in the same book. There are no streaks.

The journal is kept in `~/Library/Application Support/Today/journal`, apart from everything above: `entries.json`, one older copy, and recordings at about a quarter of a megabyte a minute, up to 30 minutes each. **Export** saves it all to a folder you pick. Nothing backs it up by itself.
