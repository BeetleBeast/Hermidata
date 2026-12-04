# Graph Report - Hermidata  (2026-12-04)

## Corpus Check
- 284 files · ~205,432 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 3)

## Summary
- 3058 nodes · 8733 edges · 153 communities (127 shown, 26 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 295 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5d8564e9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Content Script Feed Detection
- mangaUpdatesPace.ts
- ColorPicker
- Data Model Versions V1-V3
- altTitleBackfill.ts
- Hermidata Model Core
- Google Auth and Sheets
- libraryCrypto.ts
- commands
- HermidataSync
- Storage.ts
- Chapter Detection
- Sync Settings Handlers
- Reading List Controller
- IndexedDB Layer
- package.json
- PastHermidata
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
- vitest
- BookmarkFolderPicker.test.ts
- SyncDeps
- Title Trimming and Regex
- Novel Status Calculator
- TypeScript Config
- Overview Page Docs
- FilterMatching.test.ts
- Tag Autocomplete
- Sync Test Devices
- AltLookupSave.test.ts
- Messaging and Element Builder
- Past Hermidata Tests
- altTitleLookup.ts
- rss.ts
- Sync Docs Concepts
- getElement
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
- sync.status.test.ts
- LibraryBuilder
- AutoSetAllHermidata
- WebDavBackend.ts
- Popup Page Docs
- readingList.ts
- RSS Load Tests
- Build
- sync.ts
- Popup UI Docs
- debugLog
- FakeDavServer
- IDB Key Store
- sources.ts
- Encryption Tests
- BuildController
- classicLoading.test.ts
- FakeCloud
- Element Picker
- WebDAV server setup
- Settings Sections Docs
- details.ts
- Past.ts
- .GetLatestRssFeed
- Alarm Helpers
- Library sync (docs)
- Permissions
- Hermidata store listing
- ImportsAndExports.test.ts
- Subscribable Hint Tests
- PR Templates
- altTitles.ts
- Entry Details Docs
- Reading List Docs
- Log.ts
- mangaUpdatesFeeds.ts
- library/controller.ts
- Hermidata privacy policy
- package-source.mjs
- sync.backend.test.ts
- RssReloadListeners.test.ts
- manifest.json
- MergeRobustness.test.ts
- syncSettings.ts
- 2. What leaves your device, and to whom
- Hermidata terms of service
- default_icon
- .GetUrl
- scripts_library_build_filterlogic
- gecko
- BulkOpen.test.ts
- RssBuild
- .renderBody
- BookmarkImport.test.ts
- SettingsValues.ts
- subscribableHint.test.ts
- withViewTransition
- makeDevice
- _config.yml
- Hermidata
- LibraryEntryLinks.test.ts
- SaveNovelQueue.test.ts
- background
- icons
- SettingsMigration.test.ts
- oauth2
- options_ui

## God Nodes (most connected - your core abstractions)
1. `HermidataModel` - 186 edges
2. `Hermidata` - 159 edges
3. `logConsoleError()` - 125 edges
4. `vitest` - 117 edges
5. `HermidataMigration` - 68 edges
6. `HermidataSync` - 61 edges
7. `debugLog()` - 61 edges
8. `generateHermidataHash()` - 57 edges
9. `Settings` - 56 edges
10. `ReadingListController` - 49 edges

## Surprising Connections (you probably didn't know these)
- `Your library (IndexedDB)` --references--> `Hermidata`  [INFERRED]
  docs/privacy-policy.md → scripts/shared/types/popup.ts
- `WebDAV server setup` --semantically_similar_to--> `WebDAV sync (own server)`  [INFERRED] [semantically similar]
  docs/sync.md → README.md
- `Library encryption` --semantically_similar_to--> `End-to-end encryption (AES-256-GCM)`  [INFERRED] [semantically similar]
  docs/sync.md → README.md
- `savedKeys()` --indirect_call--> `saveHermidata()`  [INFERRED]
  tests/popup/updateChapterProgress.test.ts → scripts/shared/db/Storage.ts
- `openPage()` --calls--> `HermidataModel`  [EXTRACTED]
  tests/library/RelatedWorks.test.ts → scripts/shared/utils/HermidataSelector.ts

## Import Cycles
- 2-file cycle: `scripts/background/bookmarks.ts -> scripts/background/fuzzy.ts -> scripts/background/bookmarks.ts`
- 2-file cycle: `scripts/background/bookmarks.ts -> scripts/background/tabs.ts -> scripts/background/bookmarks.ts`
- 2-file cycle: `scripts/popup/core/ItemResolver.ts -> scripts/popup/core/Past.ts -> scripts/popup/core/ItemResolver.ts`
- 2-file cycle: `scripts/popup/core/Past.ts -> scripts/popup/core/save.ts -> scripts/popup/core/Past.ts`
- 2-file cycle: `scripts/popup/core/Past.ts -> scripts/shared/db/Storage.ts -> scripts/popup/core/Past.ts`
- 2-file cycle: `scripts/shared/db/Storage.ts -> scripts/shared/migration/Settings.ts -> scripts/shared/db/Storage.ts`
- 2-file cycle: `scripts/shared/utils/HermidataSelector.ts -> scripts/shared/utils/StringOutput.ts -> scripts/shared/utils/HermidataSelector.ts`
- 2-file cycle: `scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/shared/db/db.ts`
- 3-file cycle: `scripts/popup/core/Past.ts -> scripts/popup/core/save.ts -> scripts/shared/db/Storage.ts -> scripts/popup/core/Past.ts`
- 3-file cycle: `scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/db.ts`
- 3-file cycle: `scripts/shared/db/Storage.ts -> scripts/shared/utils/StringOutput.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/Storage.ts`
- 3-file cycle: `scripts/shared/utils/AutoSetAllHermidata.ts -> scripts/shared/utils/StringOutput.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/utils/AutoSetAllHermidata.ts`
- 3-file cycle: `scripts/background/bookmarks.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/utils/AutoSetAllHermidata.ts -> scripts/background/bookmarks.ts`
- 3-file cycle: `scripts/shared/db/Storage.ts -> scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/shared/db/Storage.ts`
- 4-file cycle: `scripts/popup/core/Past.ts -> scripts/shared/utils/StringOutput.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/Storage.ts -> scripts/popup/core/Past.ts`
- 4-file cycle: `scripts/popup/core/ItemResolver.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/Storage.ts -> scripts/popup/core/Past.ts -> scripts/popup/core/ItemResolver.ts`
- 4-file cycle: `scripts/popup/core/Past.ts -> scripts/popup/core/save.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/Storage.ts -> scripts/popup/core/Past.ts`
- 4-file cycle: `scripts/popup/core/Past.ts -> scripts/shared/db/Storage.ts -> scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/popup/core/Past.ts`
- 4-file cycle: `scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/shared/utils/StringOutput.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/db.ts`
- 4-file cycle: `scripts/popup/core/save.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/popup/core/save.ts`

## Hyperedges (group relationships)
- **Library sync destination choices** — readme_browser_sync, readme_webdav_sync, readme_this_device_only [EXTRACTED 1.00]
- **Popup marker popovers (menu, manager, add marker)** — pages_popup_marker_menu, pages_popup_marker_manager, pages_popup_add_marker [EXTRACTED 1.00]
- **Library sync setup with encryption and merge choice** — pages_settings_library_sync, pages_settings_encryption, pages_settings_sync_choice_dialog, pages_settings_recovery_keys_dialog [EXTRACTED 1.00]
- **SyncBackend implementations** — docs_sync_browsersyncbackend, docs_sync_webdavbackend, docs_sync_localbackend, docs_sync_syncbackend_interface [EXTRACTED 1.00]
- **Library encryption flow** — docs_sync_encryption, scripts_shared_sync_librarycrypto, docs_sync_keystore, docs_sync_recovery_keys, docs_sync_hmenc1_envelope [EXTRACTED 1.00]
- **Bookmark saving and folder mapping flow** — pages_settings_save_target, pages_settings_bookmark_title_format, pages_settings_folder_mapping [INFERRED 0.75]

## Communities (153 total, 26 thin omitted)

### Community 1 - "mangaUpdatesPace.ts"
Cohesion: 0.16
Nodes (17): fetchFeedText(), fetchWithRetry(), fetchWithTimeout(), rateLimitWait(), mangaUpdatesFeedLabel(), estimateRemainingMs(), formatDuration(), MANGAUPDATES_CYCLE_MS (+9 more)

### Community 3 - "Data Model Versions V1-V3"
Cohesion: 0.06
Nodes (60): getSeparateProminence(), allOlderHermidata, ChipListOptions, CommitChange, CommitOptions, CoverSource, MarkerSortKey, SaveState (+52 more)

### Community 4 - "altTitleBackfill.ts"
Cohesion: 0.15
Nodes (23): allItems(), BACKFILL_ALARM, countBackfill(), initBackfillAlarm(), readState(), resumeBackfill(), runBackfillBatch(), runBatch() (+15 more)

### Community 6 - "Google Auth and Sheets"
Cohesion: 0.08
Nodes (39): BackgroundStorageItems, clearToken(), getToken(), signIn(), shouldReplaceOrBlock(), isSheetArray(), returnExistingRowInfo(), apiFetch() (+31 more)

### Community 8 - "libraryCrypto.ts"
Cohesion: 0.11
Nodes (43): IdbKeyStore (keyStore.ts), assertHeader(), base32(), checkPassphrase(), createEncryption(), DEFAULT_PBKDF2_ITERATIONS, enc, ENVELOPE_PREFIX (+35 more)

### Community 9 - "commands"
Cohesion: 0.16
Nodes (15): commands, _execute_action, open-library, open-rss, save-hermidata, description, suggested_key, description (+7 more)

### Community 10 - "HermidataSync"
Cohesion: 0.10
Nodes (4): headerRev(), HermidataSync, EnvelopeHeader, PushOutcome

### Community 11 - "Storage.ts"
Cohesion: 0.08
Nodes (31): defaultSettings, adoptStored(), dbAccess, getGoogleSheetURL(), getLastFilter(), getLastLibraryFilters(), getLastLibrarySortOption(), getLastSortOption() (+23 more)

### Community 12 - "Chapter Detection"
Cohesion: 0.07
Nodes (38): getCurrentTabInfo(), toCurrentTab(), ICON_FLAG_COLOUR, ICON_FLAG_SHADE, ICON_IDLE_FLAG_COLOUR, ICON_LETTER_COLOUR, ICON_PATHS, ICON_STORE_VIEWBOX (+30 more)

### Community 13 - "Sync Settings Handlers"
Cohesion: 0.09
Nodes (35): backendEnv(), compareEdits(), compareText(), decodePayload(), deletedAfter(), encodePayload(), getDeviceId(), gunzipB64() (+27 more)

### Community 14 - "Reading List Controller"
Cohesion: 0.12
Nodes (6): plural(), ReadingListController, open(), requireElement(), resetCovers(), QueueFilters

### Community 15 - "IndexedDB Layer"
Cohesion: 0.08
Nodes (52): dbDeleteImage(), dbGetAllImages(), dbGetImage(), dbSaveAllImages(), dbSaveImage(), deleteRawFeed(), exportAll(), exportHermidataOnly() (+44 more)

### Community 16 - "package.json"
Cohesion: 0.06
Nodes (39): author, dependencies, fast-xml-parser@^5.11.1, @jaames/iro@^5.5.2, description, devDependencies, concurrently@^10.0.5, @types/chrome@^0.1.40 (+31 more)

### Community 17 - "PastHermidata"
Cohesion: 0.17
Nodes (9): getMatchConfidence(), detectAltTitleNeeded(), PastHermidata, findEntryByTitle(), AllHermidata, AmbiguousItemError, SaveFailedError, findAllByTitleOrAlt() (+1 more)

### Community 19 - "Library Item Matching"
Cohesion: 0.18
Nodes (17): appendAltTitle(), createSeparateItem(), getPagePosition(), linkAsSameStory(), makeHermidata(), updateChapterProgress(), linkHermidata(), generateHermidataHash() (+9 more)

### Community 20 - "Hermidata Service"
Cohesion: 0.08
Nodes (17): PastHermidataPromptOptions, HermidataService, SaveTargetExecutor, NoPastFoundError, PartialSaveError, UnsureMatchError, service(), createPage() (+9 more)

### Community 21 - "RSS Notifications"
Cohesion: 0.12
Nodes (29): createItemNotification(), createSummaryNotification(), initRssNotificationClicks(), itemNotificationText(), notificationType(), notifyNewReleases(), openAndClear(), summaryNotificationText() (+21 more)

### Community 22 - "RssSortSelection.test.ts"
Cohesion: 0.18
Nodes (5): Filters, FakeRow, setup(), SortLogicUnderTest, SORTS

### Community 23 - "RssLoad.test.ts"
Cohesion: 0.32
Nodes (6): chapterLinkedFeed(), createSaved(), hashId, linkedFeed(), rawFeed(), store

### Community 24 - "Migrations V3-V11"
Cohesion: 0.10
Nodes (28): DuplicationResult, BookmarkV1, BookmarkV2, BookmarkV3, BookmarkV4, BookmarkV5, ChapterV3, ChapterV4V5 (+20 more)

### Community 25 - "fixtures.ts"
Cohesion: 0.05
Nodes (41): store, altTitlesOf(), clearTitleCaches(), COVER_STEP_MS, coversOf(), coverStep(), FakeElement, FakeImage (+33 more)

### Community 26 - "Keyboard Shortcuts"
Cohesion: 0.11
Nodes (29): clearPendingSequence(), closeWindow(), completesSequence(), db, focusOnSearchBar(), getModeSwitcher(), isTyping(), loadShortcutSettings() (+21 more)

### Community 27 - "HermidataMigration"
Cohesion: 0.09
Nodes (13): HermidataMigration, AnyHermidataVersion, FeedItemV1, FeedV1, HermidataV11, HermidataV12, RawFeedV1, Feed (+5 more)

### Community 28 - "Feed Parsing"
Cohesion: 0.14
Nodes (26): looksLikeHtml(), applyToItem(), fetchAllFeeds(), AtomFeedBody, AtomLink, authorOf(), categoriesOf(), entriesOf() (+18 more)

### Community 29 - "Reading List Ranking"
Cohesion: 0.12
Nodes (26): bandCount(), getActiveStatus(), getPriorityBand(), priorityOf(), activePin(), byBacklog(), byRelease(), describe() (+18 more)

### Community 30 - "Shared Constants"
Cohesion: 0.19
Nodes (19): AllSorts, CONTENT_RATING, CONTENT_RATING_MAP, DEFAULT_NOVEL_STATUSES, DEFAULT_NOVEL_TYPES, DEFAULT_READ_STATUSES, DEFAULT_SORT, DEFAULT_TAG_COLOURS (+11 more)

### Community 31 - "StatusAndReleaseDateFilters.test.ts"
Cohesion: 0.13
Nodes (6): Builder, FakeNode, isShown(), Logic, makeItem(), makeLogic()

### Community 32 - "Sync Backend Config"
Cohesion: 0.08
Nodes (36): Adding a backend, Backend contract (read/write/watch), BrowserSyncBackend, ETag / If-Match conditional writes, LocalBackend, Sync types (SyncBackend, RemoteBlob, WriteResult, SyncBackendConfig), SyncBackend interface, Test connection (+28 more)

### Community 33 - "ConsoleMessage"
Cohesion: 0.24
Nodes (10): cull(), isCooledDown(), runCull(), schedule(), scheduleCull(), cullRawFeeds(), ConsoleMessage, browser (+2 more)

### Community 34 - "Settings Schema Versions"
Cohesion: 0.10
Nodes (35): HermidataSchema, DefaultChoice_V5, FolderEntry, oldFolderMapping, oldSettingsV4, oldSettingsV5, oldSettingsV6, oldSettingsV7 (+27 more)

### Community 35 - "Reading Queue"
Cohesion: 0.20
Nodes (23): addToQueue(), clampPriority(), FINISHED_STATUSES, getQueue(), isQueueable(), isQueued(), moveInQueue(), normaliseQueue() (+15 more)

### Community 36 - "Popup Hermidata Controller"
Cohesion: 0.16
Nodes (3): capitalizeFirstLetterOfString(), HermidataController, reportSaveError()

### Community 37 - "Reading List Rendering"
Cohesion: 0.23
Nodes (26): buildAddRow(), buildCover(), buildGroupDivider(), buildHandle(), buildMenu(), buildMeta(), buildPickCard(), buildPriority() (+18 more)

### Community 39 - "Accessibility.ts"
Cohesion: 0.16
Nodes (7): Bookmark, InteractiveRole, makeButtonLike(), makeSortOption(), makeTriStateOption(), TRI_STATE_LABEL, wired

### Community 40 - "mangaUpdatesFeedLinker.ts"
Cohesion: 0.07
Nodes (36): tail, withFeedLock(), addCover(), batchFailure(), clearAlarm(), ensureAlarm(), findCover(), getRetryAfter() (+28 more)

### Community 41 - "CI Workflow"
Cohesion: 0.07
Nodes (26): runs-on, steps, timeout-minutes, concurrency, cancel-in-progress, group, jobs, check (+18 more)

### Community 42 - "in/main.ts"
Cohesion: 0.27
Nodes (9): chooseItem(), createOption(), describeCandidate(), formatDate(), getHost(), db, startup(), startupPromise (+1 more)

### Community 43 - "WebDAV Backend"
Cohesion: 0.18
Nodes (5): isHashVersion(), isStrong(), WebDavBackend, AlarmsLike, ConnectionTest

### Community 44 - "StorageId.test.ts"
Cohesion: 0.13
Nodes (22): dbUpdateImageKey(), deleteHermidata(), putHermidata(), isStorageCall(), moveHermidata(), removeHermidata(), runStorageCall(), saveAllHermidata() (+14 more)

### Community 45 - "HermidataSelector.ts"
Cohesion: 0.31
Nodes (11): isHermidataV1(), isHermidataV10(), isHermidataV12(), isHermidataV2(), isHermidataV3(), isHermidataV4(), isHermidataV5(), isHermidataV6() (+3 more)

### Community 46 - "Related Works Linking"
Cohesion: 0.24
Nodes (19): getAllHermidata(), retargetLinks(), unlinkHermidata(), Relation, applyGroupRoles(), findRelatedGroup(), getRelatedWorks(), groupRoles() (+11 more)

### Community 47 - "Browser Sync Backend"
Cohesion: 0.11
Nodes (10): BrowserSyncBackend, bytesNeeded(), itemBytes(), Items, KEPT_KEYS, Meta, splitChunks(), RemoteBlob (+2 more)

### Community 48 - "vitest"
Cohesion: 0.11
Nodes (23): vitest, SYNC_STATUS_KEY, Device, FAST, unlock(), fromNewerBuild(), browser, freshClient() (+15 more)

### Community 49 - "BookmarkFolderPicker.test.ts"
Cohesion: 0.12
Nodes (8): BookmarkFolderNode, FakeElement, folder(), folders(), nameButton(), toggle(), visible(), withClass()

### Community 50 - "SyncDeps"
Cohesion: 0.16
Nodes (3): SyncDeps, toKb(), withLocalRssCache()

### Community 51 - "Title Trimming and Regex"
Cohesion: 0.18
Nodes (7): TrimTitle, isChapterLike(), isSpecialMarker(), isSubTitle(), hasChapter(), isBareChapter(), stripChapter()

### Community 52 - "Novel Status Calculator"
Cohesion: 0.14
Nodes (20): applyNovelStatusUpdates(), AutoStatus, DEFAULT_STATUS_THRESHOLDS, evaluateStatus(), FALLBACK_STATUS_THRESHOLD, LadderStatus, lastActivityAt(), STATUS_LADDER (+12 more)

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
Cohesion: 0.17
Nodes (4): getRandomColor(), TagAutocomplete, TagsSystem, getAllTags()

### Community 58 - "AltLookupSave.test.ts"
Cohesion: 0.07
Nodes (12): LookupPatch, createItem(), createPage(), createPanel(), element(), MATCH, mocks, createHermidata() (+4 more)

### Community 59 - "Messaging and Element Builder"
Cohesion: 0.15
Nodes (3): BuildElement, Message, Messaging

### Community 60 - "Past Hermidata Tests"
Cohesion: 0.12
Nodes (15): createHermidata(), pageFor(), createCurrent(), createSaved(), manga, novel, store, createItem() (+7 more)

### Community 61 - "altTitleLookup.ts"
Cohesion: 0.14
Nodes (25): lookUp(), applyPatch(), checkedNow(), findPatch(), lookupCandidate(), lookupManual(), ManualOutcome, patchFor() (+17 more)

### Community 62 - "rss.ts"
Cohesion: 0.08
Nodes (24): AllSortsType, CancelPickingMessage, ChildInfo, ElementAttribute, ElementPickedMessage, ExceptionSortsType, FilterClassName, FilterName (+16 more)

### Community 63 - "Sync Docs Concepts"
Cohesion: 0.15
Nodes (15): Conflict resolution (most recent edit wins), Library encryption, HermidataSync engine, HMENC1 encrypted envelope, LibraryEncryption settings card, LibrarySync settings card, Per-device state (storage.local keys), Recovery keys (+7 more)

### Community 64 - "getElement"
Cohesion: 0.16
Nodes (9): setClassicLoading(), getHermidataWithRssFromBackground(), RSS_CHANGED_EVENT, RSS, setActiveModeButton(), RSSData, RssDOM, getElement() (+1 more)

### Community 65 - "Confirm Dialogs"
Cohesion: 0.22
Nodes (15): activateOther(), activateSetup(), confirmMigrationPrompt(), createDialog(), customConfirm(), customPrompt(), deactivateOther(), deactivateSetup() (+7 more)

### Community 67 - "rssCache.ts"
Cohesion: 0.15
Nodes (26): checkFeedsForUpdates(), initFeedListeners(), settingsChanged(), runCheck(), refreshFeedViews(), findPaths(), getRssData(), handleGetAllPossiblePaths() (+18 more)

### Community 68 - "Bookmark Title Format"
Cohesion: 0.24
Nodes (14): DEFAULT_BOOKMARK_TITLE_FORMAT, BOOKMARK_TITLE_PLACEHOLDERS, escapeRegExp(), extractTitleFromFormattedBookmark(), formatBookmarkTitle(), isValidBookmarkTitleFormat(), missingBookmarkTitlePlaceholders(), parseBookmarkTitleFormat() (+6 more)

### Community 69 - "Search Autocomplete Tests"
Cohesion: 0.13
Nodes (5): FakeDocument, fakeDocument, FakeElement, searchInput, SearchWiring

### Community 70 - "Settings Page Docs"
Cohesion: 0.29
Nodes (8): Spreadsheet URL prompt, Account and Connection section, Optional sync encryption card (passphrase, recovery keys), Google Spreadsheet and account card, Library sync card (browser sync, WebDAV, local), Recovery keys dialog, Sync merge or adopt choice dialog, Deletion memory (tombstone TTL)

### Community 71 - "Bookmark Writing"
Cohesion: 0.15
Nodes (22): ActiveWebTab, Command, getActiveWebTab(), initShortcuts(), isCommand(), notifyAmbiguous(), notifyNoPast(), notifyPartialSave() (+14 more)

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
Cohesion: 0.16
Nodes (17): Browser bookmark integration, Browser sync, Data & Privacy, Installation (Developer), Firefox permanent install via policies, Google OAuth setup, Google Sheets Sync (optional), Hermidata browser extension (+9 more)

### Community 76 - "fuzzy.ts"
Cohesion: 0.13
Nodes (18): createBookmark(), createMissingFolders(), createNestedFolders(), findFolderPath(), findNestedFolder(), getBookmarkChildren(), getFolderRootId(), bestTitleSimilarity() (+10 more)

### Community 77 - "feeds.ts"
Cohesion: 0.11
Nodes (23): onSavedItemMatched(), applyFeedExtras(), ensureRssAlarm(), handleReloadRss(), initFeeds(), RSS_CHECK_ALARM, toRawFeed(), clearNotifications() (+15 more)

### Community 79 - "Subscribe Preview"
Cohesion: 0.17
Nodes (3): dialog(), FakeNode, nodesOf()

### Community 80 - "defaultSettings"
Cohesion: 0.39
Nodes (9): countItems(), ImportError, importResultText(), isPlainObject(), looksLikeHermidata(), mergeSection(), parseHermidataImport(), parseSettingsImport() (+1 more)

### Community 81 - "bookmarks.ts"
Cohesion: 0.10
Nodes (25): countBookmarkRenames(), findBookmarksToRename(), findNodeByTitle(), FOLDER_ROOT_ID, getBookmarkFolderTree(), getCompleteTab(), getCurrentTab(), getHermidataColour() (+17 more)

### Community 83 - "Fake WebDAV Server"
Cohesion: 0.19
Nodes (7): FeedDetection, RawScrapedItem, RawScrappedFeed, resolveHref(), isDisconnected(), sendToBackground(), sendMessage

### Community 84 - "sync.status.test.ts"
Cohesion: 0.17
Nodes (11): pair(), tie(), withNotes(), currentVersionOnly(), olderDeviceJoins(), remoteEntry(), Device, join() (+3 more)

### Community 86 - "AutoSetAllHermidata"
Cohesion: 0.09
Nodes (9): makeDefaultBookmark(), makeDefaultHermidata(), AutoSetAllHermidata, generateBookmarkId(), simpleHash(), createItem(), folder, offered() (+1 more)

### Community 87 - "WebDavBackend.ts"
Cohesion: 0.20
Nodes (9): basicAuth(), POLL_ALARM, sha256Hex(), WebDavConfig, ConflictError, WebDavError, base, device() (+1 more)

### Community 88 - "Popup Page Docs"
Cohesion: 0.10
Nodes (21): general/context-menu.css, general/dual-range-slider.css, general/loading.css, marker/add-marker-menu.css, marker/general.css, marker/main-menu.css, marker/manager-menu.css, popup/classic.css (+13 more)

### Community 89 - "readingList.ts"
Cohesion: 0.20
Nodes (9): AutoRowOptions, GrabbedRow, PickActions, QueueIconName, QueueProgress, ReadingGroup, RowActions, RowOptions (+1 more)

### Community 90 - "RSS Load Tests"
Cohesion: 0.19
Nodes (8): PickedElementData, PICKER_PANEL_ID, dedupeContainerTexts(), getMultipleTitles(), isConcatenationOfOthers(), PickerFeedbackCallbacks, PickerFeedbackController, PickerFeedbackView

### Community 92 - "sync.ts"
Cohesion: 0.08
Nodes (11): Capabilities, PassphraseSlot, PullOutcome, RecoverySlot, SyncClientMessage, SyncDeps, SyncOwner, SyncStatus (+3 more)

### Community 93 - "Popup UI Docs"
Cohesion: 0.22
Nodes (10): Markers card (search and sort), Add marker popover, Classic view (title, chapter, type, status, tags, notes), Marker manager popover, Marker menu popover, RSS link state indicator, RSS view (subscribe, notifications, entries, sync), Save and save as separate item actions (+2 more)

### Community 94 - "debugLog"
Cohesion: 0.09
Nodes (32): applyContextMenuSetting(), createContextMenu(), initContextMenus(), menuUpdate, refreshContextMenu(), getCurrentDate(), handleGetLastSync(), allowMangaUpdatesRequests() (+24 more)

### Community 95 - "FakeDavServer"
Cohesion: 0.19
Nodes (7): puts(), AlarmListener, asFolder(), FakeDavOptions, FakeDavServer, LoggedRequest, parentOf()

### Community 96 - "IDB Key Store"
Cohesion: 0.18
Nodes (4): idb@^8.0.3, idb, IdbKeyStore, KeyStore

### Community 97 - "sources.ts"
Cohesion: 0.28
Nodes (10): aniListTitles(), fetchMangaUpdatesCover(), fetchSeriesTitles(), LookupError, LookupTimeoutError, postJson(), requestJson(), searchAniList() (+2 more)

### Community 98 - "Encryption Tests"
Cohesion: 0.15
Nodes (11): feedDetector, CancelPickingMessage, ChildInfo, ElementAttribute, ElementPickedMessage, ElementPickerCallbacks, NAVIGATION_KEYS, PickingCancelledMessage (+3 more)

### Community 100 - "classicLoading.test.ts"
Cohesion: 0.33
Nodes (3): fakeElement(), fields, main

### Community 101 - "FakeCloud"
Cohesion: 0.17
Nodes (8): pair(), FakeAlarms, dav(), Device, serverContents(), serverWithLibrary(), FakeCloud, setup()

### Community 102 - "Element Picker"
Cohesion: 0.17
Nodes (10): ElementPicker, handleStartPickingFlow(), pendingPicks, settlePick(), waitForPick(), RuntimeMessage, PickResultResponse, Listener (+2 more)

### Community 103 - "WebDAV server setup"
Cohesion: 0.29
Nodes (7): FakeDavServer test fake, sync.live.test.ts (real server test), Nextcloud / ownCloud setup, rclone local test server, Sync test suites, WebDAV server setup, Development commands

### Community 104 - "Settings Sections Docs"
Cohesion: 0.24
Nodes (13): Auto-subscribe bookmarks with similarity threshold, Bookmark title format editor, Import from browser bookmarks section, Content Types and Statuses section, Default Bookmark Settings section (popup and context menu defaults), Extension Behavior section, Folder Mapping section (root, aliases, custom rules, sub-folders), Import and Export section (backup, settings, entries, mapping, MAL, developer data) (+5 more)

### Community 105 - "details.ts"
Cohesion: 0.13
Nodes (8): Controller, ensureEntryExists(), getIdFromUrl(), handleNavigation(), resolveIdRedirect(), createEntry(), openPage(), settings

### Community 106 - "Past.ts"
Cohesion: 0.13
Nodes (13): getHost(), MATCH_MARGIN, MIN_MATCH_SCORE, resolveItem(), scoreCandidate(), seriesUrlSimilarity(), CalcDiff(), CalcDiffCache (+5 more)

### Community 108 - "Alarm Helpers"
Cohesion: 0.17
Nodes (9): EXCLUDE, files, INCLUDE, listFiles(), outDir, outFile, root, { version } (+1 more)

### Community 109 - "Library sync (docs)"
Cohesion: 0.24
Nodes (7): Browser sync (about 100 KB quota), Library sync (docs), Security and privacy, Notes for store listing and privacy policy, Switching a device over (merge or use copy), This device only (local backend), Troubleshooting

### Community 110 - "Permissions"
Cohesion: 0.29
Nodes (8): alarms permission, cookies permission, declarativeNetRequestWithHostAccess permission, MangaUpdates integration, optional_host_permissions, Permissions, RSS Feed Tracking, WebDAV sync (own server)

### Community 111 - "Hermidata store listing"
Cohesion: 0.13
Nodes (15): Assets checklist, Chrome Web Store, Chrome Web Store, "Privacy practices" tab, Data usage disclosures, Firefox Add-ons (AMO), Firefox: `data_collection_permissions`, Google OAuth verification checklist, Hermidata store listing (+7 more)

### Community 112 - "ImportsAndExports.test.ts"
Cohesion: 0.17
Nodes (5): FakeFileReader, Handlers, item(), readers, state

### Community 113 - "Subscribable Hint Tests"
Cohesion: 0.35
Nodes (3): Toast, dismiss(), onKeyDown()

### Community 114 - "PR Templates"
Cohesion: 0.40
Nodes (5): Pull Request Template, Testing section (typecheck, vitest, tests added), Included pull requests section, Other changes section (direct commits to release branch), Release PR Template

### Community 115 - "altTitles.ts"
Cohesion: 0.16
Nodes (11): enqueue(), matchListeners, pause(), queue, scheduleAltTitleLookup(), storedKeyOf(), waiting, isLookupEnabled() (+3 more)

### Community 116 - "Entry Details Docs"
Cohesion: 0.50
Nodes (4): Alternative titles (Also known as) with online lookup, Cover image changer and crop dialog, Entry details hero (cover, title, properties), Alt title lookup and MangaUpdates feeds settings

### Community 117 - "Reading List Docs"
Cohesion: 0.50
Nodes (4): Add titles dialog (priority and position), Reading list header (auto badge, reload, pick, add), Pick for me dialog, Auto reading list ranking setting

### Community 118 - "Log.ts"
Cohesion: 0.33
Nodes (9): checkSyncQuota(), getMaxByteCount(), getMaxByteCountPerItem(), getMaxItemsCount(), kbCounter(), debugGroup(), debugGroupEnd(), LABEL_COLOURS (+1 more)

### Community 119 - "mangaUpdatesFeeds.ts"
Cohesion: 0.16
Nodes (10): findMangaUpdatesSeriesId(), isMangaUpdatesFeedUrl(), MANGAUPDATES_DOMAIN, MANGAUPDATES_FAILED_WAIT_MS, MANGAUPDATES_NO_COVER_WAIT_MS, MANGAUPDATES_NO_MATCH_WAIT_MS, MANGAUPDATES_TIMEOUT_WAIT_MS, seriesIdOfFeedUrl() (+2 more)

### Community 122 - "Hermidata privacy policy"
Cohesion: 0.15
Nodes (13): 1. What Hermidata stores, and where, 3. Optional end-to-end encryption, 4. What Hermidata does not collect, 5. Permissions, 6. Deleting your data, 7. Children, 8. Changes to this policy, 9. Contact (+5 more)

### Community 123 - "package-source.mjs"
Cohesion: 0.20
Nodes (6): dirty, EXCLUDE, outDir, outFile, root, { version }

### Community 125 - "RssReloadListeners.test.ts"
Cohesion: 0.14
Nodes (5): FakeButton, page, pressManualSync(), FakeElement, page

### Community 126 - "manifest.json"
Cohesion: 0.18
Nodes (10): author, content_scripts, description, homepage_url, host_permissions, manifest_version, name, options_page (+2 more)

### Community 128 - "syncSettings.ts"
Cohesion: 0.22
Nodes (13): handleRefreshSync(), handleSetSyncBackend(), handleSetSyncEncryption(), handleSyncLocalChange(), handleSyncRecordDelete(), Respond, pushLocalChange(), recordLocalDelete() (+5 more)

### Community 129 - "2. What leaves your device, and to whom"
Cohesion: 0.20
Nodes (10): 2.1 Google (only if you turn on Google Sheets), 2.2 Your own WebDAV server (only if you choose it), 2.3 Browser sync (only if you choose it, plus your settings), 2.4 RSS feeds you subscribe to, 2.5 Feed detection on the pages you visit, 2.6 Title lookups: AniList and MangaUpdates (only if you turn them on), 2.7 Images, 2.8 Saving a link from the right-click menu (+2 more)

### Community 130 - "Hermidata terms of service"
Cohesion: 0.29
Nodes (7): 1. The software, 2. No warranty, 3. Your data and your accounts, 4. Acceptable use, 5. Changes, 6. Contact, Hermidata terms of service

### Community 131 - "default_icon"
Cohesion: 0.29
Nodes (7): action, default_icon, default_popup, 128, 16, 24, 48

### Community 132 - ".GetUrl"
Cohesion: 0.24
Nodes (7): addBookmark(), moveBookmark(), replaceBookmark(), writeToBookmarks(), saveNovel(), InputArraySheetType, bookmarkTitleValues()

### Community 134 - "gecko"
Cohesion: 0.33
Nodes (6): browser_specific_settings, gecko, required, data_collection_permissions, id, strict_min_version

### Community 138 - ".renderBody"
Cohesion: 0.29
Nodes (4): optionsFor(), describeRow(), startOfDay(), RankedRow

### Community 140 - "SettingsValues.ts"
Cohesion: 0.33
Nodes (5): DEFAULT_RSS_CHECK_INTERVAL, DEFAULT_TOMBSTONE_TTL_DAYS, AutoSetStatusMode, resolveAutoReadingList(), resolveTombstoneTtlDays()

### Community 141 - "subscribableHint.test.ts"
Cohesion: 0.22
Nodes (4): setSubscribableHint(), button, dot, fakeElement()

### Community 143 - "makeDevice"
Cohesion: 0.13
Nodes (8): SYNC_ADOPT_KEY, cloudContents(), Device, ids(), clone(), FakeLocalArea, makeDevice(), MemoryKeyStore

### Community 144 - "_config.yml"
Cohesion: 0.40
Nodes (4): description, exclude, theme, title

### Community 145 - "Hermidata"
Cohesion: 0.40
Nodes (5): Google Sheets (optional), Hermidata, Source code and support, What it does, Your data

### Community 147 - "SaveNovelQueue.test.ts"
Cohesion: 0.40
Nodes (3): args, atChapter(), sheet

### Community 148 - "background"
Cohesion: 0.50
Nodes (4): background, scripts, service_worker, type

### Community 149 - "icons"
Cohesion: 0.50
Nodes (4): icons, 128, 16, 48

### Community 151 - "oauth2"
Cohesion: 0.67
Nodes (3): oauth2, client_id, scopes

### Community 152 - "options_ui"
Cohesion: 0.67
Nodes (3): options_ui, open_in_tab, page

## Knowledge Gaps
- **64 isolated node(s):** `FakeDavServer test fake`, `Nextcloud / ownCloud setup`, `Browser sync (about 100 KB quota)`, `Troubleshooting`, `cookies permission` (+59 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 841 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **26 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Hermidata` connect `HermidataMigration` to `Data Model Versions V1-V3`, `altTitleBackfill.ts`, `Hermidata Model Core`, `BulkOpen.test.ts`, `.toJSON`, `RssBuild`, `.renderBody`, `Storage.ts`, `HermidataSync`, `Sync Settings Handlers`, `Reading List Controller`, `IndexedDB Layer`, `PastHermidata`, `Library Item Matching`, `SaveNovelQueue.test.ts`, `RSS Notifications`, `Hermidata Service`, `RssLoad.test.ts`, `Migrations V3-V11`, `fixtures.ts`, `Reading List Ranking`, `Shared Constants`, `StatusAndReleaseDateFilters.test.ts`, `ConsoleMessage`, `Settings Schema Versions`, `Reading Queue`, `Popup Hermidata Controller`, `Reading List Rendering`, `BuildRSSController`, `in/main.ts`, `StorageId.test.ts`, `HermidataSelector.ts`, `Related Works Linking`, `vitest`, `SyncDeps`, `Novel Status Calculator`, `FilterMatching.test.ts`, `AltLookupSave.test.ts`, `Past Hermidata Tests`, `altTitleLookup.ts`, `getElement`, `rssCache.ts`, `feeds.ts`, `defaultSettings`, `sync.status.test.ts`, `LibraryBuilder`, `AutoSetAllHermidata`, `readingList.ts`, `sync.ts`, `FakeCloud`, `Element Picker`, `details.ts`, `Past.ts`, `ImportsAndExports.test.ts`, `mangaUpdatesFeeds.ts`, `library/controller.ts`, `Hermidata privacy policy`, `MergeRobustness.test.ts`?**
  _High betweenness centrality (0.109) - this node is a cross-community bridge._
- **What connects `FakeDavServer test fake`, `Nextcloud / ownCloud setup`, `Browser sync (about 100 KB quota)` to the rest of the system?**
  _64 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Data Model Versions V1-V3` be split into smaller, more focused modules?**
  _Cohesion score 0.06057692307692308 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `syncSettings.ts`, `mangaUpdatesPace.ts`, `Data Model Versions V1-V3`, `altTitleBackfill.ts`, `scripts_library_build_filterlogic`, `Google Auth and Sheets`, `BulkOpen.test.ts`, `libraryCrypto.ts`, `BookmarkImport.test.ts`, `Chapter Detection`, `subscribableHint.test.ts`, `withViewTransition`, `IndexedDB Layer`, `package.json`, `Storage.ts`, `LibraryEntryLinks.test.ts`, `SaveNovelQueue.test.ts`, `Hermidata Service`, `Library Item Matching`, `RssSortSelection.test.ts`, `RssLoad.test.ts`, `RSS Notifications`, `fixtures.ts`, `Keyboard Shortcuts`, `HermidataMigration`, `Feed Parsing`, `Reading List Ranking`, `SettingsMigration.test.ts`, `StatusAndReleaseDateFilters.test.ts`, `Sync Backend Config`, `ConsoleMessage`, `Settings Schema Versions`, `Reading Queue`, `mangaUpdatesFeedLinker.ts`, `StorageId.test.ts`, `Related Works Linking`, `BookmarkFolderPicker.test.ts`, `Novel Status Calculator`, `FilterMatching.test.ts`, `AltLookupSave.test.ts`, `Past Hermidata Tests`, `altTitleLookup.ts`, `rssCache.ts`, `Bookmark Title Format`, `Search Autocomplete Tests`, `openLink`, `fuzzy.ts`, `feeds.ts`, `Listeners.ts`, `Subscribe Preview`, `defaultSettings`, `bookmarks.ts`, `makeDevice`, `Fake WebDAV Server`, `sync.status.test.ts`, `AutoSetAllHermidata`, `WebDavBackend.ts`, `debugLog`, `sources.ts`, `classicLoading.test.ts`, `FakeCloud`, `Element Picker`, `details.ts`, `Past.ts`, `ImportsAndExports.test.ts`, `altTitles.ts`, `mangaUpdatesFeeds.ts`, `package-source.mjs`, `sync.backend.test.ts`, `RssReloadListeners.test.ts`, `MergeRobustness.test.ts`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Should `Hermidata Model Core` be split into smaller, more focused modules?**
  _Cohesion score 0.08362369337979095 - nodes in this community are weakly interconnected._
- **Why does `HermidataModel` connect `Hermidata Model Core` to `Data Model Versions V1-V3`, `.GetUrl`, `Google Auth and Sheets`, `BulkOpen.test.ts`, `.toJSON`, `RssBuild`, `Chapter Detection`, `IndexedDB Layer`, `PastHermidata`, `BookmarkController`, `Library Item Matching`, `Hermidata Service`, `SaveNovelQueue.test.ts`, `LibraryEntryLinks.test.ts`, `RssLoad.test.ts`, `Migrations V3-V11`, `fixtures.ts`, `Keyboard Shortcuts`, `HermidataMigration`, `Reading List Ranking`, `StatusAndReleaseDateFilters.test.ts`, `Settings Schema Versions`, `Reading Queue`, `Popup Hermidata Controller`, `Reading List Rendering`, `BuildRSSController`, `Accessibility.ts`, `mangaUpdatesFeedLinker.ts`, `in/main.ts`, `StorageId.test.ts`, `HermidataSelector.ts`, `Related Works Linking`, `Novel Status Calculator`, `FilterMatching.test.ts`, `AltLookupSave.test.ts`, `Past Hermidata Tests`, `altTitleLookup.ts`, `getElement`, `Confirm Dialogs`, `rssCache.ts`, `Bookmark Title Format`, `Bookmark Writing`, `fuzzy.ts`, `feeds.ts`, `defaultSettings`, `bookmarks.ts`, `AutoSetAllHermidata`, `readingList.ts`, `debugLog`, `Element Picker`, `details.ts`, `Past.ts`, `.GetLatestRssFeed`, `ImportsAndExports.test.ts`, `altTitles.ts`, `mangaUpdatesFeeds.ts`?**
  _High betweenness centrality (0.065) - this node is a cross-community bridge._
- **Should `Google Auth and Sheets` be split into smaller, more focused modules?**
  _Cohesion score 0.08489795918367347 - nodes in this community are weakly interconnected._