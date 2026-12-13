<p align="center">
  <img src="assets/icon/icon128.png" alt="Hermidata icon" width="96">
</p>

<h1 align="center">Hermidata</h1>

<p align="center">
  Track your reading and watching progress across novels, manga, anime, and other serialized content.<br>
  Your library lives in your browser, with optional sync between your devices.
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/hermidata/pdamdoiakmlbfeaiiebcjbpcmhhejfhg"><b>Chrome Web Store</b></a> ·
  <a href="https://addons.mozilla.org/firefox/addon/hermidata/"><b>Firefox Add-ons</b></a> ·
  <a href="https://hermidata.beetlebeast.eu/"><b>Website</b></a> ·
  <a href="docs/privacy-policy.md">Privacy policy</a>
</p>

<p align="center">
  <img src="docs/images/save.png" alt="Save a chapter from the popup: the title and chapter are filled in from the page" width="800">
</p>

## Contents

- [Install](#install)
- [Getting started](#getting-started)
- [Features](#features)
- [Library sync](#library-sync)
- [Google Sheets (optional)](#google-sheets-optional)
- [Settings](#settings)
- [Data and privacy](#data-and-privacy)
- [Known issues](#known-issues)
- [Development](#development)
- [License](#license)

---

## Install

| Browser | Where |
| --- | --- |
| Chrome, Edge, Brave and other Chromium-based browsers | [Chrome Web Store](https://chromewebstore.google.com/detail/hermidata/pdamdoiakmlbfeaiiebcjbpcmhhejfhg) |
| Firefox 142 or newer | [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/hermidata/) |

No account is needed. To build it yourself, see [Development](#development).

---

## Getting started

1. Open a chapter or episode you want to track.
2. Click the Hermidata icon (or press `Alt+Shift+H`). Hermidata fills in the title and chapter from the page.
3. Adjust the type, status, tags, or notes if needed, and click **Save**.

The first time you open the popup after installing, Hermidata offers a short guide to it. It uses made-up data, so nothing is saved. You can start it again later with **Settings → Extension Behavior → Show the guide again**.

The entry goes to your local library, and to browser bookmarks or Google Sheets if you turned those on in Settings. Next time you open that title, the toolbar icon shows whether you are on a new chapter or the one you saved.

To follow new chapters, open the popup's **RSS** tab on the title's site and use **Subscribe** to link its feed.

---

## Features

### Save in one click

- Title and chapter detection from the URL, page title, and common patterns (`Chapter 12`, `ch.4`, `Episode 3`)
- Title trimming that strips site names, junk keywords, and separator noise
- Choose the content type, reading status, tags, and notes before saving
- Save a link from the right-click menu without opening it
- Duplicate detection by title and chapter, with a warning about newer entries
- The toolbar icon shows whether the current page is not tracked, tracked on a different chapter, or tracked on this chapter
- Optionally create a matching browser bookmark, in a folder structure you choose

### Library

<p align="center">
  <img src="docs/images/library.png" alt="The Library: every title you follow as a grid of covers, with search and filters" width="800">
</p>

- Browse, search, filter, sort, and merge entries, in a grid of covers or a list
- Add alternative titles, genres, ratings, covers, and other details
- Link related titles (such as main story, sequel, side story, or re-run)
- Import entries from your existing browser bookmarks

### Markers for every read-through

<p align="center">
  <img src="docs/images/markers.png" alt="A title page with several markers, related titles and notes" width="800">
</p>

Each entry has at least one marker. A marker is a named progress point with its own:

- Chapter and URL
- Label (for example "First read" or "Re-read 2024") and colour
- Reading status and notes
- Full chapter history

Add a new marker to re-read a series without losing where you were the first time. Each title's Overview page shows its details, markers, and related titles.

### Reading List

<p align="center">
  <img src="docs/images/reading-list.png" alt="The Reading List, ranked by new releases and your own priorities" width="800">
</p>

- Titles with unread chapters are listed automatically, grouped into new today, high-priority backlog, earlier releases, and backlog
- Pin titles, give them a priority from 1 to 10, or dismiss one until its next release
- Titles you have caught up on, finished, or dropped leave the list on their own
- Search, filter by priority, and add titles from your library

### New chapters from RSS

<p align="center">
  <img src="docs/images/new-chapters.png" alt="The popup in RSS mode, listing titles with new chapters from their feeds" width="800">
</p>

- Subscribe to a site's RSS feed and link it to a tracked entry
- Feeds are checked in the background every 30 minutes to 6 hours (hourly by default), on browser startup, and with **Manual sync**
- Unread chapters show as a count on the toolbar icon, with optional browser notifications (short or detailed)
- Search, sort, and filter by type, reading status, series status, source, tags, date, and more
- Fuzzy title matching with alternative titles
- Optional lookup of alternative titles on AniList and MangaUpdates, and MangaUpdates release feeds (both off by default)
- Element picker: point at the part of a page that lists a title's alternative titles, and Hermidata remembers it for that site

### Tags

- Autocomplete from your existing tags
- Create tags and manage their colours in Settings
- Use tags when searching and filtering

### Dark or light

<p align="center">
  <img src="docs/images/themes.png" alt="The Library in dark mode and the Reading List in light mode" width="800">
</p>

### Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Alt+Shift+H` | Open Hermidata (the popup in classic mode) |
| `Alt+Shift+F` | Open the popup in RSS mode |
| `Alt+Shift+S` | Save your progress on the current page without opening the popup, for a title that is already in your library |
| `Alt+Shift+L` | Open the Library |

These are the defaults. Change or turn them off in the extension behavior settings.

---

## Library sync

Each device chooses where its library syncs, in **Settings → Account & Connection → Library sync**:

| Option | What it does |
| --- | --- |
| **This device only** (default) | No sync. Your library and settings stay on this device. |
| **Browser sync** | No setup. Uses your browser account's sync storage (about 100 KB). |
| **Your own server (WebDAV)** | Nextcloud, ownCloud, a NAS, rclone, or any WebDAV server. No size limit beyond your server's, and it works between Chrome and Firefox. |

- Entries, markers, tags, notes, and deletions are synced
- Edits to different entries on two devices are both kept; for the same entry, the most recent edit wins
- A connection test, and a choice to merge or take over the server's library when both already have one
- Optional end-to-end encryption (AES-256-GCM) with a passphrase and 5 one-time recovery keys, so the server or browser vendor stores only data it cannot read

See the **[library sync guide](docs/sync.md)** for server setup (including a one-line local test server), troubleshooting, and how it works.

---

## Google Sheets (optional)

Hermidata can also write each entry you save to a Google Sheet you own. It is off by default. To use it, create a spreadsheet, paste its URL in **Settings → Account & Connection**, and sign in with Google when asked.

Rows are appended or replaced according to the duplicate-handling settings, from row 2 of the sheet named in Settings (`Sheet1` by default):

| A | B | C | D | E | F | G | H |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Title | Type | Chapter | URL | Status | Date | Tags | Notes |

---

## Settings

- Default content types, statuses, tags, and notes for saved entries
- Your own content types, reading statuses, series statuses, and tag colours
- Where saves go: the local library, browser bookmarks, and/or Google Sheets
- Bookmark folders per content type and reading status
- Context menu, keyboard shortcuts, notifications, feed check interval, and RSS auto-subscription
- Library sync, encryption, and the Google account connection
- Light or dark mode
- Import and export, import from browser bookmarks, and **Delete all data**

---

## Data and privacy

Hermidata has no server of its own, no analytics, and no tracking. Your library is stored in your browser (IndexedDB), and data only leaves your device for the features you turn on:

- **Library sync:** off for new installs. With browser sync, your library goes to your browser account's sync storage. With WebDAV, it goes only to your server; the server's URL, username, and password are stored on that device only (unencrypted, in the extension's local storage) and are never synced. The synced file is readable unless you turn on end-to-end encryption. See [Security and privacy](docs/sync.md#security-and-privacy).
- **Google Sheets:** saved entries are sent to the spreadsheet you configure, through Google's OAuth sign-in and the Sheets API. Hermidata never sees your Google password.
- **RSS feeds:** feeds are downloaded from their own sites, which see your IP address like any visit. The content script looks for a feed on the pages you open, using the page's links first.
- **Title lookup (off by default):** sends an entry's title, or text you type into the lookup box, to AniList (`graphql.anilist.co`) and MangaUpdates (`api.mangaupdates.com`). Nothing else from your library is sent.
- **MangaUpdates covers:** with "Follow new chapters on MangaUpdates" on, a title without a cover gets one from `cdn.mangaupdates.com`, which receives your IP address when the image loads.

Read the full [privacy policy](docs/privacy-policy.md) and [terms of service](docs/terms-of-service.md).

<details>
<summary><b>Permissions</b></summary>

| Permission | Reason |
| --- | --- |
| `bookmarks` | Create and manage browser bookmarks |
| `tabs` | Read current tab URL and title |
| `activeTab` | Access the active tab when you open Hermidata, even if you have restricted the extension's site access |
| `cookies` | Firefox only (the Chrome package leaves it out): read Firefox's cookie-store ID to open links in the same container in a new tab, and to keep Hermidata's own pages out of containers |
| `storage` | Persist settings and cache |
| `identity` | Google OAuth authentication (Sheets sync only) |
| `contextMenus` | Right-click save option |
| `notifications` | New chapter alerts |
| `scripting` | Content script injection |
| `declarativeNetRequestWithHostAccess` | Remove the extension `Origin` header from Hermidata's own requests to the MangaUpdates API, which refuses requests that carry one (alt-title lookup and MangaUpdates release feeds only) |
| `alarms` | Check RSS feeds for new chapters on your chosen interval, and your WebDAV server for library changes every 5 minutes (WebDAV sync only) |
| `host_permissions` | `*://*/*` for page detection, RSS feeds, MangaUpdates and your WebDAV server, plus `https://*.googleapis.com/*` for Sheets sync. There are no optional host permissions: if you have restricted site access, Hermidata asks for the one WebDAV server you enter when you test or save it (WebDAV sync only) |

</details>

---

## Known issues

- **RSS:** automatic feed matching may not recognize every alternative title. Add alternative titles to the entry, or link the feed manually if it is matched incorrectly.

Found something else? [Open an issue](https://github.com/BeetleBeast/Hermidata/issues).

---

## Development

### Running from source

```bash
git clone https://github.com/BeetleBeast/Hermidata.git
cd Hermidata
npm install
npm run build
```

The build writes generated files to `dist/`, and the root `manifest.json` refers to those files. Load the project root folder as an unpacked extension (Chromium) or a temporary add-on (Firefox).

### Commands

```bash
npm run dev             # watch mode - rebuilds on save, with source maps
npm run build           # production build - minified, no source maps
npm run package         # production build, then zip it into Zip-Files/ (a Firefox zip and a -chrome zip)
npm run package:source  # zip the committed sources (git archive) for store review
npm run typecheck       # type-check without building
npm test -- --run       # run unit tests once (Vitest)
npm run bench           # run the Vitest benchmarks in tests/bench once
npm run sync:server     # local WebDAV server for trying sync (needs rclone), see docs/sync.md
```

`npm test` runs Vitest in its default watch mode; use `npm test -- --run` for a single test run. Only `npm run dev` output includes source maps. Background features are initialized from `scripts/background/background.ts`.

### Project structure

```text
pages/          Extension popup, Settings, Library, Overview, and Reading List pages
scripts/
  background/   Background tasks, bookmarks, RSS feeds, and Google Sheets
  content/      Page detection and content-script features
  library/      Library and entry-detail page behavior
  popup/        Save form and popup behavior
  reading-list/ Reading List page behavior
  rss/          RSS viewer
  settings/     Settings page behavior
  shared/       Shared constants, types, storage, migrations, and utilities
assets/         Icons and stylesheets
tests/          Vitest tests, grouped by area (background, popup, rss, library, reading-list, sync, shared)
docs/           Documentation and the website (library sync, privacy policy, terms of service)
tools/          Release packaging scripts (`npm run package`, `npm run package:source`)
dist/           Generated build output (created by `npm run build`)
```

### Google OAuth for your own build

Only needed to work on Google Sheets sync with a build whose redirect URL is not registered for the bundled OAuth client.

1. Go to [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials).
2. Create an **OAuth 2.0 Client ID** (type: Web application).
3. Add the redirect URI for your extension:
   - Chrome: `https://<your-extension-id>.chromiumapp.org/`
   - Firefox: `https://<your-extension-id>.extensions.allizom.org/`
4. Enable the **Google Sheets API** in your project.
5. Set the OAuth client ID in `manifest.json` under `oauth2.client_id`.

### Building from source (for store reviewers)

The extension's JavaScript is bundled and minified by Vite. To reproduce the submitted package from the source zip (or a checkout of the matching tag), use Node.js 22.14.0 and npm 10.9.2 (the versions used for releases; any OS), and run from the root of the extracted source:

```bash
npm ci
npm run build      # writes the bundled extension to dist/
npm run package    # builds again, then writes both zips to Zip-Files/
```

The build makes no network requests beyond `npm ci`, and gives byte-identical `dist/` output and zips on every run. Each zip holds `manifest.json`, `LICENSE`, `dist/` (built from `scripts/` and `pages/`), and `assets/icon/`. It has no source maps, tests, or TypeScript sources. `npm run package:source` makes the source zip from the committed files with `git archive` (it leaves out `graphify-out/`, the generated code graph).

---

## License

MIT, see [LICENSE](LICENSE).
