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
- **Private:** your tasks are stored only on your Mac. It makes no network connections at all. Nothing is uploaded, tracked or downloaded.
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

If the folder `~/Downloads/claude` exists, Today writes `today_status.json` there (what's open, what's done, what's been waiting). It stays on your Mac. Nothing is read from it and nothing is added to your list.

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

## Dashboard (3.0)

The app window is now the semester dashboard: Today, Week, Areas, Deadlines, Goals and Review. Click the app (or the "dashboard" link in the menu bar panel) to open it; the menu bar panel stays the quick task list. Tasks are shared with the menu bar list. Events, areas, goals, monthly numbers and reviews are saved to `today_dashboard.json` in the same folder as `today_status.json`, so they can be edited by hand (or by Claude) and the window picks up changes within about 20 seconds.
