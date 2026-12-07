# Hermidata

> Track your reading and watching progress across novels, manga, anime, and other serialized content. Your library is stored in your browser, can optionally sync between your devices, and can optionally be written to Google Sheets.

Hermidata is a browser extension for Chromium-based browsers and Firefox. It can detect a title and chapter from the current page, then save the entry to a local IndexedDB library. Entries can have multiple markers: named progress snapshots that let you track separate reading progress of the same title. Google Sheets sync is optional.

---

## Features

### Core

- Save the current page from the extension popup, with title and chapter detection where supported; review or edit the details before saving
- Choose content type, reading status, tags, and notes in the save form
- Optionally create a matching browser bookmark in a configurable folder structure
- Store your library locally in the browser with IndexedDB; no account is required
- Detect duplicates by title and chapter, warn about newer entries, and optionally replace older entries
- Use the context menu to save a link without opening it
- Import existing entries from browser bookmarks
- Browse, search, filter, sort, and merge entries in the Library
- Add and edit title information, including alternative titles, genres, ratings, and other metadata

### Reading List

- Open the Reading List from the Library to see what to read next
- Titles you are viewing that have unread chapters are listed automatically, grouped into new today, high-priority backlog, earlier releases, and backlog
- Pin titles to keep them in the list, give titles a priority from 1 to 10, and dismiss a title until its next release
- Titles you have caught up on, finished, or dropped leave the list automatically
- Search, filter by priority, and add titles from your library

### Marker System

Each entry has at least one marker. A marker stores:

- The current chapter and URL
- A label (e.g. "First read", "Re-read 2024")
- Reading status for that read-through
- Extra notes for yourself
- A colour to easily recognize your preferred marker
- Full chapter history

You can create multiple markers per entry, making it easy to track separate reading progress for the same title of the same novel and remember exactly where you left off each time.

### RSS Feed Tracking

- Subscribe to RSS feeds and link them to tracked entries
- Background feed checks for new chapters every 30 minutes to 6 hours (hourly by default), on browser startup, and from **Manual sync**
- Unread chapter count on the toolbar icon, plus optional browser notifications (short or detailed)
- An item counts as unread when its newest feed chapter is past the chapter you have read; opening it or clearing it from the notifications list dismisses it
- Feed viewer with search, sorting, and filters across titles, including titles without a linked feed
- Filters for type, reading status, series status, source, tags, date range, and more
- Smart title matching using fuzzy search and alternate title support

### Smart Detection

- Chapter number extracted from URL, page title, and common patterns (e.g. `Chapter 12`, `ch.4`, `Episode 3`)
- Title trimming: strips site names, junk keywords, and separator noise automatically
- Fuzzy bookmark and Hermidata matching to detect when you revisit a tracked page
- Icon changes to indicate whether the current page is already bookmarked

## Tags

- Tag autocomplete: start typing to match existing tags
- Create tags and manage their colours in Settings
- Tags are stored per entry and can be used when searching and filtering

## Library Sync

- Keep your library the same on several devices: entries, markers, tags, notes, and deletions
- **Browser sync**: no setup, uses your browser account's sync storage (about 100 KB)
- **Your own server (WebDAV)**: Nextcloud, ownCloud, a NAS, rclone, or any WebDAV server, with no size limit beyond your server's; works across different browsers
- **This device only** (default for new installs): no sync at all. Your library and your settings stay on this device
- Edits to different entries on two devices are both kept; for the same entry, the most recent edit wins
- Chosen per device in **Settings → Account & Connection → Library sync**, with a connection test and a choice to merge or take over the server's library when both already have one
- Optional end-to-end encryption (AES-256-GCM) with a passphrase and 5 one-time recovery keys, so the server or browser vendor stores only data it cannot read

See **[docs/sync.md](docs/sync.md)** for server setup (including a one-line local test server), troubleshooting, and how it works.

