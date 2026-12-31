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
- **Tiny:** under 1 MB, no installers, no background services.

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

### Brief, applications, recall and plays

- **Brief:** `today/brief.json` is `{"date":"YYYY-MM-DD","tasks":[{"id","title","mins","how","out","why","after","for"}]}`. `mins` is the expected time, `out` is what finished means, `after` ("16:00") is the earliest start, and `for` attaches the entry to a task that is already on the list instead of suggesting a new one. `area` is the small line under the name. To plan ahead, add `"days":[{"date","tasks"}]`: the app then uses the entry for each date and the strip on Today shows the rest. The day ends at `cutoff` ("22:30") in `today_dashboard.json`.
- **Applications:** `apps` in `today_dashboard.json` is `[{"name","due","page","steps":[{"t","done","note","from","mins","out"}]}]`. `page` is the matching name in `watch.json`. `done` is a date or false.
- **Recall:** `today/recall.json` is `{"topics":[{"id","subject","title","mins","ask","list":[...]}]}`. Scores are kept in `state.json`.
- **Shop:** `shop` in `watch.json` is `{"name","url"}`. Every sale is read from the site once a week, Monday at 10:05 PM or the next time the app opens after that. `bakery` in `today_dashboard.json` is `{"log":[{"date","text","kind","money","n"}],"tests":[{"name","from","to","watch"}]}`. `kind` is sale, cost, me or note. Sales totals come only from the site; the log never changes them, and only its costs are added up.
- **Plays:** drawn in the app and kept in `state.json`.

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

## Dashboard (9.0)

The app window is made of macOS glass and opens on a welcome screen. The menu bar panel stays the quick task list, and both share the same tasks.

There are no tabs. Click what you need, and the page breaks into dots that become it.

- **Home:** a greeting and the agent, a slowly turning ball of dots. The red dots circling it are your open tasks and the dark ones are dates in the next 45 days. Click one and it fills the screen on its own. Click the agent and it opens into five small worlds, one for each place.
- **One thing:** a single task or date, written in dots, with only what you can do about it. Finish it and the dots become a tick, then the next thing.
- **Today:** the date, a strip of days, four numbers, your tasks with their times, a progress ring and what is coming up. Click a day to see its plan. Click a task to move it to tomorrow, rename it or delete it.
- **Scout:** the week, every deadline, and how far away each one is. It can read official pages once a day and flag a date that changed.
- **Progress:** tasks done, goals, monthly numbers, areas and the Sunday review.
- **Memory:** search the notes in your folder, and bring a "should I" question to the Council, which argues both sides.
- **Build:** a whiteboard made of dots. Draw something, and rough shapes are cleaned up. Lift it into 3D or make it round, take it apart, scan it for its size and weight, launch it, move parts, or throw one off the screen. Right drag turns the view, shift and right drag (or pressing the wheel) slides it, and the wheel zooms where you point. On a trackpad, two fingers turn it, with shift they slide it, and a pinch zooms. 0 goes back to the front. Mirror draws the other half for you. It saves an STL file for a 3D printer, where one unit is one millimetre. Every build is kept.

On every page the small agent at the bottom takes you back. The button at the bottom right (or **⌘,**) opens the settings.

Press **⌘K** to find or do anything and **⌘Z** to undo.

### Talking to it

Press **⌥J** in any app and it keeps listening until you press it again, or hold it for one sentence. It always uses the Mac's own microphone, because opening the one on Bluetooth earbuds drops them to phone call quality. It stops by itself after 3 quiet minutes. Say it your own way: common orders run at once, and anything else goes to Apple's own model on your Mac, which picks one action from a fixed list in about 2 seconds (`mac/brain.swift`). Talk that is not meant for the app should do nothing. The agent shakes with your voice: low sounds swell it, high ones make it fizz. When it answers, the same dots come apart, spell the answer, and turn back into the ball. Plain questions work too, like "what time is it" or "when is the essay due". Speech is recognised on your Mac. The model runs on your Mac too, with no account and nothing sent. It needs macOS 26 and Apple Intelligence on; without them the fixed orders still work. When no rule fits, Apple's on-device model replies in one or two sentences from your tasks, dates and shop numbers, and any sentence with a number that is not in them is dropped before it is spoken.

