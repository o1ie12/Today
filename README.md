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
- **Private:** your tasks are stored only on your Mac. Nothing is uploaded or tracked. The app goes online only if you list web pages in your own `today/watch.json`; then it reads those pages and nothing else.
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

## Dashboard (6.0)

The app window is made of macOS glass and opens on a welcome screen. The menu bar panel stays the quick task list, and both share the same tasks.

- **Home:** a greeting and the agent, a slowly turning ball of dots. Click it to unfold it into your places, or hold it to talk.
- **Today:** the clock, what is next, the day ring, your countdowns and your tasks. Click a task to move it to tomorrow, rename it or delete it.
- **Scout:** the week, every deadline, and how far away each one is. It can read official pages once a day and flag a date that changed.
- **Progress:** tasks done, goals, monthly numbers, areas and the Sunday review.
- **Memory:** search the notes in your folder, and bring a "should I" question to the Council, which argues both sides.

The button at the bottom right (or **⌘,**) opens the settings: light or dark, six colours (graphite and black and white included), glass, sans or serif type, open or boxed panels, the agent's shape, size, dots and spin, the greeting, and when a new day starts. On the welcome screen, the red dots circling the agent are your open tasks and the dark ones are dates in the next 45 days. Click one to go to it. Opened, the agent splits into four small worlds: Today has a red dot for each open task, Scout has your dates on rings one week, one month and two months out, Progress fills up with the share of this week you have finished, and Memory has a strand for your notes.

Press **⌘K** to find anything and **⌘Z** to undo. Hold **space** in the window, or **⌥J** anywhere, to talk. Speech is recognised on your Mac, and there is no AI inside the app.

### Files

Everything is plain JSON in `~/Downloads/claude`, so you (or Claude) can edit it by hand. All of it is optional.

| File | What it holds |
|---|---|
| `today_dashboard.json` | Your name for the greeting, events, countdowns, weekly blocks, areas, goals, numbers, reviews |
| `today/brief.json` | Suggested tasks and notes for one date |
| `today/watch.json` | Pages to check once a day, an optional shop to count, names for notes |
| `today/council.json` | Answers to the questions you asked in Memory |
| `today/state.json` | Written by the app. Do not edit it |
