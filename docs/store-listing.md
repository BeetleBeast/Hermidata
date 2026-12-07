# Hermidata store listing

Ready-to-paste text for the Chrome Web Store and Firefox Add-ons (AMO), plus the review forms and checklists.
Everything here matches the code as of version 0.29.0. Privacy policy: [privacy-policy.md](privacy-policy.md).

<!-- TODO: put the privacy policy URL (https://beetlebeast.github.io/Hermidata/privacy-policy.html) in both store dashboards. -->

---

## Short description

Paste into the Chrome Web Store "Summary" and the AMO "Summary". Both allow 132 characters.

```text
Track novels, manga and anime by chapter. Save pages in one click, get new chapters from RSS feeds, and sync your library.
```

**122 characters.**

---

## Long description

Paste into the Chrome Web Store "Description" and the AMO "Description".

```text
Hermidata keeps track of what you read and watch, chapter by chapter: web novels, manga, manhwa, anime and any other serialized content. Your library lives in your browser. No account is needed.

SAVE IN ONE CLICK
• Open a chapter and click the Hermidata icon. It detects the title and chapter from the page, so you only review and save.
• Pick the type, reading status, tags and notes. Defaults are set in Settings.
• Save a link without opening it from the right-click menu.
• The icon shows whether the page you're on is already in your library.
• Optionally create a matching browser bookmark, in folders you choose.

MARKERS FOR EVERY READ-THROUGH
• Each title can have several markers: named progress points with their own chapter, status, notes, colour and full chapter history. Re-read a series without losing where you were the first time.

LIBRARY AND READING LIST
• Search, filter, sort, tag and merge entries. Add alternative titles, genres, ratings and covers.
• The Reading List shows titles with unread chapters, grouped by what's new today and your backlog. Pin titles, set priorities and dismiss titles until their next release.
• Import your existing bookmarks. Export and import backups.

NEW CHAPTERS FROM RSS
• Subscribe to a site's RSS feed and link it to a title.
• Hermidata checks your feeds in the background (hourly by default, 30 minutes to 6 hours).
• See unread chapters as a count on the toolbar icon, with optional browser notifications.
• Optional: look up alternative titles on AniList and MangaUpdates, and follow MangaUpdates release feeds. Both are off until you turn them on.

SYNC ON YOUR TERMS
Choose per device where your library syncs:
• This device only (the default): nothing leaves your browser.
• Browser sync: no setup, through your Chrome or Firefox account.
• Your own WebDAV server: Nextcloud, ownCloud, a NAS or any WebDAV server, and it works between Chrome and Firefox.
• Optional end-to-end encryption (AES-256-GCM) with a passphrase and one-time recovery keys, so the server only stores data it can't read.
• Optional: write each saved entry to a Google Sheet you own.

PRIVACY
• No analytics, no tracking, no ads. Nothing is sent to the developer.
• Data only leaves your browser for the features you turn on, and only to the service that feature uses.
• Open source: https://github.com/BeetleBeast/Hermidata

Works on Chrome, Edge, Brave and other Chromium browsers, and on Firefox 121 or newer.

Privacy policy: https://beetlebeast.github.io/Hermidata/privacy-policy.html
```

---

## Single-purpose statement (Chrome Web Store)

```text
Hermidata tracks your reading and watching progress for serialized content such as web novels, manga and anime. Its features all serve that one purpose: saving the page and chapter you're on, keeping a library of tracked titles with their progress, telling you when a tracked title has a new chapter (through RSS feeds), and optionally syncing that library between your devices or to your own Google Sheet.
```

---

## Permission justifications

One entry per permission in `manifest.json`. Paste the text in quotes into the matching Chrome Web Store field.

| Permission | Justification | Code |
| --- | --- | --- |
| `contextMenus` | "Adds a 'Save to Hermidata' item to the right-click menu on links, so the user can save a chapter link without opening it. The user can turn it off in Settings." | `scripts/background/contextMenus.ts` |
| `bookmarks` | "When the user turns on bookmark saving, Hermidata creates, updates and moves a browser bookmark for each saved entry, in folders the user chooses. It also reads bookmarks to import them into the library and to show whether the current page is already bookmarked." | `scripts/background/bookmarks.ts`, `scripts/background/state.ts`, `scripts/background/rssCache.ts` |
| `activeTab` | "Lets the popup read the title and URL of the tab the user is on when they open Hermidata, so it can detect the title and chapter to save." | `scripts/popup/core/currentTab.ts` |
| `identity` | "Used only for the optional Google Sheets feature: it opens Google's sign-in page (launchWebAuthFlow) to get an access token for the spreadsheet the user entered." | `scripts/background/auth.ts` |
| `storage` | "Stores the user's settings, sync choice, Google access token and interface state. Settings sync between the user's browsers through storage.sync, and the library does too if the user picks browser sync." | `scripts/shared/db/Storage.ts`, `scripts/shared/sync/BrowserSyncBackend.ts`, `scripts/shared/sync/syncConfig.ts`, `scripts/background/auth.ts` |
| `tabs` | "Reads the active tab's title and URL to detect a title and chapter and to update the toolbar icon for already-saved pages. It also opens saved chapters and feed items in a new tab and updates the unread-chapter badge." | `scripts/background/tabs.ts`, `scripts/background/bookmarks.ts`, `scripts/background/rssNotify.ts`, `scripts/background/shortcuts.ts`, `scripts/popup/core/currentTab.ts` |
| `scripting` | "Runs two one-line functions in the user's tab: one reads the scroll position when saving, and one scrolls back to that position when the user reopens the saved chapter." | `scripts/popup/core/save.ts:51`, `scripts/shared/utils/StringOutput.ts:378` |
| `notifications` | "Shows a browser notification when a tracked title has a new chapter, if the user turns notifications on, and shows sync warnings (for example when browser sync storage is nearly full)." | `scripts/background/rssNotify.ts`, `scripts/background/notify.ts`, `scripts/shared/utils/ErrorMessage.ts` |
| `cookies` | "Used on Firefox only: when the user reopens a saved chapter, Hermidata opens it in the same Firefox container as the current tab by passing that tab's cookieStoreId to tabs.create. It also reopens its own pages outside a container, because a container has a separate extension database. Firefox requires the cookies permission for that. Hermidata never reads, writes or sends any cookies." | `scripts/shared/utils/StringOutput.ts:442`, `scripts/shared/utils/Container.ts` |
| `alarms` | "Schedules the background RSS feed check (hourly by default), WebDAV sync polling every 5 minutes and the optional MangaUpdates feed linking, so these keep running after the MV3 background worker sleeps." | `scripts/background/feeds.ts:73`, `scripts/shared/sync/syncAlarms.ts`, `scripts/background/mangaUpdatesFeedLinker.ts:70` |
| `declarativeNetRequestWithHostAccess` | "Adds one session rule that removes the Origin header from Hermidata's own requests to api.mangaupdates.com, because that API refuses requests carrying an extension Origin. The rule only matches requests the extension itself starts, and only that one domain. Web pages are never affected." | `scripts/background/mangaUpdatesRequests.ts` |
| Host `*://*/*` | "Needed to download RSS/Atom feeds from whatever sites the user follows, to fetch cover images from links the user gives, to follow a right-clicked link's redirects, to look up titles on AniList and MangaUpdates (optional), and to reach the user's own WebDAV server. Feeds and novels are hosted on thousands of different sites, so the list can't be fixed in advance." | `scripts/background/feedFetch.ts`, `scripts/background/contextMenus.ts:44`, `scripts/shared/lookup/sources.ts`, `scripts/shared/sync/WebDavBackend.ts`, `scripts/library/build/edit.ts:426` |
| Host `https://*.googleapis.com/*` | "Used by the optional Google Sheets feature to read and write the user's own spreadsheet through sheets.googleapis.com." | `scripts/background/sheets.ts` |
| Content script on `<all_urls>` | "Finds RSS/Atom feeds on the page the user is viewing, so the user can subscribe to a site's feed in one click. It reads the page's feed links. Only if there are none does it send up to four HEAD requests to the same site (/feed, /rss, /atom.xml, /rss.xml), without cookies. It also provides the element picker and save confirmations the user starts from the popup. It never sends page content anywhere." | `scripts/content/content.ts`, `scripts/content/feedDetection.ts:119`, `scripts/content/picker.ts`, `scripts/content/toast.ts` |

Notes for you:

- In Chrome, `cookieStoreId` doesn't exist, so `cookies` has no effect there. A Chrome reviewer may ask why it's
  requested. The justification above says it's for Firefox. <!-- TODO: decide whether to keep `cookies` in the Chrome build or drop it from a Chrome-only manifest. -->
- `activeTab` is mostly covered by `tabs` and the all-sites host permission. Reviewers sometimes flag that overlap.
- `scripting` has no host list of its own. It relies on the all-sites host permission.

---

## Remote code declaration

**Chrome Web Store, "Are you using remote code?": No.**

```text
No. All JavaScript is bundled into the extension package at build time (Vite). The extension contains no eval(), no new Function(), no importScripts() and no <script> tags that load code from another server. Network requests only fetch data (RSS/Atom XML, JSON from the Google Sheets, AniList and MangaUpdates APIs, the user's WebDAV sync file, and images), never code.
```

Checked with a search of `scripts/`, `pages/` and `public/` for `eval(`, `new Function`, `importScripts` and remote
`<script src=` tags. None were found.

---

## Data usage disclosures

### Chrome Web Store, "Privacy practices" tab

The data below is **handled** by the extension. None of it is sent to the developer. It only leaves the device for
features the user turns on, and goes to the service the user chose (their browser account's sync storage, their
WebDAV server, their Google Sheet, AniList or MangaUpdates).

<!-- TODO: decide how to fill the form. Chrome asks what you "collect". Hermidata never sends data to you, but Chrome counts data handled by the extension, so ticking the categories below is the conservative answer. -->

| Category | Tick? | Why |
| --- | --- | --- |
| Personally identifiable information | No | No name, email or address is asked for or read. |
| Health information | No | |
| Financial and payment information | No | |
| Authentication information | **Yes** | The WebDAV username and password, and the Google access token, are stored locally and sent only to the user's server and to Google. |
| Personal communications | No | |
| Location | No | |
| Web history | **Yes** | Saved entries contain the URLs and titles of pages the user saved, and the feed cache holds feeds found on pages they visited. Stored locally, synced only if the user turns sync on. |
| User activity | No | No clicks, keystrokes or browsing behaviour are monitored or recorded. |
| Website content | **Yes** | The extension reads the current page's title, URL, feed links and scroll position to save an entry. |

Certifications (tick all three):

- [x] I do not sell or transfer user data to third parties, apart from the approved use cases.
- [x] I do not use or transfer user data for purposes unrelated to my item's single purpose.
- [x] I do not use or transfer user data to determine creditworthiness or for lending purposes.

Privacy policy URL: https://beetlebeast.github.io/Hermidata/privacy-policy.html

### Firefox: `data_collection_permissions`

Mozilla counts data as "collected" when it's sent off the device to the developer or a third party. Hermidata
sends nothing to the developer and has no telemetry. What leaves the device goes to services the user picks
(Firefox Sync, their own WebDAV server, their Google Sheet), or to AniList and MangaUpdates for an optional lookup
that's off by default.

The other thread owns `manifest.json`. This is the matching note for it:

```json
"browser_specific_settings": {
    "gecko": {
        "data_collection_permissions": {
            "required": ["none"]
        }
    }
}
```

<!-- TODO: decide whether the optional title lookup (sends entry titles to AniList and MangaUpdates) and Google Sheets should be declared as optional collection, e.g. "optional": ["websiteContent"]. If so, the code would have to request that permission at runtime before turning those features on. It doesn't do that today. -->

AMO's listing form also asks whether the add-on collects data. Answer to match: no telemetry or data sent to the
developer, and link the privacy policy.

---

## Assets checklist

What's already in `assets/icon/`: `icon16.png` (16×16), `icon.png` (24×24), `icon48.png` (48×48),
`icon128.png` (128×128) and `icon.svg`.

### Chrome Web Store

- [x] Store icon, 128×128 PNG: `assets/icon/icon128.png`. Chrome recommends a 96×96 artwork with 16px of
      transparent padding, so check that it looks right on a light and a dark background.
- [ ] At least 1 screenshot (up to 5), **1280×800** or **640×400**, PNG or JPEG. Suggested: the popup save form on a
      novel page, the Library, the Reading List, the RSS view with unread chapters, and the Library sync settings.
- [ ] Small promo tile, **440×280**, PNG or JPEG (required).
- [ ] Optional: marquee promo tile, 1400×560.

### Firefox Add-ons (AMO)

- [x] Add-on icon: AMO takes it from the manifest icons, and `icon128.png` exists. AMO shows it at 64×64 and
      128×128.
- [ ] Screenshots: at least 1 is recommended, PNG or JPEG. AMO shows them at 1280×800 (aspect ratio 1.6), so the
      Chrome screenshots can be reused.

---

## Google OAuth verification checklist

The `https://www.googleapis.com/auth/spreadsheets` scope is a **sensitive** scope. Until the app is verified,
Google shows users an "unverified app" warning, and the app is limited to 100 users. Verification happens in
Google Cloud Console under **Google Auth Platform** (OAuth consent screen) for client
`10068474315-qegara9du372dg55gv3tur6keuegke4n`.

- [ ] **App name and logo** match the store listing (Hermidata, `icon128.png`, which Google wants at 120×120).
- [ ] **User support email** and **developer contact email**: `hermidata.support@gmail.com`.
- [ ] **App homepage URL**, on a domain you own and have verified, that describes the app and links to the
      privacy policy. Use `https://beetlebeast.github.io/Hermidata/`.
- [ ] **Privacy policy URL** (`https://beetlebeast.github.io/Hermidata/privacy-policy.html`), on the same verified domain, which must say how the app uses Google user data.
      [privacy-policy.md](privacy-policy.md) section 2.1 covers this.
- [ ] **Authorized domains**: the homepage/policy domain (e.g. `beetlebeast.github.io`), verified in Google Search
      Console.
- [ ] **Scope justification** (draft below).
- [ ] **Demo video** (YouTube, unlisted is fine). It should show the OAuth consent screen with the app name and
      scope, in English, then the app using the scope: enter a spreadsheet URL in Settings → Account & Connection,
      save an entry from the popup, and the row appearing in the Sheet. Show the browser's address bar with the
      extension's redirect URL, so Google can match the client ID.
- [ ] Consider whether `drive.file` (non-sensitive) could replace `spreadsheets`. It only gives access to files the
      app created or the user opened with it, so it wouldn't work with an existing sheet the user pastes a URL for.
      This is the usual follow-up question from Google, and the justification below answers it.

### Scope justification (draft)

```text
Hermidata is a browser extension that tracks a user's reading progress for web novels, manga and anime. Google Sheets saving is optional and off by default. When the user turns it on, they paste the URL of a spreadsheet they already own into the extension's settings. Each time they save an entry, Hermidata appends a row to that spreadsheet or updates the existing row for that title: title, type, chapter, page URL, reading status, date, tags and notes. To do that it must read the sheet's existing rows (to find duplicates and the row to update) and write to it, using the Sheets API.

We need https://www.googleapis.com/auth/spreadsheets because the spreadsheet is one the user created themselves, often before installing Hermidata. drive.file only covers files the app created or that the user opened through a Google picker, so it can't access a sheet identified by a pasted URL. Read-only scopes aren't enough because the feature writes rows.

Hermidata only accesses the one spreadsheet whose URL the user entered. The access token is kept in the extension's local storage on the user's device and is never sent anywhere except the Google Sheets API. No Google user data is sent to the developer or any other party, and none is used for advertising or any other purpose.
```

---

## Reviewer notes

Paste into the Chrome Web Store "Notes for reviewers" and the AMO "Notes to reviewer".

```text
Hermidata tracks reading progress for web novels, manga and anime. It has no server of its own and sends no data to the developer.

WHY ALL-SITES ACCESS
Serialized fiction and its RSS feeds are hosted on thousands of different sites, so the host list can't be fixed. All-sites access is used to download the RSS/Atom feeds the user follows, to follow a right-clicked link's redirects, to fetch cover images from links the user gives, and to reach the user's own WebDAV server if they set one up.

THE CONTENT SCRIPT ON <all_urls>
It looks for an RSS/Atom feed on the page so the user can subscribe in one click. First it reads the page's <link rel="alternate"> tags and feed links in the body, with no network request. Only if there are none, it sends up to four HEAD requests to the same site (/feed, /rss, /atom.xml, /rss.xml) with credentials: 'omit', and stops at the first feed it finds. A feed found this way is downloaded once by the background and cached locally. The script also hosts the element picker and save confirmations that the user starts from the popup. Page content is never sent anywhere.

OPTIONAL FEATURES THAT CONTACT OTHER SERVICES (all off by default)
- Google Sheets: writes saved entries to a spreadsheet the user owns (identity + sheets.googleapis.com).
- Library sync: browser sync storage, or the user's own WebDAV server, with optional end-to-end encryption.
- Alternative-title lookup and MangaUpdates release feeds: send an entry's title to graphql.anilist.co and api.mangaupdates.com. The declarativeNetRequest session rule only removes the Origin header from the extension's own requests to api.mangaupdates.com, which refuses extension origins.

HOW TO TEST
1. Load the extension: Chrome, chrome://extensions → Developer mode → Load unpacked → select the folder that contains manifest.json. Firefox, about:debugging → This Firefox → Load Temporary Add-on → select manifest.json. (Building from source: npm install, then npm run build, which writes dist/. The manifest at the project root points into dist/.)
2. Open a chapter page of any web novel or manga site.
3. Click the Hermidata toolbar icon (or press Alt+Shift+H). The title and chapter are filled in from the page. Click Save.
4. Open the Library (Alt+Shift+L) to see the entry. The toolbar icon changes on that page to show it's saved.
5. RSS: on a site with an RSS feed, open the popup's RSS view (Alt+Shift+F) and subscribe the entry to the feed.
6. Right-click a chapter link and choose "Save to Hermidata" to save it without opening it.
No account or login is needed for any of the above. Google Sheets and WebDAV sync are optional and need the reviewer's own Google account or WebDAV server.
```

<!-- TODO: if you submit a packaged zip rather than the source tree, adjust step 1 (the zip from tools/ may have its own layout). Also consider a short screen recording for reviewers. -->
