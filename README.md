# Library Plus: a random game picker and backlog tracker inside Steam

Too many Steam games and no idea what to play? Library Plus adds a **Pick for me** button to your Steam library, plus
simple statuses for your backlog: Playing, Next Up, Maybe, Finished and Dropped.

It is a plugin for [Millennium](https://steambrew.app), a free, unofficial add-on loader for the Steam desktop app. It
runs inside Steam, so there is no second app to open and no extra account.

![Library Plus window in Steam suggesting a random game, with mood buttons, playtime, review score and Play, Next, Next Up, Finished and Not for me buttons](docs/pick-for-me.jpg)

## What it does

- **Picks a game for you.** Click the 🎲 next to the library search box and choose a mood:
  - *Finish something*: games you started, closest to 100% achievements first
  - *Something new*: games you never played, best reviewed first
  - *Quick session*: games tagged Short, Casual, Arcade, Roguelike, Puzzle or Relaxing
  - *Surprise me*: random
- **Helps you sort your backlog.** The **Sort my library** tab shows one game without a status at a time. Press `1` Want to
  play, `2` Maybe, `3` Not for me or `4` Skip.

  ![Sort my library tab showing one Steam game with the buttons Want to play, Maybe, Not for me and Skip](docs/sort-my-library.jpg)

- **Shows the status in your library.** Covers get a coloured label, and each game page gets a status menu next to **Play**.

Games marked Playing, Next Up or Maybe are suggested first. Finished and Dropped games are never suggested. By default it
only suggests installed games; tick a box to include the rest.

## Where your statuses are stored

Each status is a normal Steam collection (Steam's own folders for games), named `Playing`, `Next Up`, `Maybe`, `Finished`
or `Dropped`. They stay in your library if you remove the plugin.

**Before you install:** if you already have collections with those names, Library Plus uses them. Setting a status moves the
game out of the other four.

## Requirements

- The Steam desktop app on Windows
- [Millennium](https://docs.steambrew.app/users/getting-started/installation) 3.4 or newer

## Install

1. Install Millennium and start Steam.
2. Download
   [com.manuel.steamlibraryplus.star](https://github.com/ManuelRiosRomero/steam-library-plus/releases/latest/download/com.manuel.steamlibraryplus.star).
   It is the whole plugin in one file.
3. Move that file into `millennium\plugins` inside your Steam folder, usually
   `C:\Program Files (x86)\Steam\millennium\plugins`.
4. Restart Steam: **Steam** menu > **Exit**, then open it again.
5. Open the **Steam** menu > **Millennium** > **Plugins**, turn on **Library Plus** and restart Steam once more.

Open your library: the 🎲 is next to the search box.

**To update,** replace the file with the new one and restart Steam.

**To remove it,** turn it off in the same place and delete `com.manuel.steamlibraryplus.star` from `millennium\plugins` in
your Steam folder.

## What has been tested

- Used on one Windows 11 PC. Most features were checked in Steam on Millennium 3.4.1. The current version builds and
  reloads on Millennium 3.7.0, but its features have not all been re-checked there.
- Not tested: Linux, the Steam Beta client and Big Picture mode.
- A Steam update can break it until Millennium or this plugin is updated.

## Good to know

- *Finish something* is slow the first time, because Steam is asked about each game you have played (roughly 0.3 seconds
  each). Results are kept for a week.
- It does not show how many hours a game has left.
- To hide the status collections from the sidebar: **Steam** menu > **Millennium Library Manager** > **Library Plus**.
- It sends no data anywhere. The only thing it loads from the internet is game artwork, from Steam's own servers.

## For developers

To build the plugin from this code yourself, see [DEVELOPMENT.md](DEVELOPMENT.md).

## License

[MIT](LICENSE). Unofficial project, not connected to Valve, Steam or Millennium.