It can answer out loud too: run `./mac/voice.sh` once to get the open source Kokoro voice (about 200 MB, runs on your Mac). Say "stop talking" or "talk to me", or choose in settings. Small confirmations stay on screen.

### Build in 3D

Drag slides a part along the floor and the spot you took hold of stays under the pointer. Shift and drag goes straight up and down, Option and drag leaves a copy behind, Shift and click chooses more than one. Handles on a chosen part change its size, height and angle, or type the numbers under the board. Snap moves in steps of 1, 5 or 10 mm, or not at all. Gravity is off until you turn it on.

Press H to turn a part into a hole, put it through another part and press Cmd G to cut. Cmd G with no hole joins, Shift Cmd G takes a joined or cut part back to its pieces. Cmd D copies, and pressed again after a move it repeats the same step. L lines parts up, M flips, D drops to the floor, F fits the view, Cmd L locks. STL and OBJ files can be dropped on the board.

### Whiteboard

Every build has a whiteboard. Pen, red pen, highlighter, eraser, text and move, on a grid, lines or plain paper. Drop, paste or choose a picture or a PDF and write on top of it. Hold Shift for a straight line, right drag slides, the wheel zooms.

**Show Claude** saves what is on the board, 3D or whiteboard, to `today/shot.png`. Claude Code can then read it and write notes back through `today/board.json`: `{"id": "new each time", "page": "name of the build", "notes": [{"text": "Check this line", "at": [x, y]}]}`. A place in the picture is turned into a place on the board with `x / scale + shot.x`, using `shot` in `today/state.json`.

### Your hands

"Use my hands" turns on the camera. Pinch to grab. Left, right, up and down follow your hand, pushing your hand towards the screen sends a part away from you, and pulling it back brings it closer. On the whiteboard a pinch writes. Two pinches zoom, two open hands pulled apart take a build apart. Pictures from the camera stay on the Mac.

### Designs from a file

Save `today/board.json` and it lands on the board a moment later: `{"id": "new each time", "name": "Crane", "pieces": [{"shape": "box", "size": [w, h, d], "at": [x, y, z], "turn": 45, "tip": 0, "hole": 20, "red": true, "name": "Arm"}]}`. Everything is in mm. `y` is how high the underside sits; leave it null to drop the piece onto whatever is below. Pieces move as one until you say "ungroup"; `"loose": true` keeps one separate. A piece can also be a 3D file: `"model": "part.stl"` in place of `shape`, with the file in `today/media`. Add `"loose": true` to keep pieces separate. The file may hold a list of designs, and each becomes its own build.

- **Moving around:** "open up", "go to Scout", "show me SAT practice", "what's first", "done", "next", "go back", "scroll down", "look ahead two weeks", "dark mode", "undo", "stop listening"
- **In Build:** "add a ring", "lift it", "make it round", "make it 200 millimeters tall", "make it red", "take it apart", "put it back", "scan it", "launch it", "turn it left", "zoom in", "write hello", "call it moon rocket", "3D print it"
- Two at once works: "add a box and lift it"

Say "use my hands" for hand control. Hold a hand up to the camera and pinch thumb and finger to press, draw or grab. Two pinches turn and zoom. Pictures are read on your Mac and never saved or sent, and the camera stays off until you ask.

### Files

Everything is plain JSON in `~/Downloads/claude`, so you (or Claude) can edit it by hand. All of it is optional.

| File | What it holds |
|---|---|
| `today/media` | Models and pictures used in Build |
| `today/shot.png` | What Show Claude saved last |
| `today_dashboard.json` | Your name for the greeting, events, countdowns, weekly blocks, areas, goals, numbers, reviews |
| `today/brief.json` | Planned tasks and notes, for one date or several |
| `today/watch.json` | Pages to check once a day, an optional shop to count, names for notes |
| `today/council.json` | Answers to the questions you asked the Council: `{"answers":[{"id","q","verdict","for":[],"against":[],"ignored","chief","judges":[{"seat":"money, time, college, thirty or against","vote":"for or against","says"}]}]}` |
| `today/personal.json` | Your team, shows, movies, books and workout plan, for Personal and Fitness |
| `today/state.json` | Written by the app. Do not edit it |

