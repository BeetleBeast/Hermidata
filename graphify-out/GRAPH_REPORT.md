# Graph Report - Hermidata  (2026-12-03)

## Corpus Check
- 278 files · ~198,618 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 3)

## Summary
- 2986 nodes · 8652 edges · 144 communities (119 shown, 25 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 295 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `36eeae6f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Content Script Feed Detection
- MangaUpdates Feed Linker
- ColorPicker
- Data Model Versions V1-V3
- altTitleLookup.ts
- Hermidata Model Core
- Google Auth and Sheets
- libraryCrypto.ts
- Manifest Config
- HermidataSync
- Page Entry Points
- Chapter Detection
- Sync Settings Handlers
- Reading List Controller
- IndexedDB Layer
- package.json
- Past.ts
- BookmarkController
- Library Item Matching
- Hermidata Service
- RSS Notifications
- RssSortSelection.test.ts
- RssLoad.test.ts
- Migrations V3-V11
- fixtures.ts
- Keyboard Shortcuts
- HermidataMigration
- Feed Parsing
- Reading List Ranking
- Shared Constants
- StatusAndReleaseDateFilters.test.ts
- Sync Backend Config
- ConsoleMessage
- Settings Schema Versions
- Reading Queue
- Popup Hermidata Controller
- Reading List Rendering
- BuildRSSController
- Accessibility.ts
- mangaUpdatesFeedLinker.ts
- CI Workflow
- in/main.ts
- WebDAV Backend
- StorageId.test.ts
- HermidataSelector.ts
- Related Works Linking
- Browser Sync Backend
- makeNovel
- BookmarkFolderPicker.test.ts
- Hermidata
- Title Trimming and Regex
- Novel Status Calculator
- TypeScript Config
- Overview Page Docs
- FilterMatching.test.ts
- Tag Autocomplete
- Sync Test Devices
- EventListenerRobustness.test.ts
- Messaging and Element Builder
- Past Hermidata Tests
- Storage.ts
- AltLookupSave.test.ts
- Sync Docs Concepts
- RSS Mode Switching
- Confirm Dialogs
- Settings Migration
- rssCache.ts
- Bookmark Title Format
- Search Autocomplete Tests
- Settings Page Docs
- Bookmark Writing
- openLink
- Library Page Docs
- PR Flow Workflow
- README Overview
- fuzzy.ts
- feeds.ts
- Listeners.ts
- Subscribe Preview
- defaultSettings
- bookmarks.ts
- Dual Range Slider
- Fake WebDAV Server
- MangaUpdatesFeedLinker.test.ts
- LibraryBuilder
- AutoSetAllHermidata
- Settings page (settings.html)
- Popup Page Docs
- readingList.ts
- RSS Load Tests
- Settings
- sync.ts
- Popup UI Docs
- background/messaging.ts
- sync.encryption.test.ts
- IDB Key Store
- Data & Privacy
- Encryption Tests
- BuildController
- classicLoading.test.ts
- bookmarkFolderRoot.test.ts
- Element Picker
- WebDAV server setup
- Settings Sections Docs
- details.ts
- ItemResolver.test.ts
- .GetLatestRssFeed
- Alarm Helpers
- Library sync (docs)
- Permissions
- migration/index.ts
- ImportsAndExports.test.ts
- Subscribable Hint Tests
- PR Templates
- BrowserCompat.ts
- Entry Details Docs
- Reading List Docs
- debugLog
- rss/controller.ts
- library/controller.ts
- LibraryLazyRender.test.ts
- package-source.mjs
- sync.backend.test.ts
- RssReloadListeners.test.ts
- ErrorMessage.ts
- MergeRobustness.test.ts
- syncSettings.ts
- Builder
- syncAlarms.ts
- FakeElement
- replaceBookmark
- scripts_library_build_filterlogic
- feedFetch.ts
- getChapterFromTitle
- sync.encryption.test.ts
- RssBuild
- .renderBody
- BookmarkImport.test.ts
- FakeIntersectionObserver
- subscribableHint.test.ts
- withViewTransition
- MemoryKeyStore

## God Nodes (most connected - your core abstractions)
1. `HermidataModel` - 186 edges
2. `Hermidata` - 158 edges
3. `logConsoleError()` - 125 edges
4. `vitest` - 117 edges
5. `HermidataMigration` - 68 edges
6. `HermidataSync` - 61 edges
7. `debugLog()` - 61 edges
8. `Settings` - 57 edges
9. `generateHermidataHash()` - 57 edges
10. `ReadingListController` - 49 edges

## Surprising Connections (you probably didn't know these)
- `WebDAV server setup` --semantically_similar_to--> `WebDAV sync (own server)`  [INFERRED] [semantically similar]
  docs/sync.md → README.md
- `Library encryption` --semantically_similar_to--> `End-to-end encryption (AES-256-GCM)`  [INFERRED] [semantically similar]
  docs/sync.md → README.md
- `openPage()` --calls--> `HermidataModel`  [EXTRACTED]
  tests/library/RelatedWorks.test.ts → scripts/shared/utils/HermidataSelector.ts
- `subscribeFor()` --calls--> `HermidataModel`  [EXTRACTED]
  tests/popup/subscribableFeed.test.ts → scripts/shared/utils/HermidataSelector.ts
- `savedKeys()` --indirect_call--> `saveHermidata()`  [INFERRED]
  tests/popup/updateChapterProgress.test.ts → scripts/shared/db/Storage.ts

## Import Cycles
- 2-file cycle: `scripts/shared/db/Storage.ts -> scripts/shared/migration/Settings.ts -> scripts/shared/db/Storage.ts`
- 2-file cycle: `scripts/background/bookmarks.ts -> scripts/background/fuzzy.ts -> scripts/background/bookmarks.ts`
- 2-file cycle: `scripts/background/bookmarks.ts -> scripts/background/tabs.ts -> scripts/background/bookmarks.ts`
- 2-file cycle: `scripts/shared/utils/HermidataSelector.ts -> scripts/shared/utils/StringOutput.ts -> scripts/shared/utils/HermidataSelector.ts`
- 2-file cycle: `scripts/popup/core/ItemResolver.ts -> scripts/popup/core/Past.ts -> scripts/popup/core/ItemResolver.ts`
- 2-file cycle: `scripts/popup/core/Past.ts -> scripts/shared/db/Storage.ts -> scripts/popup/core/Past.ts`
- 2-file cycle: `scripts/popup/core/Past.ts -> scripts/popup/core/save.ts -> scripts/popup/core/Past.ts`
- 2-file cycle: `scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/shared/db/db.ts`
- 3-file cycle: `scripts/popup/core/Past.ts -> scripts/popup/core/save.ts -> scripts/shared/db/Storage.ts -> scripts/popup/core/Past.ts`
- 3-file cycle: `scripts/shared/db/Storage.ts -> scripts/shared/utils/StringOutput.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/Storage.ts`
- 3-file cycle: `scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/db.ts`
- 3-file cycle: `scripts/shared/utils/AutoSetAllHermidata.ts -> scripts/shared/utils/StringOutput.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/utils/AutoSetAllHermidata.ts`
- 3-file cycle: `scripts/background/bookmarks.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/utils/AutoSetAllHermidata.ts -> scripts/background/bookmarks.ts`
- 3-file cycle: `scripts/shared/db/Storage.ts -> scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/shared/db/Storage.ts`
- 4-file cycle: `scripts/popup/core/Past.ts -> scripts/shared/db/Storage.ts -> scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/popup/core/Past.ts`
- 4-file cycle: `scripts/popup/core/Past.ts -> scripts/shared/utils/StringOutput.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/Storage.ts -> scripts/popup/core/Past.ts`
- 4-file cycle: `scripts/popup/core/ItemResolver.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/Storage.ts -> scripts/popup/core/Past.ts -> scripts/popup/core/ItemResolver.ts`
- 4-file cycle: `scripts/popup/core/Past.ts -> scripts/popup/core/save.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/Storage.ts -> scripts/popup/core/Past.ts`
- 4-file cycle: `scripts/shared/db/Storage.ts -> scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/Storage.ts`
- 4-file cycle: `scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/shared/utils/StringOutput.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/db.ts`

## Hyperedges (group relationships)
- **Library sync destination choices** — readme_browser_sync, readme_webdav_sync, readme_this_device_only [EXTRACTED 1.00]
- **Popup marker popovers (menu, manager, add marker)** — pages_popup_marker_menu, pages_popup_marker_manager, pages_popup_add_marker [EXTRACTED 1.00]
- **Library sync setup with encryption and merge choice** — pages_settings_library_sync, pages_settings_encryption, pages_settings_sync_choice_dialog, pages_settings_recovery_keys_dialog [EXTRACTED 1.00]
- **SyncBackend implementations** — docs_sync_browsersyncbackend, docs_sync_webdavbackend, docs_sync_localbackend, docs_sync_syncbackend_interface [EXTRACTED 1.00]
- **Library encryption flow** — docs_sync_encryption, scripts_shared_sync_librarycrypto, docs_sync_keystore, docs_sync_recovery_keys, docs_sync_hmenc1_envelope [EXTRACTED 1.00]
- **Bookmark saving and folder mapping flow** — pages_settings_save_target, pages_settings_bookmark_title_format, pages_settings_folder_mapping [INFERRED 0.75]

## Communities (144 total, 25 thin omitted)

### Community 1 - "MangaUpdates Feed Linker"
Cohesion: 0.11
Nodes (27): getRetryAfter(), linkItemNow(), readProgress(), runBatch(), storeProgress(), findMangaUpdatesSeriesId(), isMangaUpdatesFeedsEnabled(), isMangaUpdatesFeedUrl() (+19 more)

### Community 3 - "Data Model Versions V1-V3"
Cohesion: 0.04
Nodes (84): MATCH_MARGIN, MIN_MATCH_SCORE, getSeparateProminence(), allOlderHermidata, ChipListOptions, CommitChange, CommitOptions, CoverSource (+76 more)

### Community 4 - "altTitleLookup.ts"
Cohesion: 0.05
Nodes (71): allItems(), BACKFILL_ALARM, countBackfill(), initBackfillAlarm(), readState(), resumeBackfill(), runBackfillBatch(), runBatch() (+63 more)

### Community 5 - "Hermidata Model Core"
Cohesion: 0.07
Nodes (5): updateFeed(), InputArraySheetType, ValueAtPath, HermidataModel, createItem()

### Community 6 - "Google Auth and Sheets"
Cohesion: 0.08
Nodes (39): BackgroundStorageItems, clearToken(), getToken(), signIn(), shouldReplaceOrBlock(), isSheetArray(), returnExistingRowInfo(), apiFetch() (+31 more)

### Community 8 - "libraryCrypto.ts"
Cohesion: 0.11
Nodes (42): IdbKeyStore (keyStore.ts), assertHeader(), base32(), checkPassphrase(), createEncryption(), DEFAULT_PBKDF2_ITERATIONS, enc, ENVELOPE_PREFIX (+34 more)

### Community 9 - "Manifest Config"
Cohesion: 0.04
Nodes (48): action, default_icon, default_popup, author, background, scripts, service_worker, type (+40 more)

### Community 10 - "HermidataSync"
Cohesion: 0.10
Nodes (5): headerRev(), HermidataSync, EnvelopeHeader, PushOutcome, SyncBackend

### Community 11 - "Page Entry Points"
Cohesion: 0.16
Nodes (6): Controller, adoptStored(), dbAccess, OnlyPlainHermidata, applyLightMode(), initTheme()

### Community 12 - "Chapter Detection"
Cohesion: 0.10
Nodes (24): CHAPTER_KEYWORDS, ChapterResult, ChapterSource, convertCjkNumerals(), dedupeContainerTexts(), detectChapter(), drawIcon(), findChapterTokenIndex() (+16 more)

### Community 13 - "Sync Settings Handlers"
Cohesion: 0.09
Nodes (34): backendEnv(), compareEdits(), compareText(), decodePayload(), encodePayload(), getDeviceId(), gunzipB64(), gzipB64() (+26 more)

### Community 14 - "Reading List Controller"
Cohesion: 0.12
Nodes (5): plural(), ReadingListController, open(), requireElement(), resetCovers()

### Community 15 - "IndexedDB Layer"
Cohesion: 0.13
Nodes (35): dbDeleteImage(), dbGetAllImages(), dbGetImage(), dbSaveAllImages(), dbSaveImage(), dbUpdateImageKey(), deleteRawFeed(), exportAll() (+27 more)

### Community 16 - "package.json"
Cohesion: 0.06
Nodes (40): author, dependencies, fast-xml-parser@^5.11.1, idb@^8.0.3, @jaames/iro@^5.5.2, description, devDependencies, concurrently@^10.0.5 (+32 more)

### Community 17 - "Past.ts"
Cohesion: 0.15
Nodes (19): CalcDiffCache, detectAltTitleNeeded(), PastHermidata, filterRawFeeds(), findEntryByTitle(), getAllDomainFromHermidata(), getEntry(), getHermidataNotification() (+11 more)

### Community 19 - "Library Item Matching"
Cohesion: 0.15
Nodes (20): appendAltTitle(), createSeparateItem(), getPagePosition(), linkAsSameStory(), makeHermidata(), updateChapterProgress(), clearNotifications(), setCoverIfMissing() (+12 more)

### Community 20 - "Hermidata Service"
Cohesion: 0.06
Nodes (21): getMatchConfidence(), PastHermidataPromptOptions, HermidataService, SaveTargetExecutor, CurrentTab, AmbiguousItemError, NoPastFoundError, PartialSaveError (+13 more)

### Community 21 - "RSS Notifications"
Cohesion: 0.13
Nodes (26): createItemNotification(), createSummaryNotification(), itemNotificationText(), notificationType(), notifyNewReleases(), openAndClear(), summaryNotificationText(), FEEDS_SEEN_MIGRATION_FLAG (+18 more)

### Community 22 - "RssSortSelection.test.ts"
Cohesion: 0.20
Nodes (5): Filters, FakeRow, setup(), SortLogicUnderTest, SORTS

### Community 23 - "RssLoad.test.ts"
Cohesion: 0.25
Nodes (9): isChapterLinkedFeed(), removeChapterLinkedRawFeeds(), removeRawFeeds(), chapterLinkedFeed(), createSaved(), hashId, linkedFeed(), rawFeed() (+1 more)

### Community 24 - "Migrations V3-V11"
Cohesion: 0.09
Nodes (27): BookmarkV1, BookmarkV2, BookmarkV3, BookmarkV4, BookmarkV5, ChapterV3, ChapterV4V5, ChapterV7Plus (+19 more)

### Community 25 - "fixtures.ts"
Cohesion: 0.21
Nodes (20): store, altTitlesOf(), clearTitleCaches(), COVER_STEP_MS, feedItem(), itemAt(), LIBRARY_SIZES, LibraryOptions (+12 more)

### Community 26 - "Keyboard Shortcuts"
Cohesion: 0.10
Nodes (30): clearPendingSequence(), closeWindow(), completesSequence(), db, focusOnSearchBar(), getModeSwitcher(), isTyping(), loadShortcutSettings() (+22 more)

### Community 27 - "HermidataMigration"
Cohesion: 0.10
Nodes (12): HermidataMigration, FeedItemV1, FeedV1, RawFeedV1, Bookmark, Feed, RawFeed, HermidataMigrationConfiguration (+4 more)

### Community 28 - "Feed Parsing"
Cohesion: 0.19
Nodes (17): AtomFeedBody, AtomLink, authorOf(), categoriesOf(), entriesOf(), FeedItemRaw, getLatestToken(), imageOf() (+9 more)

### Community 29 - "Reading List Ranking"
Cohesion: 0.14
Nodes (27): bandCount(), getActiveStatus(), getPriorityBand(), priorityOf(), activePin(), byBacklog(), byRelease(), describe() (+19 more)

### Community 30 - "Shared Constants"
Cohesion: 0.16
Nodes (23): AllSorts, CONTENT_RATING, CONTENT_RATING_MAP, DEFAULT_NOVEL_STATUSES, DEFAULT_NOVEL_TYPES, DEFAULT_READ_STATUSES, DEFAULT_SORT, DEFAULT_TAG_COLOURS (+15 more)

### Community 31 - "StatusAndReleaseDateFilters.test.ts"
Cohesion: 0.22
Nodes (4): FakeNode, isShown(), Logic, makeLogic()

### Community 32 - "Sync Backend Config"
Cohesion: 0.11
Nodes (26): LocalBackend, switchSyncBackend(), BackendEnv, createBackend(), createWebDavBackend(), DEFAULT_SYNC_CONFIG, describeTarget(), isLocalOrPrivateHost() (+18 more)

### Community 33 - "ConsoleMessage"
Cohesion: 0.18
Nodes (10): cull(), isCooledDown(), runCull(), schedule(), scheduleCull(), cullRawFeeds(), ConsoleMessage, browser (+2 more)

### Community 34 - "Settings Schema Versions"
Cohesion: 0.13
Nodes (29): HermidataSchema, DefaultChoice_V5, FolderEntry, oldFolderMapping, oldSettingsV4, oldSettingsV5, oldSettingsV6, oldSettingsV7 (+21 more)

### Community 35 - "Reading Queue"
Cohesion: 0.21
Nodes (22): addToQueue(), clampPriority(), FINISHED_STATUSES, getQueue(), isQueueable(), isQueued(), moveInQueue(), normaliseQueue() (+14 more)

### Community 36 - "Popup Hermidata Controller"
Cohesion: 0.15
Nodes (3): capitalizeFirstLetterOfString(), HermidataController, reportSaveError()

### Community 37 - "Reading List Rendering"
Cohesion: 0.23
Nodes (26): buildAddRow(), buildCover(), buildGroupDivider(), buildHandle(), buildMenu(), buildMeta(), buildPickCard(), buildPriority() (+18 more)

### Community 39 - "Accessibility.ts"
Cohesion: 0.20
Nodes (6): InteractiveRole, makeButtonLike(), makeSortOption(), makeTriStateOption(), TRI_STATE_LABEL, wired

### Community 40 - "mangaUpdatesFeedLinker.ts"
Cohesion: 0.14
Nodes (17): addCover(), batchFailure(), clearAlarm(), ensureAlarm(), findCover(), idleProgress, initMangaUpdatesFeedAlarm(), isUnavailable() (+9 more)

### Community 41 - "CI Workflow"
Cohesion: 0.07
Nodes (26): runs-on, steps, timeout-minutes, concurrency, cancel-in-progress, group, jobs, check (+18 more)

### Community 42 - "in/main.ts"
Cohesion: 0.18
Nodes (14): setClassicLoading(), chooseItem(), createOption(), describeCandidate(), formatDate(), getHost(), setSubscribableHint(), db (+6 more)

### Community 43 - "WebDAV Backend"
Cohesion: 0.12
Nodes (11): basicAuth(), isHashVersion(), isStrong(), sha256Hex(), WebDavBackend, AlarmsLike, ConnectionTest, WebDavConfig (+3 more)

### Community 44 - "StorageId.test.ts"
Cohesion: 0.16
Nodes (16): HERMIDATA_VERSION, deleteHermidata(), putHermidata(), moveHermidata(), removeHermidata(), saveAllHermidata(), pushToSync(), removeFromSync() (+8 more)

### Community 45 - "HermidataSelector.ts"
Cohesion: 0.18
Nodes (18): isHermidataLatestVersion(), isHermidataV1(), isHermidataV10(), isHermidataV12(), isHermidataV2(), isHermidataV3(), isHermidataV4(), isHermidataV5() (+10 more)

### Community 46 - "Related Works Linking"
Cohesion: 0.27
Nodes (17): retargetLinks(), unlinkHermidata(), applyGroupRoles(), findRelatedGroup(), getRelatedWorks(), groupRoles(), hasRelatedWork(), mergeRelations() (+9 more)

### Community 47 - "Browser Sync Backend"
Cohesion: 0.12
Nodes (10): BrowserSyncBackend, bytesNeeded(), itemBytes(), Items, KEPT_KEYS, LEGACY_SHEET_URL_KEY, Meta, splitChunks() (+2 more)

### Community 48 - "makeNovel"
Cohesion: 0.08
Nodes (37): vitest, SYNC_STATUS_KEY, pair(), tie(), withNotes(), currentVersionOnly(), fromNewerBuild(), olderDeviceJoins() (+29 more)

### Community 49 - "BookmarkFolderPicker.test.ts"
Cohesion: 0.12
Nodes (8): BookmarkFolderNode, FakeElement, folder(), folders(), nameButton(), toggle(), visible(), withClass()

### Community 50 - "Hermidata"
Cohesion: 0.09
Nodes (6): deletedAfter(), SyncDeps, toKb(), Hermidata, SyncDeps, resolveTombstoneTtlDays()

### Community 51 - "Title Trimming and Regex"
Cohesion: 0.18
Nodes (7): TrimTitle, isChapterLike(), isSpecialMarker(), isSubTitle(), hasChapter(), isBareChapter(), stripChapter()

### Community 52 - "Novel Status Calculator"
Cohesion: 0.11
Nodes (23): AutoReadingListSettings, AutoSetStatusMode, AutoSetStatusSettings, LegacyAutoSetStatusSettings, AutoStatus, DEFAULT_STATUS_THRESHOLDS, evaluateStatus(), FALLBACK_STATUS_THRESHOLD (+15 more)

### Community 53 - "TypeScript Config"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, forceConsistentCasingInFileNames, lib, module, moduleDetection, moduleResolution (+13 more)

### Community 54 - "Overview Page Docs"
Cohesion: 0.12
Nodes (20): general/errors.css, general/prompts.css, general/theme.css, general/transitions.css, overview/base.css, overview/content.css, overview/editing.css, reading-list/base.css (+12 more)

### Community 55 - "FilterMatching.test.ts"
Cohesion: 0.22
Nodes (4): isShown(), Logic, makeItem(), makeLogic()

### Community 56 - "Tag Autocomplete"
Cohesion: 0.14
Nodes (8): seriesUrlSimilarity(), levenshteinDistance(), Colour, getRandomColor(), TagAutocomplete, TagName, TagsSystem, getAllTags()

### Community 58 - "EventListenerRobustness.test.ts"
Cohesion: 0.17
Nodes (4): createItem(), createStored(), Internals, page

### Community 60 - "Past Hermidata Tests"
Cohesion: 0.09
Nodes (16): createHermidata(), pageFor(), createEntry(), makeItem(), createCurrent(), createSaved(), manga, novel (+8 more)

### Community 61 - "Storage.ts"
Cohesion: 0.12
Nodes (20): getLastFilter(), getLastLibraryFilters(), getLastLibrarySortOption(), getLastSortOption(), isStorageCall(), readIdRedirects(), recordIdRedirect(), resolveIdRedirect() (+12 more)

### Community 62 - "AltLookupSave.test.ts"
Cohesion: 0.20
Nodes (6): LookupPatch, createPage(), createPanel(), element(), MATCH, mocks

### Community 63 - "Sync Docs Concepts"
Cohesion: 0.15
Nodes (15): Conflict resolution (most recent edit wins), Library encryption, HermidataSync engine, HMENC1 encrypted envelope, LibraryEncryption settings card, LibrarySync settings card, Per-device state (storage.local keys), Recovery keys (+7 more)

### Community 64 - "RSS Mode Switching"
Cohesion: 0.21
Nodes (4): RSS, setActiveModeButton(), RSSData, RssDOM

### Community 65 - "Confirm Dialogs"
Cohesion: 0.24
Nodes (14): activateOther(), activateSetup(), confirmMigrationPrompt(), createDialog(), customConfirm(), customPrompt(), deactivateOther(), deactivateSetup() (+6 more)

### Community 67 - "rssCache.ts"
Cohesion: 0.13
Nodes (22): findPaths(), getRssData(), handleGetAllPossiblePaths(), handleGetRSS(), handleInvalidateRSS(), handleRefreshRssBadge(), handleStorageCall(), initRssCache() (+14 more)

### Community 68 - "Bookmark Title Format"
Cohesion: 0.24
Nodes (14): BOOKMARK_TITLE_PLACEHOLDERS, bookmarkTitleValues(), escapeRegExp(), extractTitleFromFormattedBookmark(), formatBookmarkTitle(), isValidBookmarkTitleFormat(), missingBookmarkTitlePlaceholders(), parseBookmarkTitleFormat() (+6 more)

### Community 69 - "Search Autocomplete Tests"
Cohesion: 0.13
Nodes (5): FakeDocument, fakeDocument, FakeElement, searchInput, SearchWiring

### Community 70 - "Settings Page Docs"
Cohesion: 0.18
Nodes (14): Spreadsheet URL prompt, Account and Connection section, Auto-subscribe bookmarks with similarity threshold, Bookmark title format editor, Optional sync encryption card (passphrase, recovery keys), Extension Behavior section, Google Spreadsheet and account card, Keyboard shortcuts (browser-wide and popup) (+6 more)

### Community 71 - "Bookmark Writing"
Cohesion: 0.16
Nodes (20): onSettingsSaved(), ActiveWebTab, Command, getActiveWebTab(), initShortcuts(), isCommand(), notifyAmbiguous(), notifyNoPast() (+12 more)

### Community 72 - "openLink"
Cohesion: 0.24
Nodes (10): createTabForLocation(), openInSameContainer(), openInSpecificYPosition(), cleanup(), onRemoved(), onUpdated(), openLink(), assign (+2 more)

### Community 73 - "Library Page Docs"
Cohesion: 0.18
Nodes (13): general/buttons.css, library/base.css, library/feed.css, library/merge.css, library/merger.css, Library page (Library.html), Bulk open confirm prompt (customConfirm), Library entries container with view mode toggle (+5 more)

### Community 74 - "PR Flow Workflow"
Cohesion: 0.15
Nodes (12): runs-on, steps, HEAD_REF, jobs, check-source-branch, name, on, pull_request (+4 more)

### Community 75 - "README Overview"
Cohesion: 0.21
Nodes (13): Browser bookmark integration, Browser sync, Firefox permanent install via policies, Hermidata browser extension, Installation (packaged release), Library Sync, Local IndexedDB library, Marker System (+5 more)

### Community 76 - "fuzzy.ts"
Cohesion: 0.18
Nodes (13): findFolderPath(), findNestedFolder(), getBookmarkChildren(), getFolderRootId(), bestTitleSimilarity(), detectFuzzyBookmark(), fuzzyCache, getFolderPathsFromMapping() (+5 more)

### Community 77 - "feeds.ts"
Cohesion: 0.11
Nodes (27): looksLikeHtml(), tail, withFeedLock(), applyFeedExtras(), applyToItem(), checkFeedsForUpdates(), ensureRssAlarm(), fetchAllFeeds() (+19 more)

### Community 79 - "Subscribe Preview"
Cohesion: 0.17
Nodes (3): dialog(), FakeNode, nodesOf()

### Community 80 - "defaultSettings"
Cohesion: 0.32
Nodes (10): defaultSettings, countItems(), ImportError, importResultText(), isPlainObject(), looksLikeHermidata(), mergeSection(), parseHermidataImport() (+2 more)

### Community 81 - "bookmarks.ts"
Cohesion: 0.13
Nodes (22): countBookmarkRenames(), findBookmarksToRename(), findNodeByTitle(), FOLDER_ROOT_ID, getBookmarkFolderTree(), getCompleteTab(), getCurrentTab(), getHermidataColour() (+14 more)

### Community 83 - "Fake WebDAV Server"
Cohesion: 0.19
Nodes (7): FeedDetection, RawScrapedItem, RawScrappedFeed, resolveHref(), isDisconnected(), sendToBackground(), sendMessage

### Community 84 - "MangaUpdatesFeedLinker.test.ts"
Cohesion: 0.12
Nodes (13): MANGAUPDATES_ALARM, MANGAUPDATES_BATCH_SIZE, MANGAUPDATES_PROGRESS_KEY, MANGAUPDATES_RETRY_KEY, MAX_THROTTLE_STREAK, idle, LOG_LABEL, manyMatched() (+5 more)

### Community 86 - "AutoSetAllHermidata"
Cohesion: 0.12
Nodes (5): AutoSetAllHermidata, createItem(), folder, offered(), savedItem()

### Community 87 - "Settings page (settings.html)"
Cohesion: 0.20
Nodes (10): general/context-menu.css, general/dual-range-slider.css, general/loading.css, settings/base.css, settings/folder-mapping.css, settings/folder-mapping-layout.css, settings/import-and-actions.css, settings/sections.css (+2 more)

### Community 88 - "Popup Page Docs"
Cohesion: 0.18
Nodes (11): marker/add-marker-menu.css, marker/general.css, marker/main-menu.css, marker/manager-menu.css, popup/classic.css, popup/item-chooser.css, popup/rss-feed.css, Popup page (popup.html) (+3 more)

### Community 89 - "readingList.ts"
Cohesion: 0.18
Nodes (11): ReadingQueuePriorityBand, AutoRowOptions, GrabbedRow, PickActions, QueueFilters, QueueIconName, QueueProgress, ReadingGroup (+3 more)

### Community 90 - "RSS Load Tests"
Cohesion: 0.19
Nodes (8): PickedElementData, PICKER_PANEL_ID, dedupeContainerTexts(), getMultipleTitles(), isConcatenationOfOthers(), PickerFeedbackCallbacks, PickerFeedbackController, PickerFeedbackView

### Community 91 - "Settings"
Cohesion: 0.11
Nodes (13): handleBuildAndSaveRawFeeds(), Build, getGoogleSheetURL(), getSpreadsheetUrl(), migrateStandaloneSheetUrl(), setSpreadsheetUrl(), sheetUrlInput(), isValidGoogleSheetUrl() (+5 more)

### Community 92 - "sync.ts"
Cohesion: 0.13
Nodes (10): Capabilities, PassphraseSlot, PullOutcome, RecoverySlot, SyncClientMessage, SyncOwner, SyncStatus, TooBigResult (+2 more)

### Community 93 - "Popup UI Docs"
Cohesion: 0.22
Nodes (10): Markers card (search and sort), Add marker popover, Classic view (title, chapter, type, status, tags, notes), Marker manager popover, Marker menu popover, RSS link state indicator, RSS view (subscribe, notifications, entries, sync), Save and save as separate item actions (+2 more)

### Community 94 - "background/messaging.ts"
Cohesion: 0.17
Nodes (20): applyContextMenuSetting(), createContextMenu(), initContextMenus(), menuUpdate, refreshContextMenu(), getCurrentDate(), handleGetLastSync(), initInstalled() (+12 more)

### Community 95 - "sync.encryption.test.ts"
Cohesion: 0.10
Nodes (16): POLL_ALARM, pair(), AlarmListener, asFolder(), FakeAlarms, FakeDavOptions, FakeDavServer, LoggedRequest (+8 more)

### Community 96 - "IDB Key Store"
Cohesion: 0.20
Nodes (3): idb, IdbKeyStore, KeyStore

### Community 97 - "Data & Privacy"
Cohesion: 0.25
Nodes (8): Security and privacy, Notes for store listing and privacy policy, Data & Privacy, declarativeNetRequestWithHostAccess permission, Installation (Developer), Google OAuth setup, Google Sheets Sync (optional), MangaUpdates integration

### Community 98 - "Encryption Tests"
Cohesion: 0.15
Nodes (11): feedDetector, CancelPickingMessage, ChildInfo, ElementAttribute, ElementPickedMessage, ElementPickerCallbacks, NAVIGATION_KEYS, PickingCancelledMessage (+3 more)

### Community 100 - "classicLoading.test.ts"
Cohesion: 0.33
Nodes (3): fakeElement(), fields, main

### Community 101 - "bookmarkFolderRoot.test.ts"
Cohesion: 0.25
Nodes (3): bookmarksApi, Node, tree

### Community 102 - "Element Picker"
Cohesion: 0.17
Nodes (10): ElementPicker, handleStartPickingFlow(), pendingPicks, settlePick(), waitForPick(), RuntimeMessage, PickResultResponse, Listener (+2 more)

### Community 103 - "WebDAV server setup"
Cohesion: 0.29
Nodes (7): FakeDavServer test fake, sync.live.test.ts (real server test), Nextcloud / ownCloud setup, rclone local test server, Sync test suites, WebDAV server setup, Development commands

### Community 104 - "Settings Sections Docs"
Cohesion: 0.52
Nodes (7): Import from browser bookmarks section, Content Types and Statuses section, Default Bookmark Settings section (popup and context menu defaults), Folder Mapping section (root, aliases, custom rules, sub-folders), Import and Export section (backup, settings, entries, mapping, MAL, developer data), Settings sidebar navigation, Tag Management section (add, edit, merge)

### Community 105 - "details.ts"
Cohesion: 0.10
Nodes (8): Controller, ensureEntryExists(), getIdFromUrl(), handleNavigation(), createHermidata(), createEntry(), openPage(), settings

### Community 106 - "ItemResolver.test.ts"
Cohesion: 0.25
Nodes (4): getHost(), resolveItem(), scoreCandidate(), createItem()

### Community 108 - "Alarm Helpers"
Cohesion: 0.17
Nodes (9): EXCLUDE, files, INCLUDE, listFiles(), outDir, outFile, root, { version } (+1 more)

### Community 109 - "Library sync (docs)"
Cohesion: 0.40
Nodes (6): Browser sync (about 100 KB quota), Library sync (docs), LocalBackend, Switching a device over (merge or use copy), This device only (local backend), Troubleshooting

### Community 110 - "Permissions"
Cohesion: 0.40
Nodes (6): alarms permission, cookies permission, optional_host_permissions, Permissions, RSS Feed Tracking, WebDAV sync (own server)

### Community 111 - "migration/index.ts"
Cohesion: 0.19
Nodes (14): getAllRawFeeds(), migrateFromChromeStorage(), migrateHermidataToLatest(), putAllHermidata(), readAllHermidata(), readAllRawFeeds(), getAllRawFeeds(), getRawFeedByTitle() (+6 more)

### Community 112 - "ImportsAndExports.test.ts"
Cohesion: 0.17
Nodes (5): FakeFileReader, Handlers, item(), readers, state

### Community 113 - "Subscribable Hint Tests"
Cohesion: 0.35
Nodes (3): Toast, dismiss(), onKeyDown()

### Community 114 - "PR Templates"
Cohesion: 0.40
Nodes (5): Pull Request Template, Testing section (typecheck, vitest, tests added), Included pull requests section, Other changes section (direct commits to release branch), Release PR Template

### Community 115 - "BrowserCompat.ts"
Cohesion: 0.14
Nodes (6): allowMangaUpdatesRequests(), browserApi, g, page(), browser, dnr

### Community 116 - "Entry Details Docs"
Cohesion: 0.50
Nodes (4): Alternative titles (Also known as) with online lookup, Cover image changer and crop dialog, Entry details hero (cover, title, properties), Alt title lookup and MangaUpdates feeds settings

### Community 117 - "Reading List Docs"
Cohesion: 0.50
Nodes (4): Add titles dialog (priority and position), Reading list header (auto badge, reload, pick, add), Pick for me dialog, Auto reading list ranking setting

### Community 118 - "debugLog"
Cohesion: 0.19
Nodes (15): detectFuzzyHermidata(), getAllHermidata(), checkSyncQuota(), getMaxByteCount(), getMaxByteCountPerItem(), getMaxItemsCount(), kbCounter(), consoleLabel() (+7 more)

### Community 119 - "rss/controller.ts"
Cohesion: 0.10
Nodes (9): makeUnmatchedFeeds(), store, SubscribeInternals, library, linked, rawFeeds, store, subscribeFor() (+1 more)

### Community 122 - "LibraryLazyRender.test.ts"
Cohesion: 0.23
Nodes (11): getLibraryViewMode(), setLibraryViewMode(), coversOf(), coverStep(), stubLibraryPage(), drawFirstScreen(), coversLoaded(), drawLibrary() (+3 more)

### Community 123 - "package-source.mjs"
Cohesion: 0.20
Nodes (6): dirty, EXCLUDE, outDir, outFile, root, { version }

### Community 125 - "RssReloadListeners.test.ts"
Cohesion: 0.14
Nodes (5): FakeButton, page, pressManualSync(), FakeElement, page

### Community 126 - "ErrorMessage.ts"
Cohesion: 0.17
Nodes (12): getCurrentTab(), showNotice(), notifySyncLocked(), notifySyncNearlyFull(), notifySyncTooBig(), sync, ConsoleLevel, ErrorElements (+4 more)

### Community 128 - "syncSettings.ts"
Cohesion: 0.22
Nodes (13): handleRefreshSync(), handleSetSyncBackend(), handleSetSyncEncryption(), handleSyncLocalChange(), handleSyncRecordDelete(), Respond, pushLocalChange(), recordLocalDelete() (+5 more)

### Community 130 - "syncAlarms.ts"
Cohesion: 0.17
Nodes (11): Adding a backend, Backend contract (read/write/watch), BrowserSyncBackend, ETag / If-Match conditional writes, Sync types (SyncBackend, RemoteBlob, WriteResult, SyncBackendConfig), SyncBackend interface, Test connection, WebDavBackend (+3 more)

### Community 132 - "replaceBookmark"
Cohesion: 0.36
Nodes (8): addBookmark(), createBookmark(), createMissingFolders(), createNestedFolders(), moveBookmark(), replaceBookmark(), writeToBookmarks(), saveNovel()

### Community 134 - "feedFetch.ts"
Cohesion: 0.42
Nodes (5): fetchFeedText(), fetchWithRetry(), fetchWithTimeout(), rateLimitWait(), retryAfterMs()

### Community 135 - "getChapterFromTitle"
Cohesion: 0.31
Nodes (5): getCurrentTabInfo(), toCurrentTab(), extractChapterFromFeedItemTitle(), getChapterFromTitle(), env

### Community 136 - "sync.encryption.test.ts"
Cohesion: 0.22
Nodes (5): Device, FAST, puts(), turnOn(), unlock()

### Community 138 - ".renderBody"
Cohesion: 0.29
Nodes (4): optionsFor(), describeRow(), startOfDay(), RankedRow

### Community 141 - "subscribableHint.test.ts"
Cohesion: 0.33
Nodes (3): button, dot, fakeElement()

## Knowledge Gaps
- **64 isolated node(s):** `FakeDavServer test fake`, `Nextcloud / ownCloud setup`, `Browser sync (about 100 KB quota)`, `Troubleshooting`, `cookies permission` (+59 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 794 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **25 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `makeNovel` to `syncSettings.ts`, `MangaUpdates Feed Linker`, `Data Model Versions V1-V3`, `altTitleLookup.ts`, `scripts_library_build_filterlogic`, `Google Auth and Sheets`, `feedFetch.ts`, `getChapterFromTitle`, `libraryCrypto.ts`, `sync.encryption.test.ts`, `BookmarkImport.test.ts`, `Chapter Detection`, `subscribableHint.test.ts`, `withViewTransition`, `package.json`, `Past.ts`, `Library Item Matching`, `Hermidata Service`, `RSS Notifications`, `RssSortSelection.test.ts`, `RssLoad.test.ts`, `fixtures.ts`, `Keyboard Shortcuts`, `Reading List Ranking`, `StatusAndReleaseDateFilters.test.ts`, `Sync Backend Config`, `ConsoleMessage`, `Reading Queue`, `mangaUpdatesFeedLinker.ts`, `WebDAV Backend`, `StorageId.test.ts`, `Related Works Linking`, `BookmarkFolderPicker.test.ts`, `Novel Status Calculator`, `FilterMatching.test.ts`, `EventListenerRobustness.test.ts`, `Past Hermidata Tests`, `AltLookupSave.test.ts`, `Settings Migration`, `rssCache.ts`, `Bookmark Title Format`, `Search Autocomplete Tests`, `openLink`, `fuzzy.ts`, `feeds.ts`, `Listeners.ts`, `Subscribe Preview`, `defaultSettings`, `Fake WebDAV Server`, `MangaUpdatesFeedLinker.test.ts`, `AutoSetAllHermidata`, `Settings`, `sync.encryption.test.ts`, `classicLoading.test.ts`, `bookmarkFolderRoot.test.ts`, `Element Picker`, `details.ts`, `ItemResolver.test.ts`, `migration/index.ts`, `ImportsAndExports.test.ts`, `BrowserCompat.ts`, `rss/controller.ts`, `library/controller.ts`, `LibraryLazyRender.test.ts`, `package-source.mjs`, `sync.backend.test.ts`, `RssReloadListeners.test.ts`, `MergeRobustness.test.ts`?**
  _High betweenness centrality (0.125) - this node is a cross-community bridge._
- **What connects `FakeDavServer test fake`, `Nextcloud / ownCloud setup`, `Browser sync (about 100 KB quota)` to the rest of the system?**
  _64 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `MangaUpdates Feed Linker` be split into smaller, more focused modules?**
  _Cohesion score 0.10588235294117647 - nodes in this community are weakly interconnected._
- **Why does `HermidataModel` connect `Hermidata Model Core` to `MangaUpdates Feed Linker`, `Data Model Versions V1-V3`, `replaceBookmark`, `altTitleLookup.ts`, `Google Auth and Sheets`, `RssBuild`, `Chapter Detection`, `IndexedDB Layer`, `Past.ts`, `BookmarkController`, `Library Item Matching`, `Hermidata Service`, `RssLoad.test.ts`, `fixtures.ts`, `Keyboard Shortcuts`, `HermidataMigration`, `Reading List Ranking`, `Shared Constants`, `StatusAndReleaseDateFilters.test.ts`, `Settings Schema Versions`, `Reading Queue`, `Popup Hermidata Controller`, `Reading List Rendering`, `BuildRSSController`, `in/main.ts`, `StorageId.test.ts`, `HermidataSelector.ts`, `Related Works Linking`, `Hermidata`, `Novel Status Calculator`, `FilterMatching.test.ts`, `EventListenerRobustness.test.ts`, `Past Hermidata Tests`, `AltLookupSave.test.ts`, `Confirm Dialogs`, `rssCache.ts`, `Bookmark Title Format`, `Bookmark Writing`, `fuzzy.ts`, `defaultSettings`, `bookmarks.ts`, `MangaUpdatesFeedLinker.test.ts`, `AutoSetAllHermidata`, `readingList.ts`, `background/messaging.ts`, `bookmarkFolderRoot.test.ts`, `Element Picker`, `details.ts`, `ItemResolver.test.ts`, `.GetLatestRssFeed`, `ImportsAndExports.test.ts`, `debugLog`, `rss/controller.ts`, `library/controller.ts`, `LibraryLazyRender.test.ts`?**
  _High betweenness centrality (0.099) - this node is a cross-community bridge._
- **Should `Data Model Versions V1-V3` be split into smaller, more focused modules?**
  _Cohesion score 0.04067321178120617 - nodes in this community are weakly interconnected._
- **Why does `Hermidata` connect `Hermidata` to `MangaUpdates Feed Linker`, `Data Model Versions V1-V3`, `altTitleLookup.ts`, `Hermidata Model Core`, `RssBuild`, `.renderBody`, `Page Entry Points`, `HermidataSync`, `Sync Settings Handlers`, `Reading List Controller`, `IndexedDB Layer`, `Past.ts`, `Library Item Matching`, `Hermidata Service`, `RSS Notifications`, `RssLoad.test.ts`, `Migrations V3-V11`, `fixtures.ts`, `HermidataMigration`, `Reading List Ranking`, `Shared Constants`, `StatusAndReleaseDateFilters.test.ts`, `ConsoleMessage`, `Settings Schema Versions`, `Reading Queue`, `Popup Hermidata Controller`, `Reading List Rendering`, `BuildRSSController`, `in/main.ts`, `StorageId.test.ts`, `HermidataSelector.ts`, `Related Works Linking`, `makeNovel`, `Novel Status Calculator`, `FilterMatching.test.ts`, `EventListenerRobustness.test.ts`, `Past Hermidata Tests`, `AltLookupSave.test.ts`, `rssCache.ts`, `fuzzy.ts`, `defaultSettings`, `LibraryBuilder`, `AutoSetAllHermidata`, `readingList.ts`, `Settings`, `sync.ts`, `sync.encryption.test.ts`, `Element Picker`, `details.ts`, `ItemResolver.test.ts`, `migration/index.ts`, `ImportsAndExports.test.ts`, `rss/controller.ts`, `library/controller.ts`, `LibraryLazyRender.test.ts`, `MergeRobustness.test.ts`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **Should `altTitleLookup.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.050915211445402904 - nodes in this community are weakly interconnected._