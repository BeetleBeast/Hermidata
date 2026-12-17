# Hermidata privacy policy

**Effective date:** 2026-12-17

Hermidata is a browser extension for Chrome (and other Chromium-based browsers) and Firefox that tracks your
reading and watching progress across novels, manga, anime and other serialized content.

**Short version:** your library lives in your browser. Hermidata has no server of its own. It has no analytics or
telemetry and sends nothing to the developer. Data only leaves your device when you turn on a feature that needs
to: syncing, Google Sheets, RSS feeds, or title lookups. It then goes straight to the service that feature uses.

---

## 1. What Hermidata stores, and where

Everything below is stored inside your browser, in the extension's own storage. Websites cannot read it.

### Your library (IndexedDB)

The extension keeps an IndexedDB database named `Hermidata` with these parts:

| Part | What it holds |
| --- | --- |
| `hermidata` | Your library entries: title, alternative titles, type, statuses, chapter, page URL, markers (read-throughs) with their chapter history, tags, notes, ratings and other details you add |
| `feeds` | A cache of RSS/Atom feeds: the feed address, its site's domain, its title, image, newest item and when it was last fetched. It includes feeds found on pages you visit (see [section 2.5](#25-feed-detection-on-the-pages-you-visit)), not only the ones you subscribe to |
| `settings` | Your Hermidata settings |
| `images` | Cover images you choose or crop for an entry |

