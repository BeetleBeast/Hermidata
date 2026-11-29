# Graph Report - Hermidata  (2026-11-29)

## Corpus Check
- 264 files · ~185,992 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 1 file(s) not represented in the graph (top: (none) 1)

## Summary
- 2755 nodes · 8059 edges · 121 communities (107 shown, 14 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 274 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Content Script Feed Detection
- MangaUpdates Feed Linker
- Background Context Menus
- Data Model Versions V1-V3
- Alt Title Lookup Queue
- Hermidata Model Core
- Google Auth and Sheets
- Settings Section Builders
- Library Encryption
- Manifest Config
- Sync Engine
- Page Entry Points
- Chapter Detection
- Sync Settings Handlers
- Reading List Controller
- IndexedDB Layer
- Package Dependencies
- Background RSS Feeds
- Popup Bookmark Controller
- Library Item Matching
- Hermidata Service
- RSS Notifications
- Library and RSS Sorting
- Release Schedule and Queue Types
- Migrations V3-V11
- Benchmarks and Fixtures
- Keyboard Shortcuts
- Merge and Conflict Resolution
- Feed Parsing
- Reading List Ranking
- Shared Constants
- Library Bulk Open and Merge
- Sync Backend Config
- Alt Title Backfill
- Settings Schema Versions
- Reading Queue
- Popup Hermidata Controller
- Reading List Rendering
- RSS Page Build
- Bookmarks API
- Fuzzy Search and Message Types
- CI Workflow
- Bookmark Tags and Item Chooser
- WebDAV Backend
- Storage Cache Calls
- Version Type Guards
- Related Works Linking
- Browser Sync Backend
- Sync Test Suites
- Library Detail Page
- Test DOM Fakes
- Title Trimming and Regex
- Novel Status Calculator
- TypeScript Config
- Overview Page Docs
- Past Hermidata Matching
- Tag Autocomplete
- Sync Test Devices
- Fake Alarms and Polling
- Messaging and Element Builder
- Past Hermidata Tests
- Title Similarity
- Storage Migration Entry
- Sync Docs Concepts
- RSS Mode Switching
- Confirm Dialogs
- Settings Migration
- Sync Read and Switch Tests
- Bookmark Title Format
- Search Autocomplete Tests
- Settings Page Docs
- Bookmark Writing
- Backend Contract Tests
- Library Page Docs
- PR Flow Workflow
- README Overview
- Bookmark Folder Root
- Feed Fetching
- Alt Lookup UI
- Subscribe Preview
- Import Checks
- Sync Warnings and Limits
- Dual Range Slider
- Fake WebDAV Server
- Raw Feed Culling
- Library Builder
- Color Picker
- Accessibility Helpers
- Popup Page Docs
- Library Filter Logic
- RSS Load Tests
- Raw Feed Migration
- Settings Stylesheets and Docs
- Popup UI Docs
- Bookmark Rename
- Sync Quota
- IDB Key Store
- Sync Backend Interface
- Encryption Tests
- Fake Sync Area
- Sync Backend Docs
- Security and Privacy Docs
- Element Picker
- Sync Test Servers Docs
- Settings Sections Docs
- Alt Title Background Tests
- Mode Switcher
- Settings Build
- Alarm Helpers
- Sync Troubleshooting Docs
- Permissions Docs
- Bookmark Folders
- Classic Loading Tests
- Subscribable Hint Tests
- PR Templates
- Generic Controller
- Entry Details Docs
- Reading List Docs
- Listeners
- Subscribe Internals

## God Nodes (most connected - your core abstractions)
1. `HermidataModel` - 182 edges
2. `Hermidata` - 163 edges
3. `logConsoleError()` - 122 edges
4. `vitest` - 92 edges
5. `HermidataMigration` - 67 edges
6. `HermidataSync` - 57 edges
7. `Settings` - 57 edges
8. `generateHermidataHash()` - 56 edges
9. `PastHermidata` - 49 edges
10. `ReadingListController` - 49 edges

## Surprising Connections (you probably didn't know these)
- `WebDAV server setup` --semantically_similar_to--> `WebDAV sync (own server)`  [INFERRED] [semantically similar]
  docs/sync.md → README.md
- `Library encryption` --semantically_similar_to--> `End-to-end encryption (AES-256-GCM)`  [INFERRED] [semantically similar]
  docs/sync.md → README.md
- `savedKeys()` --indirect_call--> `saveHermidata()`  [INFERRED]
  tests/popup/updateChapterProgress.test.ts → scripts/shared/db/Storage.ts
- `turnOn()` --calls--> `createEncryption()`  [EXTRACTED]
  tests/sync/sync.encryption.test.ts → scripts/shared/sync/libraryCrypto.ts
- `openPage()` --calls--> `HermidataModel`  [EXTRACTED]
  tests/library/RelatedWorks.test.ts → scripts/shared/utils/HermidataSelector.ts

## Import Cycles
- 2-file cycle: `scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/shared/db/db.ts`
- 2-file cycle: `scripts/shared/db/Storage.ts -> scripts/shared/migration/Settings.ts -> scripts/shared/db/Storage.ts`
- 2-file cycle: `scripts/background/bookmarks.ts -> scripts/background/fuzzy.ts -> scripts/background/bookmarks.ts`
- 2-file cycle: `scripts/background/bookmarks.ts -> scripts/background/tabs.ts -> scripts/background/bookmarks.ts`
- 2-file cycle: `scripts/shared/utils/HermidataSelector.ts -> scripts/shared/utils/StringOutput.ts -> scripts/shared/utils/HermidataSelector.ts`
- 2-file cycle: `scripts/popup/core/Past.ts -> scripts/popup/core/save.ts -> scripts/popup/core/Past.ts`
- 2-file cycle: `scripts/popup/core/Past.ts -> scripts/shared/db/Storage.ts -> scripts/popup/core/Past.ts`
- 2-file cycle: `scripts/popup/core/ItemResolver.ts -> scripts/popup/core/Past.ts -> scripts/popup/core/ItemResolver.ts`
- 3-file cycle: `scripts/popup/core/Past.ts -> scripts/popup/core/save.ts -> scripts/shared/db/Storage.ts -> scripts/popup/core/Past.ts`
- 3-file cycle: `scripts/shared/db/Storage.ts -> scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/shared/db/Storage.ts`
- 3-file cycle: `scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/db.ts`
- 3-file cycle: `scripts/shared/db/Storage.ts -> scripts/shared/utils/StringOutput.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/Storage.ts`
- 3-file cycle: `scripts/shared/utils/AutoSetAllHermidata.ts -> scripts/shared/utils/StringOutput.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/utils/AutoSetAllHermidata.ts`
- 3-file cycle: `scripts/background/bookmarks.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/utils/AutoSetAllHermidata.ts -> scripts/background/bookmarks.ts`
- 4-file cycle: `scripts/background/bookmarks.ts -> scripts/background/fuzzy.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/utils/AutoSetAllHermidata.ts -> scripts/background/bookmarks.ts`
- 4-file cycle: `scripts/popup/core/ItemResolver.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/Storage.ts -> scripts/popup/core/Past.ts -> scripts/popup/core/ItemResolver.ts`
- 4-file cycle: `scripts/popup/core/Past.ts -> scripts/popup/core/save.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/Storage.ts -> scripts/popup/core/Past.ts`
- 4-file cycle: `scripts/popup/core/Past.ts -> scripts/shared/db/Storage.ts -> scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/popup/core/Past.ts`
- 4-file cycle: `scripts/popup/core/Past.ts -> scripts/shared/utils/StringOutput.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/Storage.ts -> scripts/popup/core/Past.ts`
- 4-file cycle: `scripts/popup/core/save.ts -> scripts/shared/db/Storage.ts -> scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/popup/core/save.ts`

## Hyperedges (group relationships)
- **SyncBackend implementations** — docs_sync_browsersyncbackend, docs_sync_webdavbackend, docs_sync_localbackend, docs_sync_syncbackend_interface [EXTRACTED 1.00]
- **Library encryption flow** — docs_sync_encryption, scripts_shared_sync_librarycrypto, docs_sync_keystore, docs_sync_recovery_keys, docs_sync_hmenc1_envelope [EXTRACTED 1.00]
- **Library sync destination choices** — readme_browser_sync, readme_webdav_sync, readme_this_device_only [EXTRACTED 1.00]
- **Popup marker popovers (menu, manager, add marker)** — pages_popup_marker_menu, pages_popup_marker_manager, pages_popup_add_marker [EXTRACTED 1.00]
- **Library sync setup with encryption and merge choice** — pages_settings_library_sync, pages_settings_encryption, pages_settings_sync_choice_dialog, pages_settings_recovery_keys_dialog [EXTRACTED 1.00]
- **Bookmark saving and folder mapping flow** — pages_settings_save_target, pages_settings_bookmark_title_format, pages_settings_folder_mapping [INFERRED 0.75]

## Communities (121 total, 14 thin omitted)

### Community 0 - "Content Script Feed Detection"
Cohesion: 0.05
Nodes (26): feedDetector, FeedDetection, CancelPickingMessage, ChildInfo, ElementAttribute, ElementPickedMessage, ElementPicker, walk() (+18 more)

### Community 1 - "MangaUpdates Feed Linker"
Cohesion: 0.07
Nodes (49): addCover(), batchFailure(), clearAlarm(), findCover(), getRetryAfter(), idleProgress, initMangaUpdatesFeedAlarm(), isUnavailable() (+41 more)

### Community 2 - "Background Context Menus"
Cohesion: 0.06
Nodes (45): applyContextMenuSetting(), createContextMenu(), initContextMenus(), menuUpdate, refreshContextMenu(), getCurrentDate(), allowMangaUpdatesRequests(), initInstalled() (+37 more)

### Community 3 - "Data Model Versions V1-V3"
Cohesion: 0.06
Nodes (50): getSeparateProminence(), allOlderHermidata, HermidataV1, HermidataV2, HermidataV3, ChipListOptions, CommitChange, CommitOptions (+42 more)

### Community 4 - "Alt Title Lookup Queue"
Cohesion: 0.08
Nodes (44): enqueue(), lookUp(), pause(), queue, waiting, applyPatch(), checkedNow(), findPatch() (+36 more)

### Community 5 - "Hermidata Model Core"
Cohesion: 0.06
Nodes (3): resolveCover(), ValueAtPath, HermidataModel

### Community 6 - "Google Auth and Sheets"
Cohesion: 0.08
Nodes (39): BackgroundStorageItems, clearToken(), getToken(), signIn(), shouldReplaceOrBlock(), isSheetArray(), returnExistingRowInfo(), apiFetch() (+31 more)

### Community 7 - "Settings Section Builders"
Cohesion: 0.05
Nodes (8): BuildController, prefersReducedMotion(), withViewTransition(), FakeFileReader, Handlers, item(), readers, state

### Community 8 - "Library Encryption"
Cohesion: 0.11
Nodes (42): IdbKeyStore (keyStore.ts), assertHeader(), base32(), checkPassphrase(), createEncryption(), DEFAULT_PBKDF2_ITERATIONS, enc, ENVELOPE_PREFIX (+34 more)

### Community 9 - "Manifest Config"
Cohesion: 0.04
Nodes (47): action, default_icon, default_popup, author, background, scripts, service_worker, type (+39 more)

### Community 10 - "Sync Engine"
Cohesion: 0.11
Nodes (4): headerRev(), HermidataSync, ts(), EnvelopeHeader

### Community 11 - "Page Entry Points"
Cohesion: 0.11
Nodes (23): handleNavigation(), adoptStored(), dbAccess, getGoogleSheetURL(), getLastFilter(), getLastSortOption(), getSpreadsheetUrl(), readIdRedirects() (+15 more)

### Community 12 - "Chapter Detection"
Cohesion: 0.07
Nodes (39): ensureEntryExists(), CHAPTER_KEYWORDS, ChapterResult, ChapterSource, convertCjkNumerals(), createTabForLocation(), dedupeContainerTexts(), detectChapter() (+31 more)

### Community 13 - "Sync Settings Handlers"
Cohesion: 0.08
Nodes (38): handleRefreshSync(), handleSetSyncEncryption(), handleSyncLocalChange(), handleSyncRecordDelete(), Respond, backendEnv(), decodePayload(), encodePayload() (+30 more)

### Community 14 - "Reading List Controller"
Cohesion: 0.11
Nodes (6): plural(), ReadingListController, open(), bandCount(), requireElement(), QueueFilters

### Community 15 - "IndexedDB Layer"
Cohesion: 0.11
Nodes (41): dbDeleteImage(), dbGetAllImages(), dbGetImage(), dbSaveAllImages(), dbSaveImage(), dbUpdateImageKey(), deleteRawFeed(), exportAll() (+33 more)

### Community 16 - "Package Dependencies"
Cohesion: 0.06
Nodes (36): author, description, devDependencies, concurrently@^10.0.5, fast-xml-parser@^5.11.1, idb@^8.0.3, @jaames/iro@^5.5.2, @types/chrome@^0.1.40 (+28 more)

### Community 17 - "Background RSS Feeds"
Cohesion: 0.11
Nodes (37): applyFeedExtras(), checkFeedsForUpdates(), ensureRssAlarm(), handleGetLastSync(), handleReloadRss(), initFeedListeners(), settingsChanged(), initFeeds() (+29 more)

### Community 19 - "Library Item Matching"
Cohesion: 0.14
Nodes (31): resolveItem(), scoreCandidate(), CalcDiffCache, detectAltTitleNeeded(), appendAltTitle(), createSeparateItem(), getPagePosition(), makeHermidata() (+23 more)

### Community 20 - "Hermidata Service"
Cohesion: 0.08
Nodes (19): PastHermidataPromptOptions, HermidataService, SaveTargetExecutor, SaveTargetOptions, AmbiguousItemError, NoPastFoundError, SaveFailedError, UnsureMatchError (+11 more)

### Community 21 - "RSS Notifications"
Cohesion: 0.13
Nodes (28): createItemNotification(), createSummaryNotification(), itemNotificationText(), notificationType(), notifyNewReleases(), openAndClear(), summaryNotificationText(), FEEDS_SEEN_MIGRATION_FLAG (+20 more)

### Community 22 - "Library and RSS Sorting"
Cohesion: 0.06
Nodes (12): library, linked, rawFeeds, store, subscribeFor(), unlinked, FakeElement, page (+4 more)

### Community 23 - "Release Schedule and Queue Types"
Cohesion: 0.09
Nodes (14): getRootByTitle(), Hermidata, ReleaseSchedule, GrabbedRow, PickActions, QueueIconName, QueueProgress, RankedRow (+6 more)

### Community 24 - "Migrations V3-V11"
Cohesion: 0.10
Nodes (23): BookmarkV1, BookmarkV2, BookmarkV3, BookmarkV4, BookmarkV5, ChapterV3, ChapterV4V5, ChapterV7Plus (+15 more)

### Community 25 - "Benchmarks and Fixtures"
Cohesion: 0.16
Nodes (25): vitest, store, altTitlesOf(), clearTitleCaches(), COVER_STEP_MS, coversOf(), feedItem(), itemAt() (+17 more)

### Community 26 - "Keyboard Shortcuts"
Cohesion: 0.12
Nodes (28): clearPendingSequence(), closeWindow(), completesSequence(), db, focusOnSearchBar(), isTyping(), loadShortcutSettings(), openExtensionPage() (+20 more)

### Community 27 - "Merge and Conflict Resolution"
Cohesion: 0.10
Nodes (8): HermidataMigration, FeedV1, HermidataV11, HermidataV12, Bookmark, Feed, HermidataMigrationConfiguration, ScalarConflict

### Community 28 - "Feed Parsing"
Cohesion: 0.12
Nodes (30): looksLikeHtml(), applyToItem(), fetchAllFeeds(), AtomFeedBody, AtomLink, authorOf(), categoriesOf(), entriesOf() (+22 more)

### Community 29 - "Reading List Ranking"
Cohesion: 0.11
Nodes (28): optionsFor(), getActiveStatus(), priorityOf(), activePin(), byBacklog(), byRelease(), describe(), describeRow() (+20 more)

### Community 30 - "Shared Constants"
Cohesion: 0.13
Nodes (27): AllSorts, CONTENT_RATING, CONTENT_RATING_MAP, DEFAULT_NOVEL_STATUSES, DEFAULT_NOVEL_TYPES, DEFAULT_READ_STATUSES, DEFAULT_SORT, DEFAULT_TAG_COLOURS (+19 more)

### Community 31 - "Library Bulk Open and Merge"
Cohesion: 0.07
Nodes (7): createEntry(), Builder, FakeNode, isShown(), Logic, makeItem(), makeLogic()

### Community 32 - "Sync Backend Config"
Cohesion: 0.11
Nodes (26): handleSetSyncBackend(), switchSyncBackend(), BackendEnv, createBackend(), createWebDavBackend(), DEFAULT_SYNC_CONFIG, describeTarget(), isLocalOrPrivateHost() (+18 more)

### Community 33 - "Alt Title Backfill"
Cohesion: 0.17
Nodes (23): allItems(), BACKFILL_ALARM, countBackfill(), initBackfillAlarm(), readState(), resumeBackfill(), runBackfillBatch(), runBatch() (+15 more)

### Community 34 - "Settings Schema Versions"
Cohesion: 0.15
Nodes (27): HermidataSchema, DefaultChoice_V5, FolderEntry, oldFolderMapping, oldSettingsV4, oldSettingsV5, oldSettingsV6, oldSettingsV7 (+19 more)

### Community 35 - "Reading Queue"
Cohesion: 0.19
Nodes (24): addToQueue(), clampPriority(), FINISHED_STATUSES, getQueue(), isQueueable(), isQueued(), moveInQueue(), normaliseQueue() (+16 more)

### Community 36 - "Popup Hermidata Controller"
Cohesion: 0.14
Nodes (3): capitalizeFirstLetterOfString(), HermidataController, ErrorMessage

### Community 37 - "Reading List Rendering"
Cohesion: 0.21
Nodes (28): getPriorityBand(), buildAddRow(), buildCover(), buildGroupDivider(), buildHandle(), buildMenu(), buildMeta(), buildPickCard() (+20 more)

### Community 38 - "RSS Page Build"
Cohesion: 0.08
Nodes (6): RssBuild, BuildRSSController, getHermidataNotification(), getHermidataWithRssFromBackground(), PickedElementData, RuntimeMessage

### Community 39 - "Bookmarks API"
Cohesion: 0.13
Nodes (24): findNodeByTitle(), FOLDER_ROOT_ID, getCompleteTab(), getCurrentTab(), getHermidataColour(), getHermidataFromUrl(), getTrashFolderId(), moveBookmark() (+16 more)

### Community 40 - "Fuzzy Search and Message Types"
Cohesion: 0.08
Nodes (25): fuzzyCache, AllSortsType, CancelPickingMessage, ChildInfo, ElementAttribute, ElementPickedMessage, ExceptionSortsType, FilterClassName (+17 more)

### Community 41 - "CI Workflow"
Cohesion: 0.07
Nodes (26): runs-on, steps, timeout-minutes, concurrency, cancel-in-progress, group, jobs, check (+18 more)

### Community 42 - "Bookmark Tags and Item Chooser"
Cohesion: 0.16
Nodes (17): Colour, TagName, setClassicLoading(), chooseItem(), createOption(), describeCandidate(), formatDate(), getHost() (+9 more)

### Community 43 - "WebDAV Backend"
Cohesion: 0.17
Nodes (9): basicAuth(), isHashVersion(), isStrong(), sha256Hex(), WebDavBackend, ConnectionTest, WebDavConfig, WebDavError (+1 more)

### Community 44 - "Storage Cache Calls"
Cohesion: 0.13
Nodes (13): deleteHermidata(), getAllHermidata(), getAllHermidataWithRss(), isStorageCall(), moveHermidata(), removeHermidata(), runStorageCall(), storageCalls (+5 more)

### Community 45 - "Version Type Guards"
Cohesion: 0.19
Nodes (19): isHermidataLatestVersion(), isHermidataV1(), isHermidataV10(), isHermidataV11(), isHermidataV12(), isHermidataV2(), isHermidataV3(), isHermidataV4() (+11 more)

### Community 46 - "Related Works Linking"
Cohesion: 0.20
Nodes (21): linkAsSameStory(), linkHermidata(), retargetLinks(), unlinkHermidata(), Relation, applyGroupRoles(), findRelatedGroup(), getRelatedWorks() (+13 more)

### Community 47 - "Browser Sync Backend"
Cohesion: 0.13
Nodes (9): BrowserSyncBackend, bytesNeeded(), itemBytes(), Items, Meta, splitChunks(), LocalBackend, RemoteBlob (+1 more)

### Community 48 - "Sync Test Suites"
Cohesion: 0.16
Nodes (17): browser, freshClient(), linkedPair(), syncedPair(), LIB_PATH, Changes, devices, FakeRemote (+9 more)

### Community 49 - "Library Detail Page"
Cohesion: 0.10
Nodes (6): Controller, getIdFromUrl(), createHermidata(), createEntry(), openPage(), settings

### Community 50 - "Test DOM Fakes"
Cohesion: 0.11
Nodes (8): coverStep(), FakeElement, FakeImage, FakeIntersectionObserver, stubLibraryPage(), coversLoaded(), drawLibrary(), library

### Community 51 - "Title Trimming and Regex"
Cohesion: 0.19
Nodes (9): RegexConfig, TrimmedTitle, TrimTitle, isChapterLike(), isSpecialMarker(), isSubTitle(), hasChapter(), isBareChapter() (+1 more)

### Community 52 - "Novel Status Calculator"
Cohesion: 0.13
Nodes (20): AutoSetStatusMode, AutoStatus, DEFAULT_STATUS_THRESHOLDS, evaluateStatus(), FALLBACK_STATUS_THRESHOLD, LadderStatus, lastActivityAt(), STATUS_LADDER (+12 more)

### Community 53 - "TypeScript Config"
Cohesion: 0.09
Nodes (22): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, forceConsistentCasingInFileNames, lib, module, moduleDetection, moduleResolution (+14 more)

### Community 54 - "Overview Page Docs"
Cohesion: 0.12
Nodes (20): general/errors.css, general/prompts.css, general/theme.css, general/transitions.css, overview/base.css, overview/content.css, overview/editing.css, reading-list/base.css (+12 more)

### Community 55 - "Past Hermidata Matching"
Cohesion: 0.22
Nodes (6): detectFuzzyHermidata(), getMatchConfidence(), PastHermidata, AllHermidata, createHermidata(), mergeSavedHermidata()

### Community 56 - "Tag Autocomplete"
Cohesion: 0.18
Nodes (4): getRandomColor(), TagAutocomplete, TagsSystem, getAllTags()

### Community 57 - "Sync Test Devices"
Cohesion: 0.13
Nodes (4): clone(), FakeLocalArea, makeDevice(), MemoryKeyStore

### Community 58 - "Fake Alarms and Polling"
Cohesion: 0.15
Nodes (9): POLL_ALARM, pair(), AlarmListener, FakeAlarms, FakeDavOptions, LoggedRequest, device(), pair() (+1 more)

### Community 60 - "Past Hermidata Tests"
Cohesion: 0.12
Nodes (14): pageFor(), createCurrent(), createSaved(), manga, novel, store, createItem(), item() (+6 more)

### Community 61 - "Title Similarity"
Cohesion: 0.14
Nodes (12): bestTitleSimilarity(), getHost(), MATCH_MARGIN, MIN_MATCH_SCORE, seriesUrlSimilarity(), CalcDiff(), levenshteinDistance(), getSuggestedTags() (+4 more)

### Community 62 - "Storage Migration Entry"
Cohesion: 0.24
Nodes (13): migrateFromChromeStorage(), migrateHermidataToLatest(), putAllHermidata(), getAllHermidata(), getAllRawFeeds(), getSettings(), migrateSettings(), saveAllHermidata() (+5 more)

### Community 63 - "Sync Docs Concepts"
Cohesion: 0.15
Nodes (15): Conflict resolution (most recent edit wins), Library encryption, HermidataSync engine, HMENC1 encrypted envelope, LibraryEncryption settings card, LibrarySync settings card, Per-device state (storage.local keys), Recovery keys (+7 more)

### Community 64 - "RSS Mode Switching"
Cohesion: 0.25
Nodes (3): RSS, setActiveModeButton(), RSSData

### Community 65 - "Confirm Dialogs"
Cohesion: 0.24
Nodes (14): activateOther(), activateSetup(), confirmMigrationPrompt(), createDialog(), customConfirm(), customPrompt(), deactivateOther(), deactivateSetup() (+6 more)

### Community 67 - "Sync Read and Switch Tests"
Cohesion: 0.19
Nodes (9): SYNC_ADOPT_KEY, cloudContents(), Device, ids(), dav(), Device, serverContents(), serverWithLibrary() (+1 more)

### Community 68 - "Bookmark Title Format"
Cohesion: 0.22
Nodes (13): BookmarkTitleFormatPart, BookmarkTitlePlaceholder, BookmarkTitleValues, BOOKMARK_TITLE_PLACEHOLDERS, escapeRegExp(), extractTitleFromFormattedBookmark(), isValidBookmarkTitleFormat(), missingBookmarkTitlePlaceholders() (+5 more)

### Community 69 - "Search Autocomplete Tests"
Cohesion: 0.13
Nodes (5): FakeDocument, fakeDocument, FakeElement, searchInput, SearchWiring

### Community 70 - "Settings Page Docs"
Cohesion: 0.18
Nodes (14): Spreadsheet URL prompt, Account and Connection section, Auto-subscribe bookmarks with similarity threshold, Bookmark title format editor, Optional sync encryption card (passphrase, recovery keys), Extension Behavior section, Google Spreadsheet and account card, Keyboard shortcuts (browser-wide and popup) (+6 more)

### Community 71 - "Bookmark Writing"
Cohesion: 0.25
Nodes (7): addBookmark(), createNestedFolders(), replaceBookmark(), writeToBookmarks(), saveNovel(), InputArraySheetType, InputArrayType

### Community 72 - "Backend Contract Tests"
Cohesion: 0.15
Nodes (4): ConflictError, implementations, pair(), Remote

### Community 73 - "Library Page Docs"
Cohesion: 0.18
Nodes (13): general/buttons.css, library/base.css, library/feed.css, library/merge.css, library/merger.css, Library page (Library.html), Bulk open confirm prompt (customConfirm), Library entries container with view mode toggle (+5 more)

### Community 74 - "PR Flow Workflow"
Cohesion: 0.15
Nodes (12): runs-on, steps, HEAD_REF, jobs, check-source-branch, name, on, pull_request (+4 more)

### Community 75 - "README Overview"
Cohesion: 0.21
Nodes (13): Browser bookmark integration, Browser sync, Firefox permanent install via policies, Hermidata browser extension, Installation (packaged release), Library Sync, Local IndexedDB library, Marker System (+5 more)

### Community 76 - "Bookmark Folder Root"
Cohesion: 0.15
Nodes (8): getFolderRootId(), getFolderPathsFromMapping(), hasRelatedBookmark(), hasRelatedBookmarkCached(), isSameChapterCount(), bookmarksApi, Node, tree

### Community 77 - "Feed Fetching"
Cohesion: 0.26
Nodes (8): fetchFeedText(), fetchWithRetry(), fetchWithTimeout(), rateLimitWait(), tail, withFeedLock(), FeedFetchResult, retryAfterMs()

### Community 78 - "Alt Lookup UI"
Cohesion: 0.18
Nodes (6): createItem(), createPage(), createPanel(), element(), MATCH, mocks

### Community 79 - "Subscribe Preview"
Cohesion: 0.17
Nodes (3): dialog(), FakeNode, nodesOf()

### Community 80 - "Import Checks"
Cohesion: 0.36
Nodes (9): defaultSettings, countItems(), ImportError, importResultText(), isPlainObject(), looksLikeHermidata(), mergeSection(), parseHermidataImport() (+1 more)

### Community 81 - "Sync Warnings and Limits"
Cohesion: 0.18
Nodes (3): SyncDeps, toKb(), withLocalRssCache()

### Community 83 - "Fake WebDAV Server"
Cohesion: 0.32
Nodes (3): asFolder(), FakeDavServer, parentOf()

### Community 84 - "Raw Feed Culling"
Cohesion: 0.27
Nodes (9): cull(), isCooledDown(), runCull(), schedule(), scheduleCull(), cullRawFeeds(), browser, { cullRawFeeds } (+1 more)

### Community 87 - "Accessibility Helpers"
Cohesion: 0.20
Nodes (6): InteractiveRole, makeButtonLike(), makeSortOption(), makeTriStateOption(), TRI_STATE_LABEL, wired

### Community 88 - "Popup Page Docs"
Cohesion: 0.18
Nodes (11): marker/add-marker-menu.css, marker/general.css, marker/main-menu.css, marker/manager-menu.css, popup/classic.css, popup/item-chooser.css, popup/rss-feed.css, Popup page (popup.html) (+3 more)

### Community 89 - "Library Filter Logic"
Cohesion: 0.22
Nodes (4): isShown(), Logic, makeItem(), makeLogic()

### Community 90 - "RSS Load Tests"
Cohesion: 0.25
Nodes (9): isChapterLinkedFeed(), removeChapterLinkedRawFeeds(), removeRawFeeds(), chapterLinkedFeed(), createSaved(), hashId, linkedFeed(), rawFeed() (+1 more)

### Community 91 - "Raw Feed Migration"
Cohesion: 0.27
Nodes (4): RawFeedV1, RawFeed, quickBackup, store

### Community 92 - "Settings Stylesheets and Docs"
Cohesion: 0.20
Nodes (10): general/context-menu.css, general/dual-range-slider.css, general/loading.css, settings/base.css, settings/folder-mapping.css, settings/folder-mapping-layout.css, settings/import-and-actions.css, settings/sections.css (+2 more)

### Community 93 - "Popup UI Docs"
Cohesion: 0.22
Nodes (10): Markers card (search and sort), Add marker popover, Classic view (title, chapter, type, status, tags, notes), Marker manager popover, Marker menu popover, RSS link state indicator, RSS view (subscribe, notifications, entries, sync), Save and save as separate item actions (+2 more)

### Community 94 - "Bookmark Rename"
Cohesion: 0.31
Nodes (9): countBookmarkRenames(), findBookmarksToRename(), renameBookmarks(), updateBookmark(), bookmarkTitleValues(), formatBookmarkTitle(), FORMATS, saveItem() (+1 more)

### Community 95 - "Sync Quota"
Cohesion: 0.29
Nodes (6): checkSyncQuota(), getMaxByteCount(), getMaxByteCountPerItem(), getMaxItemsCount(), kbCounter(), ext

### Community 97 - "Sync Backend Interface"
Cohesion: 0.38
Nodes (3): initSync(), startConfiguredSync(), SyncBackend

### Community 98 - "Encryption Tests"
Cohesion: 0.22
Nodes (5): Device, FAST, puts(), turnOn(), unlock()

### Community 100 - "Sync Backend Docs"
Cohesion: 0.25
Nodes (8): Adding a backend, Backend contract (read/write/watch), BrowserSyncBackend, ETag / If-Match conditional writes, Sync types (SyncBackend, RemoteBlob, WriteResult, SyncBackendConfig), SyncBackend interface, Test connection, WebDavBackend

### Community 101 - "Security and Privacy Docs"
Cohesion: 0.25
Nodes (8): Security and privacy, Notes for store listing and privacy policy, Data & Privacy, declarativeNetRequestWithHostAccess permission, Installation (Developer), Google OAuth setup, Google Sheets Sync (optional), MangaUpdates integration

### Community 102 - "Element Picker"
Cohesion: 0.39
Nodes (3): ElementPicker, handleStartPickingFlow(), pendingPicks

### Community 103 - "Sync Test Servers Docs"
Cohesion: 0.29
Nodes (7): FakeDavServer test fake, sync.live.test.ts (real server test), Nextcloud / ownCloud setup, rclone local test server, Sync test suites, WebDAV server setup, Development commands

### Community 104 - "Settings Sections Docs"
Cohesion: 0.52
Nodes (7): Import from browser bookmarks section, Content Types and Statuses section, Default Bookmark Settings section (popup and context menu defaults), Folder Mapping section (root, aliases, custom rules, sub-folders), Import and Export section (backup, settings, entries, mapping, MAL, developer data), Settings sidebar navigation, Tag Management section (add, edit, merge)

### Community 105 - "Alt Title Background Tests"
Cohesion: 0.29
Nodes (5): scheduleAltTitleLookup(), storedKeyOf(), dragonnap, saved(), store

### Community 106 - "Mode Switcher"
Cohesion: 0.43
Nodes (3): getModeSwitcher(), ModeSwitcher, CurrentTab

### Community 109 - "Sync Troubleshooting Docs"
Cohesion: 0.40
Nodes (6): Browser sync (about 100 KB quota), Library sync (docs), LocalBackend, Switching a device over (merge or use copy), This device only (local backend), Troubleshooting

### Community 110 - "Permissions Docs"
Cohesion: 0.40
Nodes (6): alarms permission, cookies permission, optional_host_permissions, Permissions, RSS Feed Tracking, WebDAV sync (own server)

### Community 111 - "Bookmark Folders"
Cohesion: 0.40
Nodes (6): createBookmark(), createMissingFolders(), findFolderPath(), findNestedFolder(), getBookmarkChildren(), detectFuzzyBookmark()

### Community 112 - "Classic Loading Tests"
Cohesion: 0.33
Nodes (3): fakeElement(), fields, main

### Community 113 - "Subscribable Hint Tests"
Cohesion: 0.33
Nodes (3): button, dot, fakeElement()

### Community 114 - "PR Templates"
Cohesion: 0.40
Nodes (5): Pull Request Template, Testing section (typecheck, vitest, tests added), Included pull requests section, Other changes section (direct commits to release branch), Release PR Template

### Community 116 - "Entry Details Docs"
Cohesion: 0.50
Nodes (4): Alternative titles (Also known as) with online lookup, Cover image changer and crop dialog, Entry details hero (cover, title, properties), Alt title lookup and MangaUpdates feeds settings

### Community 117 - "Reading List Docs"
Cohesion: 0.50
Nodes (4): Add titles dialog (priority and position), Reading list header (auto badge, reload, pick, add), Pick for me dialog, Auto reading list ranking setting

## Knowledge Gaps
- **64 isolated node(s):** `Included pull requests section`, `Other changes section (direct commits to release branch)`, `Testing section (typecheck, vitest, tests added)`, `Smart Detection (title and chapter)`, `Browser sync` (+59 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 680 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Hermidata` connect `Release Schedule and Queue Types` to `MangaUpdates Feed Linker`, `Data Model Versions V1-V3`, `Alt Title Lookup Queue`, `Hermidata Model Core`, `Settings Section Builders`, `Sync Engine`, `Page Entry Points`, `Chapter Detection`, `Sync Settings Handlers`, `Reading List Controller`, `IndexedDB Layer`, `Background RSS Feeds`, `Popup Bookmark Controller`, `Library Item Matching`, `Hermidata Service`, `RSS Notifications`, `Library and RSS Sorting`, `Migrations V3-V11`, `Benchmarks and Fixtures`, `Merge and Conflict Resolution`, `Reading List Ranking`, `Shared Constants`, `Library Bulk Open and Merge`, `Alt Title Backfill`, `Settings Schema Versions`, `Reading Queue`, `Popup Hermidata Controller`, `Reading List Rendering`, `RSS Page Build`, `Bookmarks API`, `Bookmark Tags and Item Chooser`, `Storage Cache Calls`, `Version Type Guards`, `Related Works Linking`, `Sync Test Suites`, `Library Detail Page`, `Novel Status Calculator`, `Past Hermidata Matching`, `Past Hermidata Tests`, `Title Similarity`, `Sync Read and Switch Tests`, `Alt Lookup UI`, `Import Checks`, `Sync Warnings and Limits`, `Raw Feed Culling`, `Library Builder`, `Library Filter Logic`, `RSS Load Tests`, `Raw Feed Migration`, `Element Picker`, `Alt Title Background Tests`, `Generic Controller`?**
  _High betweenness centrality (0.109) - this node is a cross-community bridge._
- **What connects `Included pull requests section`, `Other changes section (direct commits to release branch)`, `Testing section (typecheck, vitest, tests added)` to the rest of the system?**
  _64 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Content Script Feed Detection` be split into smaller, more focused modules?**
  _Cohesion score 0.05045045045045045 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `Benchmarks and Fixtures` to `MangaUpdates Feed Linker`, `Background Context Menus`, `Data Model Versions V1-V3`, `Alt Title Lookup Queue`, `Google Auth and Sheets`, `Settings Section Builders`, `Library Encryption`, `Chapter Detection`, `Sync Settings Handlers`, `Package Dependencies`, `Background RSS Feeds`, `Library Item Matching`, `Hermidata Service`, `RSS Notifications`, `Library and RSS Sorting`, `Release Schedule and Queue Types`, `Keyboard Shortcuts`, `Feed Parsing`, `Reading List Ranking`, `Library Bulk Open and Merge`, `Sync Backend Config`, `Alt Title Backfill`, `Reading Queue`, `WebDAV Backend`, `Storage Cache Calls`, `Version Type Guards`, `Related Works Linking`, `Sync Test Suites`, `Library Detail Page`, `Test DOM Fakes`, `Novel Status Calculator`, `Past Hermidata Matching`, `Fake Alarms and Polling`, `Past Hermidata Tests`, `Title Similarity`, `Storage Migration Entry`, `Settings Migration`, `Sync Read and Switch Tests`, `Bookmark Title Format`, `Search Autocomplete Tests`, `Backend Contract Tests`, `Bookmark Folder Root`, `Feed Fetching`, `Alt Lookup UI`, `Subscribe Preview`, `Import Checks`, `Raw Feed Culling`, `Library Filter Logic`, `RSS Load Tests`, `Raw Feed Migration`, `Bookmark Rename`, `Encryption Tests`, `Alt Title Background Tests`, `Classic Loading Tests`, `Subscribable Hint Tests`, `Listeners`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **Should `MangaUpdates Feed Linker` be split into smaller, more focused modules?**
  _Cohesion score 0.06971153846153846 - nodes in this community are weakly interconnected._
- **Why does `HermidataModel` connect `Hermidata Model Core` to `MangaUpdates Feed Linker`, `Background Context Menus`, `Data Model Versions V1-V3`, `Alt Title Lookup Queue`, `Google Auth and Sheets`, `Settings Section Builders`, `Chapter Detection`, `Reading List Controller`, `IndexedDB Layer`, `Background RSS Feeds`, `Popup Bookmark Controller`, `Library Item Matching`, `Hermidata Service`, `Library and RSS Sorting`, `Release Schedule and Queue Types`, `Benchmarks and Fixtures`, `Keyboard Shortcuts`, `Merge and Conflict Resolution`, `Reading List Ranking`, `Shared Constants`, `Library Bulk Open and Merge`, `Settings Schema Versions`, `Reading Queue`, `Popup Hermidata Controller`, `Reading List Rendering`, `RSS Page Build`, `Bookmarks API`, `Fuzzy Search and Message Types`, `Bookmark Tags and Item Chooser`, `Storage Cache Calls`, `Version Type Guards`, `Related Works Linking`, `Library Detail Page`, `Novel Status Calculator`, `Past Hermidata Matching`, `Past Hermidata Tests`, `Title Similarity`, `Confirm Dialogs`, `Bookmark Title Format`, `Bookmark Writing`, `Bookmark Folder Root`, `Alt Lookup UI`, `Import Checks`, `Library Filter Logic`, `RSS Load Tests`, `Raw Feed Migration`, `Bookmark Rename`, `Element Picker`, `Alt Title Background Tests`, `Mode Switcher`?**
  _High betweenness centrality (0.069) - this node is a cross-community bridge._
- **Should `Background Context Menus` be split into smaller, more focused modules?**
  _Cohesion score 0.05632360471070148 - nodes in this community are weakly interconnected._