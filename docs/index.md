# Hermidata

Hermidata is a free, open-source browser extension for Chrome (and other Chromium-based browsers) and Firefox. It
tracks your reading and watching progress for web novels, manga, anime and other serialized content, chapter by
chapter.

## Install

Search for **Hermidata** in your browser's extension store:

- **Chrome, Edge, Brave and other Chromium-based browsers:** Chrome Web Store
- **Firefox 121 or newer:** Firefox Add-ons

<!-- TODO: turn the two store names into links once the listings are live (also in README.md). -->

## What it does

- **Save in one click.** Open a chapter and click the Hermidata icon. It detects the title and chapter from the
  page, so you only review and save.
- **Markers for every read-through.** Each title can have several markers, each with its own chapter, status,
  notes and chapter history.
- **Library and Reading List.** Search, filter, tag and merge your titles. The Reading List shows titles with
  unread chapters.
- **New chapters from RSS.** Link a site's feed to a title, and Hermidata checks it in the background and shows
  unread chapters on the toolbar icon.
- **Sync on your terms.** Keep your library on this device only (the default), sync it through your browser
  account, or sync it through your own WebDAV server, with optional end-to-end encryption.

## Google Sheets (optional)

Hermidata can also write each entry you save to a Google Sheet you own. This is off by default. When you turn it
on, you sign in with Google and paste the URL of your spreadsheet into Hermidata's settings. Hermidata then uses
the Google Sheets API to read that one spreadsheet (to find existing rows) and to add or update a row for each
entry you save: the title, type, chapter, page URL, reading status, date, tags and notes.

Hermidata only accesses the spreadsheet whose URL you entered. Your Google data is not sent to the developer or
anyone else, and is not used for advertising. See the [privacy policy](privacy-policy.md) for details.

## Your data

Your library is stored in your browser. Hermidata has no server of its own, no analytics and no tracking. Data
only leaves your device for the features you turn on, and only goes to the service each one uses.

- [Privacy policy](privacy-policy.md)
- [Terms of service](terms-of-service.md)
- [How library sync works](sync.md)

## Source code and support

- Source code: [github.com/BeetleBeast/Hermidata](https://github.com/BeetleBeast/Hermidata)
- Questions or problems: [open an issue](https://github.com/BeetleBeast/Hermidata/issues)
