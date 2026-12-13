<p align="center">
  <img src="images/icon.png" alt="Hermidata icon" width="96">
</p>

<h1 align="center">Hermidata</h1>

<p align="center">
  A free, open-source browser extension that tracks your reading and watching progress for web novels, manga,
  anime and other serialized content, chapter by chapter.
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/hermidata/pdamdoiakmlbfeaiiebcjbpcmhhejfhg"><b>Get it for Chrome</b></a> ·
  <a href="https://addons.mozilla.org/firefox/addon/hermidata/"><b>Get it for Firefox</b></a>
</p>

<p align="center">
  <img src="images/save.png" alt="Save a chapter from the popup: the title and chapter are filled in from the page" width="800">
</p>

## Install

| Browser | Where |
| --- | --- |
| Chrome, Edge, Brave and other Chromium-based browsers | [Chrome Web Store](https://chromewebstore.google.com/detail/hermidata/pdamdoiakmlbfeaiiebcjbpcmhhejfhg) |
| Firefox 142 or newer | [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/hermidata/) |

No account is needed.

---

## What it does

### Save in one click

Open a chapter and click the Hermidata icon. It detects the title and chapter from the page, so you only review
and save. The toolbar icon then shows whether the page you're on is already in your library.

### Everything you follow, in one library

Search, filter, tag and merge your titles, and add covers, alternative titles, genres and ratings.

<p align="center">
  <img src="images/library.png" alt="The Library: every title you follow as a grid of covers, with search and filters" width="800">
</p>

### Every read-through, remembered

Each title can have several markers, each with its own chapter, status, notes and chapter history. Re-read a
series without losing where you were the first time.

<p align="center">
  <img src="images/markers.png" alt="A title page with several markers, related titles and notes" width="800">
</p>

### New chapters from RSS

Link a site's feed to a title, and Hermidata checks it in the background and shows unread chapters on the toolbar
icon.

<p align="center">
  <img src="images/new-chapters.png" alt="The popup in RSS mode, listing titles with new chapters from their feeds" width="800">
</p>

### Always know what to read next

The Reading List shows titles with unread chapters, ranked by new releases and your own priorities.

<p align="center">
  <img src="images/reading-list.png" alt="The Reading List, ranked by new releases and your own priorities" width="800">
</p>

### Dark or light

<p align="center">
  <img src="images/themes.png" alt="The Library in dark mode and the Reading List in light mode" width="800">
</p>

### Sync on your terms

Keep your library on this device only (the default), sync it through your browser account, or sync it through
your own WebDAV server, with optional end-to-end encryption. See [how library sync works](sync.md).

### Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Alt+Shift+H` | Open Hermidata |
| `Alt+Shift+F` | Open the RSS view |
| `Alt+Shift+L` | Open the Library |
| `Alt+Shift+S` | Save your progress on the current page |

---

## Google Sheets (optional)

Hermidata can also write each entry you save to a Google Sheet you own. This is off by default. When you turn it
on, you sign in with Google and paste the URL of your spreadsheet into Hermidata's settings. Hermidata then uses
the Google Sheets API to read that one spreadsheet (to find existing rows) and to add or update a row for each
entry you save: the title, type, chapter, page URL, reading status, date, tags and notes.

Hermidata only accesses the spreadsheet whose URL you entered. Your Google data is not sent to the developer or
anyone else, and is not used for advertising. See the [privacy policy](privacy-policy.md) for details.

---

## Your data

Your library is stored in your browser. Hermidata has no server of its own, no analytics and no tracking. Data
only leaves your device for the features you turn on, and only goes to the service each one uses.

- [Privacy policy](privacy-policy.md)
- [Terms of service](terms-of-service.md)
- [How library sync works](sync.md)

## Source code and support

- Source code: [github.com/BeetleBeast/Hermidata](https://github.com/BeetleBeast/Hermidata)
- Questions or problems: [open an issue](https://github.com/BeetleBeast/Hermidata/issues)