## The suit (13.0)
`suit.js` holds the agent's cubes, the arm and the galaxy behind 3D. Hands on:
- **Bracelet**: show a hand and the agent flies over to that wrist.
- **Rope**: flick the hand at the wrist towards a part. Move to swing it, flick again to let go.
- **Arm**: "stick it on my arm" (or Wear it) with a part chosen, or let go of it over the other arm. "Make it shoot", "make it punch", "make it blow". Point to use it. "Take it off".
- **Freeze**: hold one open palm still while something is moving. Drop the hand to go on.
- "Turn into a rocket" (or any thing or shape Build knows), "Sky off" for the plain floor.

A part that is hit, pulled or blown is a box that turns, in `workshop.js` under "things in motion". Its place is saved only once everything lies still. Past the edge it falls, and undo brings it back.

## Personal, Fitness and Council (14.0)

- **Personal:** a pick for tonight that fits the time you have, your team (the score stays covered until you open it), yesterday's scores with the best five players, and your shows, movies and books.
- **Fitness:** the person on the page is made of dots in true human proportions (`tools/figure.mjs` sculpts it and writes `figure.js`; run `node tools/figure.mjs` after a change): drag to turn, press an exercise to see what it works. Say or type "push-ups, 2 sets of 25" and those muscles light up. It shows the plan for today, your last set and your best. The glass fills as you drink water: press plus, or say "I drank a glass of water". It starts empty each day.
- **Council:** ask a question and five judges and a chief argue it. Later you mark which side was right and each judge builds a record.
- **Memory:** ask your notes a question and get the line, its date and its file, or a plain no. **Later** records a message of up to a minute that stays locked until the day you pick.
- **Your Mac by voice:** open or quit an app, change the volume, play, pause or skip in Spotify, find a file. It never deletes anything.
- **Highlight to task:** select text in any app and press **⌥G**. A task from a web page opens the page at those words again. macOS asks for Accessibility the first time.

## Play (18.3)

The one place that is not all dots: the games are real 3D, except Game of Life. `play.js` is the room, `games.js` the rules of three games, `holdem.js` the card table, and `real/` makes the pictures. The people are sculpted by `tools/body.mjs`, which writes `real/body.bin`; run `node tools/body.mjs` after changing a muscle or a piece of clothing. The crowd is made of voices by `tools/crowd.mjs`, which writes three sounds.

`real/three.js` is three.js (MIT licence) cut down to the parts used here. `engine.js` does the light and the camera: soft shadows, dark corners, glow, focus, sun rays and a film look. `kit.js` has the hands, people and surfaces, and there is one file for each game. The skies, rooms and card table were ray traced once, ahead of time, and saved as pictures, so the Mac never does that work while you play. The picture gets smaller by itself if a frame takes too long, nothing is drawn while a game is paused, and the memory is given back a minute after you leave.

⌘P opens it, or say "play" and a name. Every game works with the mouse and keys, and most with hands. Esc goes back to the list. A game pauses when the window loses focus.

- **Worm rider:** say "transform into worm". Hook it as it passes, then hold Space (or the mouse, or a fist) to stay up and let go to dive. You have about five seconds of air. Coming up fast throws you off its back in slow motion: steer to land on it again. Steer the mouth into harvesters, wrecks, arches and towers to grow longer and faster, but slower to turn. A storm comes after you, and Down looks back at it. A second worm lunges from the side: turn into it, dive, or lead it past a rock. If it gets the tail, run for the head and press Space at the gaps. The desert changes every 500 m: dunes, canyon, salt flat, buried city, night. By voice: "dive", "up", "look back".
- **Buzzer beater:** down one, five seconds. The defender is the dot person from Fitness, with a skeleton (`dots` in `real/people.js`). Flick up to shoot, or hold Space and let go on the mark. With your hands on, the camera measures how fast your hand goes up. Your usual flick is the right strength, and the line at the top says how close each shot was.
- **Texas Hold'em:** no limit against four regulars, a cash game or a tournament with one rebuy. Play money only. F folds, C calls or checks, R raises, the arrows change the size, Space deals.
- **Game of Life:** draw dots, press Start, and John Conway's rules do the rest. Too few or too many neighbours and a dot dies; exactly three and a new one is born. Newborn dots are in the accent colour. Drag to draw or rub out, Space starts and stops, N moves one step, Up and Down change the speed, C clears. Surprise me brings the next known shape. By voice: "start", "stop", "clear", "surprise me".
