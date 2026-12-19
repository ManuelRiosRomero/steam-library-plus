# Developing Library Plus

## Build and check

You need [Bun](https://bun.com), a JavaScript runtime and package manager (`winget install Oven-sh.Bun`), and Millennium.

```
bun install
bun tools/selfcheck.ts   # checks the ranking rules without Steam
bun run build            # builds into <Steam>\millennium\plugins and hot-reloads the plugin
bun run dev              # same, on every file change
```

Changing `title`, `icon` or `content` in `definePlugin` needs a full Steam restart.

To make the release file: `./node_modules/.bin/starlight pack --release --of <existing folder>`.

## Files

| File | What it does |
|---|---|
| `frontend/index.tsx` | Plugin entry and settings panel |
| `frontend/statuses.ts` | Status names, order and colours |
| `frontend/status.ts` | Reads and writes statuses as Steam collections |
| `frontend/picker.ts` | Ranking rules and `selfCheck()`; no Steam code |
| `frontend/achievements.ts` | Achievement counts, cached for a week in `localStorage` |
| `frontend/Modal.tsx` | The window and its two tabs |
| `frontend/PickModal.tsx`, `frontend/TriageModal.tsx` | "Pick for me" and "Sort my library" |
| `frontend/ui.tsx` | Shared game card and helpers |
| `frontend/inject.ts` | Adds the dice button, status menu and cover labels to Steam's page |
| `frontend/hideCollections.ts` | Sorts or hides the status collections in the sidebar |
| `backend/main.lua` | Stub with no logic |
| `tools/cdp.mjs`, `tools/shot.mjs` | Run JavaScript in, or screenshot, a Steam window |

If you change a ranking rule, update the assertions in `selfCheck()`. It also runs each time the plugin loads.

## Debugging

Start Steam with `-dev`, then open http://127.0.0.1:8080 in a Chromium browser. `SharedJSContext` runs the plugin code;
`Steam` is the visible window. Log lines start with `[LibraryPlus]`.

```
node tools/cdp.mjs "appStore.allApps.length"
node tools/shot.mjs Steam out.png
```

Clicking through the UI changes the statuses in your real Steam library. Note them down before a test.

## Things that are easy to get wrong

- Pop-out windows have an invisible 64 px drag strip at the top that swallows clicks. Use `belowTitleStrip`.
- A game page has two Play rows: the visible one and a compact copy used when scrolled. Add controls to both.
- `collectionStore` is not ready when the plugin starts, and reading it then throws.
- `definePlugin` must return `title`, `icon` and `content`, or the settings panel fails with "Failed to find a renderer".
- `showModal` needs the visible Steam window as its parent.
- The sidebar only renders visible rows, so hiding rows in the page leaves gaps. `hideCollections.ts` wraps the MobX
  computed value behind `collectionStore.userCollections` instead.
- `fetch()` to outside hosts is blocked in Steam's UI. It would have to go through the Lua backend.
- `appAchievementProgressCache` can report 0 for games with progress. Use `SteamClient.Apps.GetMyAchievementsForApp`.
- HowLongToBeat rejected requests from outside a browser in September 2026, so there is no "hours left".