## Google Sheets Sync (optional)

- Write entries to a linked Google Spreadsheet using the Sheets API
- Append or replace rows according to the duplicate-handling settings
- Requires Google OAuth setup and a spreadsheet URL in Settings (see setup below)

### Settings

- Configure the Google Spreadsheet connection and extension behavior
- Set default content types, statuses, tags, and notes for saved entries
- Customize content types, reading statuses, series statuses, and tag colours
- Map content types and reading statuses to browser bookmark folders
- Choose whether saves go to the local library, browser bookmarks, and/or Google Sheets
- Configure context-menu behavior, keyboard shortcuts, notifications, and RSS auto-subscription
- Import and export settings, and import entries from browser bookmarks
- Toggle light mode and manage Google account authentication
- Choose where this device syncs its library (browser sync, a WebDAV server, or this device only)

---

## How It Works

1. Open a tab with content you want to track
2. Click the extension icon. Hermidata attempts to detect the title and chapter from the page.
3. Review the form and adjust details such as content type, status, tags, or notes.
4. Click **Save**. The entry is saved to the destinations enabled in Settings (the local library is enabled by default; Google Sheets sync is optional).
5. If browser bookmark saving is enabled, Hermidata creates or updates a bookmark with the entry's progress details.

To track a new read-through of an existing entry, open the entry and add a new marker with a distinct label. Each marker maintains its own chapter history independently.

For RSS, open a title's page in the RSS viewer and use **Subscribe** to link a feed to a tracked entry. Feed checks run every hour by default; change the interval in the extension behavior settings. Depending on your notification setting, new chapters show a count on the toolbar icon (badge only), or also a browser notification (short or detailed). Opening an item from the notifications list clears it.

---

## Installation

You can install a packaged release manually without installing build tools. Download and extract the release ZIP, and keep its files together. The extension folder must contain `manifest.json` and the files referenced by it, including the built `dist/` files and `assets/`.

### Chromium-based browsers (Chrome, Edge, Brave)