A second IndexedDB database holds the encryption key, but only when you turn on sync encryption. See
[section 3](#3-optional-end-to-end-encryption).

### `storage.local` (this device only, never synced)

- Your **sync choice** for this device. If you use a WebDAV server, its URL, **username and password** are stored
  here **unencrypted**, as most browser extensions store credentials. They are never synced and never included in
  exports. We recommend an app password that you can revoke.
- The **Google access token** and its expiry time, if you use Google Sheets (see below).
- Sync status and encryption bookkeeping (for example, the header of the newest synced copy).
- Interface state: your last filters, ID redirects after merges, your progress in the popup guide, and timestamps
  for background tasks.
- Your settings, if this device is set to **This device only**.

### `storage.sync` (your browser account's sync storage)

- **Your settings** are saved here unless the device is set to **This device only**. That includes the Google
  Spreadsheet URL and sheet name, if you entered them. Your browser vendor (Google for Chrome, Mozilla for Firefox)
  then syncs them between your signed-in browsers.
- **Your library**, as one compressed file split into chunks, but only if you choose **Browser sync** as the
  library sync option. If you turn on encryption, this copy is encrypted.

### The Google access token

If you save to Google Sheets, Hermidata signs you in with Google and gets a short-lived **access token** for
the Sheets API. The token and its expiry are stored in `storage.local` on this device. They are never synced or
exported. Hermidata does not ask Google for a refresh token. When the token expires, Hermidata asks you to sign in
again the next time it writes to a spreadsheet.

---

## 2. What leaves your device, and to whom

Hermidata only makes the network requests listed here.

### 2.1 Google (only if you turn on Google Sheets)

Google Sheets saving is **off by default**. When you turn it on and save an entry:

- **Sign-in:** Hermidata opens Google's sign-in page (`accounts.google.com`) through the browser's `identity` API
  and asks for the `https://www.googleapis.com/auth/spreadsheets` scope.
- **Sheets API:** Hermidata sends the entry's row (title, type, chapter, URL, reading status, date, tags, notes and
  the item's Hermidata id, in a hidden column) to `sheets.googleapis.com` and reads the spreadsheet you entered. It
  uses that to check for duplicates, find the sheet tab and update rows. "Link sheet rows" in Settings writes the ids
  of your library items into the rows they match. It only works with the spreadsheet whose URL you entered in Settings.

Google's own [privacy policy](https://policies.google.com/privacy) applies to that data.

Hermidata's use of information received from Google APIs adheres to the
[Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), including
the Limited Use requirements. Its use of user data also complies with the
[Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/), including the
Limited Use requirements.

### 2.2 Your own WebDAV server (only if you choose it)

If you choose **Your own server (WebDAV)** as the sync option, Hermidata sends your library to the one file URL you
entered, as one compressed file (encrypted if you turn on encryption). It sends your username and password with
each request. It talks to that server directly, with no third party in between. Hermidata only allows `https`,
except for `localhost` and private network addresses, where it shows a warning. Your browser may ask you to
allow access to that server first.

### 2.3 Browser sync (only if you choose it, plus your settings)

If you choose **Browser sync**, your library is stored in `storage.sync`. Your browser vendor carries it to your
other signed-in browsers under its own privacy terms. Unless a device is set to **This device only**, your
settings are synced this way too, whichever library sync option you picked.

**This device only** is the default for new installs. A device that already had a library before this option
existed keeps using browser sync until you change it.

### 2.4 RSS feeds you subscribe to

Hermidata downloads each feed you subscribe to from its own address, in the background. By default this happens
every hour; you can set 30 minutes to 6 hours. It also happens when the browser starts and when you click
**Manual sync**. These are ordinary web requests to the feed's website. That site sees your IP address and the
request, as with any visit.

### 2.5 Feed detection on the pages you visit

Hermidata's content script runs on every page you open. It looks for a feed on the page:

1. It reads the page's `<link rel="alternate">` feed links and feed links in the page body. **No network request.**
2. Only if it finds none, it sends up to four `HEAD` requests to that same website: `/feed`, `/rss`, `/atom.xml`
   and `/rss.xml`. These are sent **without cookies or other credentials** (`credentials: 'omit'`), and it stops
   at the first one that answers with a feed.
3. If a feed was found, the background downloads it once to read its title and newest item, and stores it in the
   local `feeds` cache. Nothing is sent anywhere else.

The page's content is not sent anywhere. Only the feed address and the page title go from the page to the
extension's background, inside your browser.

### 2.6 Title lookups: AniList and MangaUpdates (only if you turn them on)

**Alternative-title lookup** is **off by default**. When you turn it on, Hermidata sends **the title of an entry**
(or a link or text you type into the lookup box) to:

- **AniList** (`graphql.anilist.co`): a search by title, then the titles of the matched series by its ID.
- **MangaUpdates** (`api.mangaupdates.com`): a search by title, then the series' titles by its ID.

It does this for new entries, and once for existing entries in the background. Only the title or series ID is
sent, never your notes, tags, progress or anything else from your library.

**MangaUpdates release feeds** is a separate option, also **off by default**, that can only be on while the lookup
is on. When it's on, Hermidata asks MangaUpdates for the matched series' details (to find its cover image) and
downloads that series' release feed from `api.mangaupdates.com/v1/series/<id>/rss`. Requests to that API go out
without the browser's extension `Origin` header, because the API refuses requests that carry one. Nothing is
added in its place.

### 2.7 Images

- **Cover images** are loaded from wherever they're hosted: a link you type, a feed's image, or a MangaUpdates
  cover. When you set or crop a cover from a link, Hermidata downloads that image once and stores it in the local
  `images` store.
- **Notifications** for new chapters can show the feed's image. Your browser loads it from its own address.

### 2.8 Saving a link from the right-click menu

When you use **Save to Hermidata** on a link, Hermidata requests the linked page once, without cookies. It follows
redirects and reads only the page's title, to find out which title and chapter the link is for. It downloads no more
than the first part of the page, keeps nothing of it but the title and the final address, and saves the entry.

### 2.9 Nothing else

Hermidata has **no analytics, telemetry, crash reporting, ads or tracking**. It sends **nothing to the developer**,
and the developer runs no server that receives your data. The extension loads no remote code: all of its code ships
inside the extension package.

---

## 3. Optional end-to-end encryption

You can encrypt the synced copy of your library, for both Browser sync and WebDAV, so the server or your browser
vendor only stores data it cannot read. The library on each device stays unencrypted.

- Your library is encrypted with **AES-256-GCM**, using a random key and a fresh IV on every write, with the
  browser's built-in WebCrypto.
- That key is protected by your **passphrase** (at least 10 characters, PBKDF2-SHA256 with 600,000 iterations) and
  by **5 one-time recovery keys**, shown to you once.
- **The passphrase is never stored.** The unlocked key is kept per device in IndexedDB as a *non-extractable* key:
  it can be used on that device but can't be read back out.
- **Your settings are not encrypted** by this feature. They sync through your browser account as described above.
- If you lose the passphrase and every recovery key, nobody can read the synced copy, including the developer.
  Your devices keep their own library.

See [the library sync guide](sync.md#encryption-optional) for details.

---

## 4. What Hermidata does not collect

- No analytics, usage statistics or telemetry.
- No browsing history is collected or sent anywhere. Pages you save are stored in your own library, and feeds found
  on pages you visit are stored in the local feed cache. Both stay in your browser unless you turn on sync.
- No personal information is sent to the developer.
- Your data is not sold, rented or shared for advertising, and it's not used for anything unrelated to the
  extension's features.

---

## 5. Permissions

| Permission | What Hermidata uses it for |
| --- | --- |
| `contextMenus` | The "Save to Hermidata" item when you right-click a link |
| `bookmarks` | Creating bookmarks for saved entries (if you turn it on) and importing your bookmarks |
| `activeTab`, `tabs` | Reading the current tab's title and URL to save it, opening saved chapters, the toolbar badge |
| `scripting` | Reading your scroll position when saving, and scrolling back to it when you reopen the chapter |
| `identity` | Signing in to Google, only for Google Sheets saving |
| `storage` | Your settings, sync choice and sign-in details (see [section 1](#1-what-hermidata-stores-and-where)) |
| `notifications` | New-chapter notifications (if you turn them on) and sync warnings |
| `cookies` | Firefox only (not requested on Chrome): opening a saved page in the same container you're in, and keeping Hermidata's own pages out of containers. No cookies are read |
| `alarms` | Scheduling feed checks and sync in the background |
| `declarativeNetRequestWithHostAccess` | Removing the extension `Origin` header from its own MangaUpdates requests (see [section 2.6](#26-title-lookups-anilist-and-mangaupdates-only-if-you-turn-them-on)) |
| Access to all websites | Detecting feeds on the page you're on, downloading the feeds you follow, cover images, your WebDAV server |
| Access to `*.googleapis.com` | The Google Sheets API, only for Google Sheets saving |

---

## 6. Deleting your data

**On this device**

- **One entry:** delete it in the Library.
- **Everything:** use **Delete all data** under **Settings → Import & Export** (you confirm by typing `delete`).
  It erases your entries, feeds, images and settings, the WebDAV password, the Google token and any unlocked
  encryption keys from this device, and the copy in your browser's sync storage. The device is then set to
  **This device only**. Removing the extension also makes the browser delete its IndexedDB data and `storage.local`.
- Before deleting, you can export a backup under **Settings → Import & Export**.
- **Reset section** in Settings puts that section's settings back to their defaults. It doesn't delete library
  entries.

**Google**

- **Sign out** under **Settings → Account & Connection** removes the Google access token from this device. It does
  not revoke Hermidata's access at Google. To do that, remove Hermidata at
  [myaccount.google.com/permissions](https://myaccount.google.com/permissions).
- Rows already written to your spreadsheet are in your Google account. Delete them in Google Sheets.

**Synced copies**

- **WebDAV:** **Delete all data** doesn't touch your server. Delete the sync file there yourself. Then make sure
  the device is set to **This device only** (**Delete all data** does this) so it doesn't upload the file again.
- **Browser sync:** **Delete all data** also clears Hermidata's data from your browser account's sync storage. Other
  devices that still use browser sync can publish their own copy there again, so use it on each device. Switching
  to another sync option on its own doesn't delete the copy in browser sync.
- **Encrypted synced copy:** without the passphrase or a recovery key, nobody can read it. **Replace the synced
  copy** in the Encryption settings overwrites it with this device's library under a new passphrase.

---

## 7. Children

Hermidata is not directed at children and doesn't knowingly collect any personal information from anyone,
children included. Everything it stores stays in your own browser and the services you choose.

---

## 8. Changes to this policy

If Hermidata starts handling data differently, this page is updated before that version is released, and the
effective date at the top changes. The history of this file is public in the
[GitHub repository](https://github.com/BeetleBeast/Hermidata/commits/main/docs/privacy-policy.md).

---

## 9. Contact

Questions or concerns: open an issue at
[github.com/BeetleBeast/Hermidata/issues](https://github.com/BeetleBeast/Hermidata/issues), or email
[hermidata.support@gmail.com](mailto:hermidata.support@gmail.com).
