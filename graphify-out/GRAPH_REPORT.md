# Graph Report - chore-reduce-logging-d386f0114bfad87d  (2026-11-29)

## Corpus Check
- 268 files · ~194,609 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 4)

## Summary
- 2884 nodes · 8516 edges · 128 communities (108 shown, 20 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 291 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d84f7ae1`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- ElementPicker
- mangaUpdatesFeedLinker.ts
- ErrorMessage.ts
- types/index.ts
- mangaUpdatesFeeds.ts
- HermidataModel
- sheets.ts
- settings/controller.ts
- libraryCrypto.ts
- manifest.json
- HermidataSync
- Storage.ts
- StringOutput.ts
- sync.engine.ts
- ReadingListController
- logConsoleError
- package.json
- rssCache.ts
- BookmarkController
- load.ts
- saveCurrentTab.test.ts
- rssNotify.ts
- rss/controller.ts
- sync.ts
- oldVersions.ts
- fixtures.ts
- core/shortcuts.ts
- Hermidata
- parseXML.ts
- rank.ts
- constants/index.ts
- StatusAndReleaseDateFilters.test.ts
- syncConfig.ts
- background/shortcuts.ts
- migration/Settings.ts
- reading-list/controller.ts
- HermidataController
- render.ts
- BuildRSSController
- bookmarks.ts
- rss.ts
- with
- in/main.ts
- WebDavBackend
- StorageId.test.ts
- HermidataSelector.ts
- Relations.ts
- BrowserSyncBackend
- vitest
- RelatedWorks.test.ts
- FakeElement
- TrimTitle
- NovelStatusCalculator.ts
- compilerOptions
- Overview page (entry detail, Overview.html)
- Past.ts
- TagsSystem
- makeDevice
- feedDetection.ts
- WarningMessage
- .from
- pickerFeedback.ts
- HermidataService
- HermidataSync engine
- getElement
- confirm.ts
- SettingsMigration
- picker.ts
- BookmarkTitle.ts
- SearchAutocompleteListener.test.ts
- Account and Connection section
- InputArraySheetType
- sync.backend.test.ts
- Library page (Library.html)
- steps
- Hermidata browser extension
- fuzzy.ts
- debugLog
- package.mjs
- CustomConfirm.test.ts
- ImportChecks.ts
- SyncDeps
- DualRangeSlider
- sync.encryption.test.ts
- culling.ts
- LibraryBuilder
- ColorPicker
- Accessibility.ts
- Popup page (popup.html)
- FilterMatching.test.ts
- .tryPush
- library/controller.ts
- details.ts
- Classic view (title, chapter, type, status, tags, notes)
- LibraryLazyRender.test.ts
- feeds.ts
- KeyStore
- EventListenerRobustness.test.ts
- Toast
- FakeSyncArea
- SyncBackend interface
- Data & Privacy
- openLink
- WebDAV server setup
- Extension Behavior section
- altTitles.ts
- currentTab.ts
- Settings
- AlarmsLike
- Library sync (docs)
- Permissions
- readingList.ts
- RssSortSelection.test.ts
- MergeRobustness.test.ts
- Release PR Template
- Controller
- Entry details hero (cover, title, properties)
- Reading list header (auto badge, reload, pick, add)
- Listeners.ts
- subscribe.bench.ts
- .renderBody
- .GetLatestRssFeed
- FakeIntersectionObserver
- LibraryEntryLinks.test.ts
- separateProminence.ts
- Picking.test.ts
- SaveNovelQueue.test.ts

## God Nodes (most connected - your core abstractions)
1. `HermidataModel` - 185 edges
2. `Hermidata` - 171 edges
3. `logConsoleError()` - 122 edges
4. `vitest` - 109 edges
5. `HermidataMigration` - 68 edges
6. `HermidataSync` - 61 edges
7. `debugLog()` - 60 edges
8. `Settings` - 57 edges
9. `generateHermidataHash()` - 57 edges
10. `ReadingListController` - 49 edges

## Surprising Connections (you probably didn't know these)
- `WebDAV server setup` --semantically_similar_to--> `WebDAV sync (own server)`  [INFERRED] [semantically similar]
  docs/sync.md → README.md
- `Library encryption` --semantically_similar_to--> `End-to-end encryption (AES-256-GCM)`  [INFERRED] [semantically similar]
  docs/sync.md → README.md
- `service()` --calls--> `HermidataService`  [EXTRACTED]
  tests/popup/saveCurrentTab.test.ts → scripts/popup/in/service.ts
- `savedKeys()` --indirect_call--> `saveHermidata()`  [INFERRED]
  tests/popup/updateChapterProgress.test.ts → scripts/shared/db/Storage.ts
- `adoptMode()` --calls--> `saveSyncConfig()`  [EXTRACTED]
  tests/sync/sync.switch.test.ts → scripts/shared/sync/syncConfig.ts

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
- 3-file cycle: `scripts/shared/db/Storage.ts -> scripts/shared/utils/StringOutput.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/Storage.ts`
- 3-file cycle: `scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/db.ts`
- 3-file cycle: `scripts/background/bookmarks.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/utils/AutoSetAllHermidata.ts -> scripts/background/bookmarks.ts`
- 3-file cycle: `scripts/shared/utils/AutoSetAllHermidata.ts -> scripts/shared/utils/StringOutput.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/utils/AutoSetAllHermidata.ts`
- 3-file cycle: `scripts/shared/db/Storage.ts -> scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/shared/db/Storage.ts`
- 4-file cycle: `scripts/popup/core/ItemResolver.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/Storage.ts -> scripts/popup/core/Past.ts -> scripts/popup/core/ItemResolver.ts`
- 4-file cycle: `scripts/popup/core/Past.ts -> scripts/popup/core/save.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/Storage.ts -> scripts/popup/core/Past.ts`
- 4-file cycle: `scripts/popup/core/Past.ts -> scripts/shared/db/Storage.ts -> scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/popup/core/Past.ts`
- 4-file cycle: `scripts/popup/core/Past.ts -> scripts/shared/utils/StringOutput.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/Storage.ts -> scripts/popup/core/Past.ts`
- 4-file cycle: `scripts/shared/constants/index.ts -> scripts/shared/constants/popup.ts -> scripts/shared/utils/StringOutput.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/constants/index.ts`
- 4-file cycle: `scripts/shared/db/Storage.ts -> scripts/shared/db/db.ts -> scripts/shared/migration/Hermidata.ts -> scripts/shared/utils/HermidataSelector.ts -> scripts/shared/db/Storage.ts`

## Hyperedges (group relationships)
- **Library sync destination choices** — readme_browser_sync, readme_webdav_sync, readme_this_device_only [EXTRACTED 1.00]
- **Popup marker popovers (menu, manager, add marker)** — pages_popup_marker_menu, pages_popup_marker_manager, pages_popup_add_marker [EXTRACTED 1.00]
- **Library sync setup with encryption and merge choice** — pages_settings_library_sync, pages_settings_encryption, pages_settings_sync_choice_dialog, pages_settings_recovery_keys_dialog [EXTRACTED 1.00]
- **SyncBackend implementations** — docs_sync_browsersyncbackend, docs_sync_webdavbackend, docs_sync_localbackend, docs_sync_syncbackend_interface [EXTRACTED 1.00]
- **Library encryption flow** — docs_sync_encryption, scripts_shared_sync_librarycrypto, docs_sync_keystore, docs_sync_recovery_keys, docs_sync_hmenc1_envelope [EXTRACTED 1.00]
- **Bookmark saving and folder mapping flow** — pages_settings_save_target, pages_settings_bookmark_title_format, pages_settings_folder_mapping [INFERRED 0.75]

## Communities (128 total, 20 thin omitted)

### Community 1 - "mangaUpdatesFeedLinker.ts"
Cohesion: 0.06
Nodes (50): fetchFeedText(), fetchWithRetry(), fetchWithTimeout(), rateLimitWait(), tail, withFeedLock(), addCover(), batchFailure() (+42 more)

### Community 2 - "ErrorMessage.ts"
Cohesion: 0.08
Nodes (36): applyContextMenuSetting(), createContextMenu(), initContextMenus(), menuUpdate, refreshContextMenu(), checkFeedsForUpdates(), getCurrentDate(), handleGetLastSync() (+28 more)

### Community 3 - "types/index.ts"
Cohesion: 0.07
Nodes (54): allOlderHermidata, ChipListOptions, CommitChange, CommitOptions, CoverSource, MarkerSortKey, SaveState, SortDirection (+46 more)

### Community 4 - "mangaUpdatesFeeds.ts"
Cohesion: 0.05
Nodes (70): allItems(), BACKFILL_ALARM, countBackfill(), initBackfillAlarm(), readState(), resumeBackfill(), runBackfillBatch(), runBatch() (+62 more)

### Community 5 - "HermidataModel"
Cohesion: 0.07
Nodes (5): ElementPicker, handleStartPickingFlow(), ValueAtPath, HermidataModel, createItem()

### Community 6 - "sheets.ts"
Cohesion: 0.08
Nodes (39): BackgroundStorageItems, clearToken(), getToken(), signIn(), shouldReplaceOrBlock(), isSheetArray(), returnExistingRowInfo(), apiFetch() (+31 more)

### Community 7 - "settings/controller.ts"
Cohesion: 0.05
Nodes (8): BuildController, prefersReducedMotion(), withViewTransition(), FakeFileReader, Handlers, item(), readers, state

### Community 8 - "libraryCrypto.ts"
Cohesion: 0.11
Nodes (43): IdbKeyStore (keyStore.ts), assertHeader(), base32(), checkPassphrase(), createEncryption(), DEFAULT_PBKDF2_ITERATIONS, enc, ENVELOPE_PREFIX (+35 more)

### Community 9 - "manifest.json"
Cohesion: 0.05
Nodes (45): action, default_icon, default_popup, author, background, scripts, service_worker, type (+37 more)

### Community 11 - "Storage.ts"
Cohesion: 0.10
Nodes (23): handleNavigation(), adoptStored(), dbAccess, getLastFilter(), getLastLibraryFilters(), getLastLibrarySortOption(), getLastSortOption(), isStorageCall() (+15 more)

### Community 12 - "StringOutput.ts"
Cohesion: 0.09
Nodes (27): pendingPicks, settlePick(), waitForPick(), CHAPTER_KEYWORDS, ChapterResult, ChapterSource, convertCjkNumerals(), dedupeContainerTexts() (+19 more)

### Community 13 - "sync.engine.ts"
Cohesion: 0.07
Nodes (46): handleRefreshSync(), handleSetSyncBackend(), handleSetSyncEncryption(), handleSyncLocalChange(), handleSyncRecordDelete(), Respond, backendEnv(), compareText() (+38 more)

### Community 14 - "ReadingListController"
Cohesion: 0.12
Nodes (6): plural(), ReadingListController, open(), requireElement(), resetCovers(), QueueFilters

### Community 15 - "logConsoleError"
Cohesion: 0.10
Nodes (47): dbDeleteImage(), dbGetAllImages(), dbGetImage(), dbSaveAllImages(), dbSaveImage(), deleteRawFeed(), exportAll(), exportHermidataOnly() (+39 more)

### Community 16 - "package.json"
Cohesion: 0.06
Nodes (36): author, dependencies, fast-xml-parser@^5.11.1, idb@^8.0.3, @jaames/iro@^5.5.2, description, devDependencies, concurrently@^10.0.5 (+28 more)

### Community 17 - "rssCache.ts"
Cohesion: 0.13
Nodes (26): initFeedListeners(), settingsChanged(), runCheck(), findPaths(), getRssData(), handleBuildAndSaveRawFeeds(), handleGetAllPossiblePaths(), handleGetRSS() (+18 more)

### Community 18 - "BookmarkController"
Cohesion: 0.12
Nodes (3): BookmarkController, ConsoleMessage, ErrorMessage

### Community 19 - "load.ts"
Cohesion: 0.08
Nodes (39): PastHermidataPromptOptions, appendAltTitle(), createSeparateItem(), getPagePosition(), makeHermidata(), updateChapterProgress(), SaveTargetExecutor, clearNotifications() (+31 more)

### Community 20 - "saveCurrentTab.test.ts"
Cohesion: 0.17
Nodes (8): NoPastFoundError, UnsureMatchError, createSaved(), manga, novel, service(), settings, store

### Community 21 - "rssNotify.ts"
Cohesion: 0.14
Nodes (27): createItemNotification(), createSummaryNotification(), initRssNotificationClicks(), itemNotificationText(), notificationType(), notifyNewReleases(), openAndClear(), summaryNotificationText() (+19 more)

### Community 23 - "sync.ts"
Cohesion: 0.08
Nodes (11): Capabilities, PassphraseSlot, PullOutcome, RecoverySlot, SyncClientMessage, SyncDeps, SyncOwner, SyncStatus (+3 more)

### Community 24 - "oldVersions.ts"
Cohesion: 0.08
Nodes (29): BookmarkV1, BookmarkV2, BookmarkV3, BookmarkV4, BookmarkV5, ChapterV3, ChapterV4V5, ChapterV7Plus (+21 more)

### Community 25 - "fixtures.ts"
Cohesion: 0.23
Nodes (17): altTitlesOf(), clearTitleCaches(), COVER_STEP_MS, feedItem(), itemAt(), LibraryOptions, makeLibrary(), makeRawFeed() (+9 more)

### Community 26 - "core/shortcuts.ts"
Cohesion: 0.12
Nodes (27): clearPendingSequence(), closeWindow(), completesSequence(), db, focusOnSearchBar(), isTyping(), loadShortcutSettings(), openExtensionPage() (+19 more)

### Community 27 - "Hermidata"
Cohesion: 0.10
Nodes (12): HermidataMigration, FeedV1, HermidataV11, HermidataV12, RawFeedV1, Feed, Hermidata, RawFeed (+4 more)

### Community 28 - "parseXML.ts"
Cohesion: 0.18
Nodes (21): AtomFeedBody, AtomLink, authorOf(), categoriesOf(), entriesOf(), FeedItemRaw, getLatestToken(), imageOf() (+13 more)

### Community 29 - "rank.ts"
Cohesion: 0.12
Nodes (26): bandCount(), getActiveStatus(), getPriorityBand(), priorityOf(), activePin(), byBacklog(), byRelease(), describe() (+18 more)

### Community 30 - "constants/index.ts"
Cohesion: 0.16
Nodes (22): AllSorts, CONTENT_RATING, CONTENT_RATING_MAP, DEFAULT_NOVEL_STATUSES, DEFAULT_NOVEL_TYPES, DEFAULT_READ_STATUSES, DEFAULT_SORT, DEFAULT_TAG_COLOURS (+14 more)

### Community 31 - "StatusAndReleaseDateFilters.test.ts"
Cohesion: 0.12
Nodes (6): Builder, FakeNode, isShown(), Logic, makeItem(), makeLogic()

### Community 32 - "syncConfig.ts"
Cohesion: 0.11
Nodes (25): LocalBackend, BackendEnv, createBackend(), createWebDavBackend(), DEFAULT_SYNC_CONFIG, describeTarget(), isLocalOrPrivateHost(), LEGACY_SYNC_CONFIG (+17 more)

### Community 33 - "background/shortcuts.ts"
Cohesion: 0.17
Nodes (18): ActiveWebTab, Command, getActiveWebTab(), initShortcuts(), isCommand(), notifyAmbiguous(), notifyNoPast(), notifyPartialSave() (+10 more)

### Community 34 - "migration/Settings.ts"
Cohesion: 0.11
Nodes (26): DefaultChoice_V5, FolderEntry, oldFolderMapping, oldSettingsV4, oldSettingsV5, oldSettingsV6, oldSettingsV7, oldSettingsV8 (+18 more)

### Community 35 - "reading-list/controller.ts"
Cohesion: 0.20
Nodes (23): addToQueue(), clampPriority(), FINISHED_STATUSES, getQueue(), isQueueable(), isQueued(), moveInQueue(), normaliseQueue() (+15 more)

### Community 36 - "HermidataController"
Cohesion: 0.16
Nodes (3): capitalizeFirstLetterOfString(), HermidataController, reportSaveError()

### Community 37 - "render.ts"
Cohesion: 0.23
Nodes (26): buildAddRow(), buildCover(), buildGroupDivider(), buildHandle(), buildMenu(), buildMeta(), buildPickCard(), buildPriority() (+18 more)

### Community 39 - "bookmarks.ts"
Cohesion: 0.11
Nodes (33): addBookmark(), createBookmark(), createMissingFolders(), createNestedFolders(), findFolderPath(), findNodeByTitle(), FOLDER_ROOT_ID, getBookmarkChildren() (+25 more)

### Community 40 - "rss.ts"
Cohesion: 0.08
Nodes (24): AllSortsType, CancelPickingMessage, ChildInfo, ElementAttribute, ElementPickedMessage, ExceptionSortsType, FilterClassName, FilterName (+16 more)

### Community 41 - "with"
Cohesion: 0.07
Nodes (26): runs-on, steps, timeout-minutes, concurrency, cancel-in-progress, group, jobs, check (+18 more)

### Community 42 - "in/main.ts"
Cohesion: 0.09
Nodes (17): setClassicLoading(), chooseItem(), createOption(), describeCandidate(), formatDate(), getHost(), setSubscribableHint(), db (+9 more)

### Community 43 - "WebDavBackend"
Cohesion: 0.13
Nodes (13): basicAuth(), isHashVersion(), isStrong(), sha256Hex(), WebDavBackend, ConnectionTest, WebDavConfig, ConflictError (+5 more)

### Community 44 - "StorageId.test.ts"
Cohesion: 0.18
Nodes (17): dbUpdateImageKey(), deleteHermidata(), putHermidata(), moveHermidata(), removeHermidata(), retargetLinks(), saveAllHermidata(), storageCalls (+9 more)

### Community 45 - "HermidataSelector.ts"
Cohesion: 0.12
Nodes (20): getRootByTitle(), HERMIDATA_VERSION, HermidataSchema, isHermidataV1(), isHermidataV10(), isHermidataV12(), isHermidataV2(), isHermidataV3() (+12 more)

### Community 46 - "Relations.ts"
Cohesion: 0.21
Nodes (20): linkAsSameStory(), linkHermidata(), unlinkHermidata(), Relation, applyGroupRoles(), findRelatedGroup(), getRelatedWorks(), groupRoles() (+12 more)

### Community 47 - "BrowserSyncBackend"
Cohesion: 0.13
Nodes (8): BrowserSyncBackend, bytesNeeded(), itemBytes(), Items, KEPT_KEYS, LEGACY_SHEET_URL_KEY, Meta, splitChunks()

### Community 48 - "vitest"
Cohesion: 0.10
Nodes (32): vitest, SYNC_STATUS_KEY, pair(), tie(), withNotes(), currentVersionOnly(), fromNewerBuild(), olderDeviceJoins() (+24 more)

### Community 49 - "RelatedWorks.test.ts"
Cohesion: 0.09
Nodes (10): LookupPatch, createPage(), createPanel(), element(), MATCH, mocks, createHermidata(), createEntry() (+2 more)

### Community 51 - "TrimTitle"
Cohesion: 0.16
Nodes (10): CurrentTab, RegexConfig, TrimmedTitle, TrimTitle, isChapterLike(), isSpecialMarker(), isSubTitle(), hasChapter() (+2 more)

### Community 52 - "NovelStatusCalculator.ts"
Cohesion: 0.11
Nodes (24): AutoReadingListSettings, AutoSetStatusMode, AutoSetStatusSettings, LegacyAutoSetStatusSettings, AutoStatus, DEFAULT_STATUS_THRESHOLDS, evaluateStatus(), FALLBACK_STATUS_THRESHOLD (+16 more)

### Community 53 - "compilerOptions"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, forceConsistentCasingInFileNames, lib, module, moduleDetection, moduleResolution (+13 more)

### Community 54 - "Overview page (entry detail, Overview.html)"
Cohesion: 0.12
Nodes (20): general/errors.css, general/prompts.css, general/theme.css, general/transitions.css, overview/base.css, overview/content.css, overview/editing.css, reading-list/base.css (+12 more)

### Community 55 - "Past.ts"
Cohesion: 0.09
Nodes (22): getHost(), getMatchConfidence(), MATCH_MARGIN, MIN_MATCH_SCORE, resolveItem(), scoreCandidate(), seriesUrlSimilarity(), CalcDiff() (+14 more)

### Community 56 - "TagsSystem"
Cohesion: 0.18
Nodes (4): getRandomColor(), TagAutocomplete, TagsSystem, getAllTags()

### Community 57 - "makeDevice"
Cohesion: 0.13
Nodes (7): cloudContents(), Device, ids(), clone(), FakeLocalArea, makeDevice(), MemoryKeyStore

### Community 58 - "feedDetection.ts"
Cohesion: 0.19
Nodes (7): FeedDetection, RawScrapedItem, RawScrappedFeed, resolveHref(), isDisconnected(), sendToBackground(), sendMessage

### Community 59 - "WarningMessage"
Cohesion: 0.13
Nodes (6): notifySyncLocked(), notifySyncNearlyFull(), notifySyncTooBig(), BuildElement, Messaging, WarningMessage

### Community 60 - ".from"
Cohesion: 0.11
Nodes (16): createHermidata(), pageFor(), createItem(), createCurrent(), createSaved(), manga, novel, store (+8 more)

### Community 61 - "pickerFeedback.ts"
Cohesion: 0.19
Nodes (8): PickedElementData, PICKER_PANEL_ID, dedupeContainerTexts(), getMultipleTitles(), isConcatenationOfOthers(), PickerFeedbackCallbacks, PickerFeedbackController, PickerFeedbackView

### Community 62 - "HermidataService"
Cohesion: 0.16
Nodes (7): HermidataService, PartialSaveError, service(), createPage(), settings, store, storedId

### Community 63 - "HermidataSync engine"
Cohesion: 0.15
Nodes (15): Conflict resolution (most recent edit wins), Library encryption, HermidataSync engine, HMENC1 encrypted envelope, LibraryEncryption settings card, LibrarySync settings card, Per-device state (storage.local keys), Recovery keys (+7 more)

### Community 64 - "getElement"
Cohesion: 0.14
Nodes (10): RssBuild, getHermidataNotification(), getHermidataWithRssFromBackground(), RSS_CHANGED_EVENT, RSS, setActiveModeButton(), RSSData, RssDOM (+2 more)

### Community 65 - "confirm.ts"
Cohesion: 0.24
Nodes (14): activateOther(), activateSetup(), confirmMigrationPrompt(), createDialog(), customConfirm(), customPrompt(), deactivateOther(), deactivateSetup() (+6 more)

### Community 66 - "SettingsMigration"
Cohesion: 0.20
Nodes (3): SettingsMigration, FolderMapping, { setSettings }

### Community 67 - "picker.ts"
Cohesion: 0.14
Nodes (13): feedDetector, CancelPickingMessage, ChildInfo, ElementAttribute, ElementPickedMessage, ElementPickerCallbacks, NAVIGATION_KEYS, PickingCancelledMessage (+5 more)

### Community 68 - "BookmarkTitle.ts"
Cohesion: 0.21
Nodes (17): countBookmarkRenames(), findBookmarksToRename(), renameBookmarks(), BOOKMARK_TITLE_PLACEHOLDERS, bookmarkTitleValues(), escapeRegExp(), extractTitleFromFormattedBookmark(), formatBookmarkTitle() (+9 more)

### Community 69 - "SearchAutocompleteListener.test.ts"
Cohesion: 0.13
Nodes (5): FakeDocument, fakeDocument, FakeElement, searchInput, SearchWiring

### Community 70 - "Account and Connection section"
Cohesion: 0.29
Nodes (8): Spreadsheet URL prompt, Account and Connection section, Optional sync encryption card (passphrase, recovery keys), Google Spreadsheet and account card, Library sync card (browser sync, WebDAV, local), Recovery keys dialog, Sync merge or adopt choice dialog, Deletion memory (tombstone TTL)

### Community 73 - "Library page (Library.html)"
Cohesion: 0.18
Nodes (13): general/buttons.css, library/base.css, library/feed.css, library/merge.css, library/merger.css, Library page (Library.html), Bulk open confirm prompt (customConfirm), Library entries container with view mode toggle (+5 more)

### Community 74 - "steps"
Cohesion: 0.15
Nodes (12): runs-on, steps, HEAD_REF, jobs, check-source-branch, name, on, pull_request (+4 more)

### Community 75 - "Hermidata browser extension"
Cohesion: 0.21
Nodes (13): Browser bookmark integration, Browser sync, Firefox permanent install via policies, Hermidata browser extension, Installation (packaged release), Library Sync, Local IndexedDB library, Marker System (+5 more)

### Community 76 - "fuzzy.ts"
Cohesion: 0.15
Nodes (13): findNestedFolder(), getFolderRootId(), bestTitleSimilarity(), detectFuzzyBookmark(), detectFuzzyHermidata(), fuzzyCache, getFolderPathsFromMapping(), hasRelatedBookmark() (+5 more)

### Community 77 - "debugLog"
Cohesion: 0.25
Nodes (6): getAllHermidata(), setSettings(), MigrationDb, runFeedsSeenMigration(), loadSyncConfig(), debugLog()

### Community 78 - "package.mjs"
Cohesion: 0.17
Nodes (11): buildZip(), dosDateTime(), EXCLUDE, files, INCLUDE, listFiles(), outDir, outFile (+3 more)

### Community 79 - "CustomConfirm.test.ts"
Cohesion: 0.17
Nodes (3): dialog(), FakeNode, nodesOf()

### Community 80 - "ImportChecks.ts"
Cohesion: 0.39
Nodes (9): countItems(), ImportError, importResultText(), isPlainObject(), looksLikeHermidata(), mergeSection(), parseHermidataImport(), parseSettingsImport() (+1 more)

### Community 81 - "SyncDeps"
Cohesion: 0.17
Nodes (5): compareEdits(), deletedAfter(), SyncDeps, ts(), withLocalRssCache()

### Community 83 - "sync.encryption.test.ts"
Cohesion: 0.08
Nodes (18): POLL_ALARM, Device, FAST, pair(), puts(), unlock(), AlarmListener, asFolder() (+10 more)

### Community 84 - "culling.ts"
Cohesion: 0.27
Nodes (9): cull(), isCooledDown(), runCull(), schedule(), scheduleCull(), cullRawFeeds(), browser, { cullRawFeeds } (+1 more)

### Community 87 - "Accessibility.ts"
Cohesion: 0.20
Nodes (6): InteractiveRole, makeButtonLike(), makeSortOption(), makeTriStateOption(), TRI_STATE_LABEL, wired

### Community 88 - "Popup page (popup.html)"
Cohesion: 0.10
Nodes (21): general/context-menu.css, general/dual-range-slider.css, general/loading.css, marker/add-marker-menu.css, marker/general.css, marker/main-menu.css, marker/manager-menu.css, popup/classic.css (+13 more)

### Community 89 - "FilterMatching.test.ts"
Cohesion: 0.22
Nodes (4): isShown(), Logic, makeItem(), makeLogic()

### Community 90 - ".tryPush"
Cohesion: 0.21
Nodes (3): headerRev(), toKb(), PushOutcome

### Community 92 - "details.ts"
Cohesion: 0.21
Nodes (4): Controller, ensureEntryExists(), getIdFromUrl(), resolveIdRedirect()

### Community 93 - "Classic view (title, chapter, type, status, tags, notes)"
Cohesion: 0.22
Nodes (10): Markers card (search and sort), Add marker popover, Classic view (title, chapter, type, status, tags, notes), Marker manager popover, Marker menu popover, RSS link state indicator, RSS view (subscribe, notifications, entries, sync), Save and save as separate item actions (+2 more)

### Community 94 - "LibraryLazyRender.test.ts"
Cohesion: 0.29
Nodes (8): coversOf(), coverStep(), LIBRARY_SIZES, stubLibraryPage(), drawFirstScreen(), coversLoaded(), drawLibrary(), library

### Community 95 - "feeds.ts"
Cohesion: 0.15
Nodes (23): looksLikeHtml(), applyFeedExtras(), applyToItem(), ensureRssAlarm(), fetchAllFeeds(), initFeeds(), RSS_CHECK_ALARM, getAllHermidata() (+15 more)

### Community 96 - "KeyStore"
Cohesion: 0.20
Nodes (3): idb, IdbKeyStore, KeyStore

### Community 97 - "EventListenerRobustness.test.ts"
Cohesion: 0.17
Nodes (4): createItem(), createStored(), Internals, page

### Community 98 - "Toast"
Cohesion: 0.35
Nodes (3): Toast, dismiss(), onKeyDown()

### Community 100 - "SyncBackend interface"
Cohesion: 0.25
Nodes (8): Adding a backend, Backend contract (read/write/watch), BrowserSyncBackend, ETag / If-Match conditional writes, Sync types (SyncBackend, RemoteBlob, WriteResult, SyncBackendConfig), SyncBackend interface, Test connection, WebDavBackend

### Community 101 - "Data & Privacy"
Cohesion: 0.25
Nodes (8): Security and privacy, Notes for store listing and privacy policy, Data & Privacy, declarativeNetRequestWithHostAccess permission, Installation (Developer), Google OAuth setup, Google Sheets Sync (optional), MangaUpdates integration

### Community 102 - "openLink"
Cohesion: 0.24
Nodes (10): createTabForLocation(), openInSameContainer(), openInSpecificYPosition(), cleanup(), onRemoved(), onUpdated(), openLink(), assign (+2 more)

### Community 103 - "WebDAV server setup"
Cohesion: 0.29
Nodes (7): FakeDavServer test fake, sync.live.test.ts (real server test), Nextcloud / ownCloud setup, rclone local test server, Sync test suites, WebDAV server setup, Development commands

### Community 104 - "Extension Behavior section"
Cohesion: 0.24
Nodes (13): Auto-subscribe bookmarks with similarity threshold, Bookmark title format editor, Import from browser bookmarks section, Content Types and Statuses section, Default Bookmark Settings section (popup and context menu defaults), Extension Behavior section, Folder Mapping section (root, aliases, custom rules, sub-folders), Import and Export section (backup, settings, entries, mapping, MAL, developer data) (+5 more)

### Community 105 - "altTitles.ts"
Cohesion: 0.21
Nodes (9): enqueue(), pause(), queue, scheduleAltTitleLookup(), storedKeyOf(), waiting, dragonnap, saved() (+1 more)

### Community 106 - "currentTab.ts"
Cohesion: 0.25
Nodes (5): getCurrentTabInfo(), toCurrentTab(), getModeSwitcher(), ModeSwitcher, env

### Community 107 - "Settings"
Cohesion: 0.13
Nodes (13): Build, defaultSettings, getGoogleSheetURL(), getSpreadsheetUrl(), migrateStandaloneSheetUrl(), resetSettings(), setSpreadsheetUrl(), sheetUrlInput() (+5 more)

### Community 109 - "Library sync (docs)"
Cohesion: 0.40
Nodes (6): Browser sync (about 100 KB quota), Library sync (docs), LocalBackend, Switching a device over (merge or use copy), This device only (local backend), Troubleshooting

### Community 110 - "Permissions"
Cohesion: 0.40
Nodes (6): alarms permission, cookies permission, optional_host_permissions, Permissions, RSS Feed Tracking, WebDAV sync (own server)

### Community 111 - "readingList.ts"
Cohesion: 0.20
Nodes (9): AutoRowOptions, GrabbedRow, PickActions, QueueIconName, QueueProgress, ReadingGroup, RowActions, RowOptions (+1 more)

### Community 112 - "RssSortSelection.test.ts"
Cohesion: 0.25
Nodes (5): Filters, FakeRow, setup(), SortLogicUnderTest, SORTS

### Community 114 - "Release PR Template"
Cohesion: 0.40
Nodes (5): Pull Request Template, Testing section (typecheck, vitest, tests added), Included pull requests section, Other changes section (direct commits to release branch), Release PR Template

### Community 116 - "Entry details hero (cover, title, properties)"
Cohesion: 0.50
Nodes (4): Alternative titles (Also known as) with online lookup, Cover image changer and crop dialog, Entry details hero (cover, title, properties), Alt title lookup and MangaUpdates feeds settings

### Community 117 - "Reading list header (auto badge, reload, pick, add)"
Cohesion: 0.50
Nodes (4): Add titles dialog (priority and position), Reading list header (auto badge, reload, pick, add), Pick for me dialog, Auto reading list ranking setting

### Community 119 - "subscribe.bench.ts"
Cohesion: 0.13
Nodes (10): makeRawFeeds(), makeUnmatchedFeeds(), store, SubscribeInternals, library, linked, rawFeeds, store (+2 more)

### Community 121 - ".renderBody"
Cohesion: 0.29
Nodes (4): optionsFor(), describeRow(), startOfDay(), RankedRow

### Community 125 - "separateProminence.ts"
Cohesion: 0.60
Nodes (3): getSeparateProminence(), SeparateProminenceState, matched

### Community 126 - "Picking.test.ts"
Cohesion: 0.40
Nodes (3): Listener, picked, runtime

### Community 127 - "SaveNovelQueue.test.ts"
Cohesion: 0.40
Nodes (3): args, atChapter(), sheet

## Knowledge Gaps
- **64 isolated node(s):** `Sync types (SyncBackend, RemoteBlob, WriteResult, SyncBackendConfig)`, `Adding a backend`, `Backend contract (read/write/watch)`, `Notes for store listing and privacy policy`, `FakeDavServer test fake` (+59 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 733 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **20 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `mangaUpdatesFeedLinker.ts`, `ErrorMessage.ts`, `types/index.ts`, `mangaUpdatesFeeds.ts`, `sheets.ts`, `settings/controller.ts`, `libraryCrypto.ts`, `StringOutput.ts`, `sync.engine.ts`, `logConsoleError`, `package.json`, `rssCache.ts`, `load.ts`, `saveCurrentTab.test.ts`, `rssNotify.ts`, `rss/controller.ts`, `fixtures.ts`, `core/shortcuts.ts`, `parseXML.ts`, `rank.ts`, `StatusAndReleaseDateFilters.test.ts`, `syncConfig.ts`, `reading-list/controller.ts`, `in/main.ts`, `WebDavBackend`, `StorageId.test.ts`, `HermidataSelector.ts`, `Relations.ts`, `BrowserSyncBackend`, `RelatedWorks.test.ts`, `NovelStatusCalculator.ts`, `Past.ts`, `makeDevice`, `feedDetection.ts`, `.from`, `HermidataService`, `SettingsMigration`, `BookmarkTitle.ts`, `SearchAutocompleteListener.test.ts`, `sync.backend.test.ts`, `fuzzy.ts`, `CustomConfirm.test.ts`, `ImportChecks.ts`, `sync.encryption.test.ts`, `culling.ts`, `FilterMatching.test.ts`, `library/controller.ts`, `LibraryLazyRender.test.ts`, `EventListenerRobustness.test.ts`, `openLink`, `altTitles.ts`, `currentTab.ts`, `Settings`, `RssSortSelection.test.ts`, `MergeRobustness.test.ts`, `Listeners.ts`, `subscribe.bench.ts`, `LibraryEntryLinks.test.ts`, `separateProminence.ts`, `Picking.test.ts`, `SaveNovelQueue.test.ts`?**
  _High betweenness centrality (0.111) - this node is a cross-community bridge._
- **What connects `Sync types (SyncBackend, RemoteBlob, WriteResult, SyncBackendConfig)`, `Adding a backend`, `Backend contract (read/write/watch)` to the rest of the system?**
  _64 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `mangaUpdatesFeedLinker.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06105834464043419 - nodes in this community are weakly interconnected._
- **Why does `Hermidata` connect `Hermidata` to `mangaUpdatesFeedLinker.ts`, `types/index.ts`, `mangaUpdatesFeeds.ts`, `HermidataModel`, `settings/controller.ts`, `HermidataSync`, `Storage.ts`, `StringOutput.ts`, `sync.engine.ts`, `ReadingListController`, `logConsoleError`, `rssCache.ts`, `load.ts`, `saveCurrentTab.test.ts`, `rssNotify.ts`, `rss/controller.ts`, `sync.ts`, `oldVersions.ts`, `fixtures.ts`, `rank.ts`, `constants/index.ts`, `StatusAndReleaseDateFilters.test.ts`, `migration/Settings.ts`, `reading-list/controller.ts`, `HermidataController`, `render.ts`, `BuildRSSController`, `in/main.ts`, `StorageId.test.ts`, `HermidataSelector.ts`, `Relations.ts`, `vitest`, `RelatedWorks.test.ts`, `NovelStatusCalculator.ts`, `Past.ts`, `.from`, `HermidataService`, `getElement`, `ImportChecks.ts`, `SyncDeps`, `sync.encryption.test.ts`, `culling.ts`, `LibraryBuilder`, `FilterMatching.test.ts`, `library/controller.ts`, `details.ts`, `LibraryLazyRender.test.ts`, `feeds.ts`, `EventListenerRobustness.test.ts`, `altTitles.ts`, `readingList.ts`, `MergeRobustness.test.ts`, `Controller`, `subscribe.bench.ts`, `.renderBody`, `SaveNovelQueue.test.ts`?**
  _High betweenness centrality (0.077) - this node is a cross-community bridge._
- **Should `ErrorMessage.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0783673469387755 - nodes in this community are weakly interconnected._
- **Why does `HermidataModel` connect `HermidataModel` to `mangaUpdatesFeedLinker.ts`, `ErrorMessage.ts`, `types/index.ts`, `mangaUpdatesFeeds.ts`, `sheets.ts`, `settings/controller.ts`, `StringOutput.ts`, `logConsoleError`, `rssCache.ts`, `BookmarkController`, `load.ts`, `saveCurrentTab.test.ts`, `rss/controller.ts`, `fixtures.ts`, `core/shortcuts.ts`, `Hermidata`, `rank.ts`, `constants/index.ts`, `StatusAndReleaseDateFilters.test.ts`, `background/shortcuts.ts`, `reading-list/controller.ts`, `HermidataController`, `render.ts`, `BuildRSSController`, `bookmarks.ts`, `in/main.ts`, `StorageId.test.ts`, `HermidataSelector.ts`, `Relations.ts`, `RelatedWorks.test.ts`, `TrimTitle`, `NovelStatusCalculator.ts`, `Past.ts`, `.from`, `HermidataService`, `getElement`, `confirm.ts`, `BookmarkTitle.ts`, `InputArraySheetType`, `fuzzy.ts`, `ImportChecks.ts`, `FilterMatching.test.ts`, `library/controller.ts`, `details.ts`, `LibraryLazyRender.test.ts`, `EventListenerRobustness.test.ts`, `altTitles.ts`, `currentTab.ts`, `readingList.ts`, `subscribe.bench.ts`, `.GetLatestRssFeed`, `LibraryEntryLinks.test.ts`, `SaveNovelQueue.test.ts`?**
  _High betweenness centrality (0.065) - this node is a cross-community bridge._
- **Should `types/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06545879602571596 - nodes in this community are weakly interconnected._