1. Go to the [Releases](https://github.com/BeetleBeast/Hermidata/releases) page of this repository.
2. Download the latest `.zip` package from the assets, it contains:
   - `manifest.json`
   - `dist/` folder
   - `assets/` folder
   - `README.md`
3. Extract the `.zip` to a folder on your computer. Do not move or delete files inside the extracted extension folder.
4. Open your browser and navigate to the extensions page:
   - **Chrome**: `chrome://extensions`
   - **Edge**: `edge://extensions`
   - **Brave**: `brave://extensions`
5. Enable **Developer mode** (toggle in the top-right corner).
6. Click **Load unpacked** and select the extracted folder containing `manifest.json`.

The extension is now installed and ready to use.

### Firefox-based browsers

Firefox requires a different approach depending on how long you need the extension installed.

**Temporary install** (lost on restart):

1. Download and extract the release `.zip` package as described above.
2. Navigate to `about:debugging` in Firefox.
3. Click **This Firefox** in the left sidebar.
4. Click **Load Temporary Add-on…** and select the `manifest.json` file inside the extracted folder.

> The extension will be active until you close or restart Firefox.

**Permanent install via policies** (no signing or store required):

1. Download and extract the release `.zip` package to a permanent location on your computer (don't move it afterwards).
2. Find your browser's installation folder:
   - **Windows**: `C:\Program Files\YourBrowserName\`
   - **Linux**: `/opt/your-browser/`
   - **macOS**: `/Applications/YourBrowser.app/Contents/Resources/`
3. Inside that folder, create a `distribution/` folder if it doesn't exist yet.
4. Inside `distribution/`, create a file named `policies.json` with the following content, replacing the example path with the actual location of your extracted extension. Use forward slashes `/` even on Windows, and make sure the path starts with `file:///`.

   ```json
   {
     "policies": {
       "Extensions": {
         "Install": [
           "file:///C:/Users/your-permanent/location/Hermidata.zip"
         ]
       }
     }
   }
   ```

5. The extension will now load automatically on every start-up after a restart of your browser.

> This method works with any Firefox-based browser that supports the Enterprise Policy Engine. No signing or publishing is required.

The extension is now installed and ready to use.

## Installation (Developer)

### 1. Clone and build

```bash
git clone https://github.com/BeetleBeast/Hermidata.git
cd hermidata
npm install
npm run build
```

The build writes generated files to `dist/`. The root `manifest.json` refers to those files, so load the project root folder (the folder containing `manifest.json`) as an unpacked extension.

### 2. Load the extension

#### **Chrome / Edge / Opera**

1. Go to `chrome://extensions` (or the equivalent extensions page in Edge or Opera).
2. Enable **Developer Mode**.
3. Click **Load unpacked** and select the cloned project root folder.

#### **Firefox**

1. Go to `about:debugging`.
2. Click **This Firefox** → **Load Temporary Add-on**.
3. Select the root `manifest.json` file in the cloned project.

### 3. Set up Google OAuth

1. Go to [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials)
2. Create an **OAuth 2.0 Client ID** (type: Web application)
3. Add the redirect URI for your extension:
   - Chrome: `https://<your-extension-id>.chromiumapp.org/`
   - Firefox: `https://<your-extension-id>.extensions.allizom.org/`
4. Enable the **Google Sheets API** in your project
5. Configure the OAuth client ID in `manifest.json` under `oauth2.client_id` for your development setup.

### 4. Configure a Google Sheet

1. Create a new Google Spreadsheet
2. Open extension Settings and paste the spreadsheet URL
3. The extension uses `Sheet1!A2` onward with the following column layout:

| Colum A | Colum B | Colum C | Colum D | Colum E | Colum F | Colum G | Colum H |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Title | Type | Chapter | URL | Status | Date | Tags | Notes |

---

## Project Structure

```text
pages/       Extension popup, Settings, Library, Overview, and Reading List pages
scripts/
  background/ Background tasks, bookmarks, RSS feeds, and Google Sheets
  content/   Page detection and content-script features
  library/   Library and entry-detail page behavior
  popup/     Save form and popup behavior
  reading-list/ Reading List page behavior
  rss/       RSS viewer
  settings/  Settings page behavior
  shared/    Shared constants, types, storage, migrations, and utilities
assets/      Icons and stylesheets
tests/       Vitest tests, grouped by area (background, popup, rss, library, reading-list, sync, shared)
docs/        User and developer documentation (library sync)
tools/       Release packaging script (`npm run package`)
dist/        Generated build output (created by `npm run build`)
```

---

## Permissions

| Permission | Reason |
| --- | --- |
| `bookmarks` | Create and manage browser bookmarks |
| `tabs` | Read current tab URL and title |
| `activeTab` | Access the active tab when you open Hermidata, even if you have restricted the extension's site access |
| `cookies` | Read Firefox's cookie-store ID to open links in the same container in a new tab, and to keep Hermidata's own pages out of containers |
| `storage` | Persist settings and cache |
| `identity` | Google OAuth authentication (Sheets sync only) |
| `contextMenus` | Right-click save option |
| `notifications` | New chapter alerts |
| `scripting` | Content script injection |
| `declarativeNetRequestWithHostAccess` | Remove the extension `Origin` header from Hermidata's own requests to the MangaUpdates API, which refuses requests that carry one (alt-title lookup and MangaUpdates release feeds only) |
| `alarms` | Check RSS feeds for new chapters on your chosen interval, and your WebDAV server for library changes every 5 minutes (WebDAV sync only) |
| `host_permissions` | `*://*/*` for page detection, RSS feeds, MangaUpdates and your WebDAV server, plus `https://*.googleapis.com/*` for Sheets sync. There are no optional host permissions: if you have restricted site access, Hermidata asks for the one WebDAV server you enter when you test or save it (WebDAV sync only) |

---

## Development

```bash
npm run dev        # watch mode - rebuilds on save, with source maps
npm run build      # production build - minified, no source maps
npm run package    # production build, then zip it into Zip-Files/HermidataV<version>.zip
npm run package:source  # zip the committed sources (git archive) for store review
npm run typecheck  # type-check without building
npm test -- --run  # run unit tests once (Vitest)
npm run bench      # run the Vitest benchmarks in tests/bench once
npm run sync:server  # local WebDAV server for trying sync (needs rclone), see docs/sync.md
```

`npm test` runs Vitest in its default watch mode; use `npm test -- --run` for a single test run. Only `npm run dev` output includes source maps. Background features are initialized from `scripts/background/background.ts`.

### Releasing

1. Set the new version in `manifest.json`, and set the same version in `package.json`.
2. Run `npm run typecheck` and `npm test -- --run`.
3. Run `npm run package`. The zip in `Zip-Files/` contains `manifest.json`, `LICENSE`, `dist/`, and `assets/icon/`. For a Firefox (AMO) upload, also commit and run `npm run package:source` and upload `Zip-Files/HermidataV<version>-source.zip` as the source code.
4. Load the extracted zip in Chrome and Firefox and check that it works.
5. Open a pull request from `Development` into `main` using the release template (`?template=release.md`).
6. After it merges, create a GitHub release for the version and attach the zip.

### Building from source (for store reviewers)

The extension's JavaScript is bundled and minified by Vite. To reproduce the submitted package from the source zip
(or a checkout of the matching tag):

- Node.js 22.14.0 and npm 10.9.2 (the versions used for releases; any OS)
- From the root of the extracted source, run:

```bash
npm ci
npm run build      # writes the bundled extension to dist/
npm run package    # builds again, then writes Zip-Files/HermidataV<version>.zip
```

The build makes no network requests beyond `npm ci`, and gives byte-identical `dist/` output and zip on every run.
The zip holds `manifest.json`, `LICENSE`, `dist/` (built from `scripts/` and `pages/`), and `assets/icon/`. It has no
source maps, tests, or TypeScript sources. `npm run package:source` makes the source zip from the committed files with
`git archive` (it leaves out `graphify-out/`, the generated code graph).

---

## Known Issues

### RSS

- Automatic feed matching may not recognize every alternate title. Add alternative titles to the entry or link the feed manually if it is matched incorrectly.

---

## Data & Privacy

- Your library and settings are stored in your browser, including the library in IndexedDB.
- The extension declares access to all website hosts so its content script can detect page information; RSS feed checks also make requests to the feed's server.
- Google Sheets sync is optional. When enabled, Hermidata sends saved entry data to the spreadsheet you configure, using Google OAuth and the Sheets API.
- New installs do not sync. Library sync through your browser account's sync storage is something you turn on (installs that were already syncing keep it). If you choose "This device only", nothing is synced: your library and settings are never written to browser sync. If you configure a WebDAV server instead, your library is sent only to that server, and its URL, username, and password are stored on that device only (in the extension's local storage, unencrypted) and are never synced. The synced library file is compressed and readable unless you turn on the optional end-to-end encryption (passphrase plus 5 one-time recovery keys; the passphrase and keys never leave your devices). See [docs/sync.md](docs/sync.md#security-and-privacy).
- With "Follow new chapters on MangaUpdates" on, a title that has no cover image gets its cover from MangaUpdates: Hermidata stores the image address, so the library loads that image from `cdn.mangaupdates.com`, which receives your IP address like any server you load an image from.
- RSS feed URLs are fetched to check for updates. The feed server receives the normal network request information required to respond (such as your IP address).
- Authentication uses the browser's Google OAuth flow; Hermidata does not receive your Google password.

---

## License

MIT, see [LICENSE](LICENSE).
