# Graph Report - chore-store-manifest-fi-bd7254c879c9146a  (2026-11-29)

## Corpus Check
- 268 files · ~194,917 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 4)

## Summary
- 2889 nodes · 8405 edges · 135 communities (116 shown, 19 thin omitted)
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
- altTitleLookup.ts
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
- feeds.ts
- BookmarkController
- load.ts
- service.ts
- rssNotify.ts
- rss/controller.ts
- readingList.ts
- oldVersions.ts
- fixtures.ts
- core/shortcuts.ts
- Hermidata
- parseXML.ts
- rank.ts
- constants/index.ts
- StatusAndReleaseDateFilters.test.ts
- syncConfig.ts
- altTitleBackfill.ts
- AnyNovelType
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
- details.ts
- LibraryLazyRender.test.ts
- TrimTitle
- NovelStatusCalculator.ts
- compilerOptions
- Overview page (entry detail, Overview.html)
- PastHermidata
- Tags.ts
- makeDevice
- sync.encryption.test.ts
- Messaging
- .from
- CalcDiff
- getSettings
- HermidataSync engine
- rss/main.ts
- setElement
- SettingsMigration
- rssCache.ts
- .GetUrl
- SearchAutocompleteListener.test.ts
- Extension Behavior section
- background/shortcuts.ts
- sync.backend.test.ts
- Library page (Library.html)
- steps
- Hermidata browser extension
- bookmarkFolderRoot.test.ts
- feedFetch.ts
- AltLookupSave.test.ts
- RawFeed
- ImportChecks.ts
- SyncDeps
- DualRangeSlider
- feedDetection.ts
- culling.ts
- Settings
- ColorPicker
- Accessibility.ts
- Popup page (popup.html)
- FilterMatching.test.ts
- pickerFeedback.ts
- IdRekeyFlows.test.ts
- Settings page (settings.html)
- Classic view (title, chapter, type, status, tags, notes)
- sources.ts
- HermidataService
- KeyStore
- syncSettings.ts
- picker.ts
- sync.ts
- SyncBackend interface
- Data & Privacy
- picking.ts
- WebDAV server setup
- Settings sidebar navigation
- AltTitleBackground.test.ts
- .tryPush
- Build
- package.mjs
- Library sync (docs)
- Permissions
- contextMenus.ts
- FakeElement
- Toast
- Release PR Template
- Controller
- Entry details hero (cover, title, properties)
- Reading list header (auto badge, reload, pick, add)
- Listeners.ts
- subscribe.bench.ts
- .getAllHermidata
- scripts
- package-source.mjs
- library/controller.ts
- SyncDeps
- dependencies
- MergeRobustness.test.ts
- .renderBody
- getAllHermidata
- BulkOpen.test.ts
- ref_node_path
- openInSpecificYPosition
- OpenLink.test.ts
- engines

## God Nodes (most connected - your core abstractions)
1. `HermidataModel` - 185 edges
2. `Hermidata` - 171 edges
3. `logConsoleError()` - 122 edges
4. `vitest` - 109 edges
5. `HermidataMigration` - 68 edges
6. `HermidataSync` - 61 edges
7. `Settings` - 57 edges
8. `generateHermidataHash()` - 57 edges
9. `ReadingListController` - 49 edges
10. `PastHermidata` - 47 edges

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

## Communities (135 total, 19 thin omitted)

### Community 1 - "mangaUpdatesFeedLinker.ts"
Cohesion: 0.07
Nodes (47): addCover(), clearAlarm(), ensureAlarm(), getRetryAfter(), idleProgress, initMangaUpdatesFeedAlarm(), kickMangaUpdatesFeeds(), MANGAUPDATES_ALARM (+39 more)

### Community 2 - "ErrorMessage.ts"
Cohesion: 0.10
Nodes (20): allowMangaUpdatesRequests(), getCurrentTab(), showNotice(), AlarmListener, initSyncAlarmListener(), listeners, checkSyncQuota(), getMaxByteCount() (+12 more)

### Community 3 - "types/index.ts"
Cohesion: 0.06
Nodes (58): MATCH_MARGIN, MIN_MATCH_SCORE, getSeparateProminence(), allOlderHermidata, HermidataV3, ChipListOptions, CommitChange, CommitOptions (+50 more)

### Community 4 - "altTitleLookup.ts"
Cohesion: 0.12
Nodes (30): enqueue(), lookUp(), pause(), queue, waiting, applyPatch(), checkedNow(), findPatch() (+22 more)

### Community 5 - "HermidataModel"
Cohesion: 0.06
Nodes (5): resolveCover(), updateFeed(), ValueAtPath, HermidataModel, createItem()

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
Cohesion: 0.04
Nodes (48): action, default_icon, default_popup, author, background, scripts, service_worker, type (+40 more)

### Community 11 - "Storage.ts"
Cohesion: 0.09
Nodes (30): defaultSettings, adoptStored(), dbAccess, getGoogleSheetURL(), getLastFilter(), getLastLibraryFilters(), getLastLibrarySortOption(), getLastSortOption() (+22 more)

### Community 12 - "StringOutput.ts"
Cohesion: 0.11
Nodes (26): CHAPTER_KEYWORDS, ChapterResult, ChapterSource, convertCjkNumerals(), dedupeContainerTexts(), detectChapter(), drawIcon(), extractChapterFromFeedItemTitle() (+18 more)

### Community 13 - "sync.engine.ts"
Cohesion: 0.10
Nodes (31): backendEnv(), compareText(), decodePayload(), encodePayload(), getDeviceId(), gunzipB64(), gzipB64(), id (+23 more)

### Community 14 - "ReadingListController"
Cohesion: 0.12
Nodes (6): plural(), ReadingListController, open(), requireElement(), resetCovers(), QueueFilters

### Community 15 - "logConsoleError"
Cohesion: 0.11
Nodes (39): handleBuildAndSaveRawFeeds(), dbDeleteImage(), dbGetAllImages(), dbGetImage(), dbSaveAllImages(), dbSaveImage(), deleteRawFeed(), exportAll() (+31 more)

### Community 16 - "package.json"
Cohesion: 0.13
Nodes (19): author, description, devDependencies, concurrently@^10.0.5, @types/chrome@^0.1.40, @types/firefox-webext-browser@^143.0.0, @types/node@^25.6.0, typescript@^6.0.2 (+11 more)

### Community 17 - "feeds.ts"
Cohesion: 0.16
Nodes (23): applyFeedExtras(), applyToItem(), ensureRssAlarm(), initFeedListeners(), settingsChanged(), initFeeds(), RSS_CHECK_ALARM, runCheck() (+15 more)

### Community 18 - "BookmarkController"
Cohesion: 0.12
Nodes (3): BookmarkController, ConsoleMessage, ErrorMessage

### Community 19 - "load.ts"
Cohesion: 0.12
Nodes (36): CalcDiffCache, detectAltTitleNeeded(), appendAltTitle(), createSeparateItem(), getPagePosition(), makeHermidata(), updateChapterProgress(), clearNotifications() (+28 more)

### Community 20 - "service.ts"
Cohesion: 0.09
Nodes (16): SaveTargetExecutor, AmbiguousItemError, NoPastFoundError, PartialSaveError, SaveFailedError, UnsureMatchError, createPage(), settings (+8 more)

### Community 21 - "rssNotify.ts"
Cohesion: 0.12
Nodes (29): createItemNotification(), createSummaryNotification(), itemNotificationText(), notificationType(), notifyNewReleases(), openAndClear(), summaryNotificationText(), FEEDS_SEEN_MIGRATION_FLAG (+21 more)

### Community 22 - "rss/controller.ts"
Cohesion: 0.09
Nodes (7): Filters, FakeElement, page, FakeRow, setup(), SortLogicUnderTest, SORTS

### Community 23 - "readingList.ts"
Cohesion: 0.20
Nodes (9): AutoRowOptions, GrabbedRow, PickActions, QueueIconName, QueueProgress, ReadingGroup, RowActions, RowOptions (+1 more)

### Community 24 - "oldVersions.ts"
Cohesion: 0.09
Nodes (25): BookmarkV1, BookmarkV2, BookmarkV3, BookmarkV4, BookmarkV5, ChapterV3, ChapterV4V5, ChapterV7Plus (+17 more)

### Community 25 - "fixtures.ts"
Cohesion: 0.21
Nodes (20): store, altTitlesOf(), clearTitleCaches(), COVER_STEP_MS, feedItem(), itemAt(), LIBRARY_SIZES, LibraryOptions (+12 more)

### Community 26 - "core/shortcuts.ts"
Cohesion: 0.09
Nodes (32): getCurrentTabInfo(), toCurrentTab(), clearPendingSequence(), closeWindow(), completesSequence(), db, focusOnSearchBar(), getModeSwitcher() (+24 more)

### Community 27 - "Hermidata"
Cohesion: 0.08
Nodes (12): getRootByTitle(), HermidataMigration, FeedV1, HermidataV12, RawFeedV1, Bookmark, Hermidata, ReleaseSchedule (+4 more)

### Community 28 - "parseXML.ts"
Cohesion: 0.13
Nodes (28): looksLikeHtml(), batchFailure(), findCover(), isUnavailable(), linkOne(), AtomFeedBody, AtomLink, authorOf() (+20 more)

### Community 29 - "rank.ts"
Cohesion: 0.12
Nodes (26): bandCount(), getActiveStatus(), getPriorityBand(), priorityOf(), activePin(), byBacklog(), byRelease(), describe() (+18 more)

### Community 30 - "constants/index.ts"
Cohesion: 0.14
Nodes (25): AllSorts, CONTENT_RATING, CONTENT_RATING_MAP, DEFAULT_NOVEL_STATUSES, DEFAULT_NOVEL_TYPES, DEFAULT_READ_STATUSES, DEFAULT_SORT, DEFAULT_TAG_COLOURS (+17 more)

### Community 31 - "StatusAndReleaseDateFilters.test.ts"
Cohesion: 0.14
Nodes (5): Builder, FakeNode, isShown(), Logic, makeLogic()

### Community 32 - "syncConfig.ts"
Cohesion: 0.13
Nodes (23): switchSyncBackend(), BackendEnv, createBackend(), createWebDavBackend(), DEFAULT_SYNC_CONFIG, describeTarget(), isLocalOrPrivateHost(), LEGACY_SYNC_CONFIG (+15 more)

### Community 33 - "altTitleBackfill.ts"
Cohesion: 0.15
Nodes (23): allItems(), BACKFILL_ALARM, countBackfill(), initBackfillAlarm(), readState(), resumeBackfill(), runBackfillBatch(), runBatch() (+15 more)

### Community 34 - "AnyNovelType"
Cohesion: 0.11
Nodes (30): HermidataSchema, DefaultChoice_V5, FolderEntry, oldFolderMapping, oldSettingsV4, oldSettingsV5, oldSettingsV6, oldSettingsV7 (+22 more)

### Community 35 - "reading-list/controller.ts"
Cohesion: 0.20
Nodes (23): addToQueue(), clampPriority(), FINISHED_STATUSES, getQueue(), isQueueable(), isQueued(), moveInQueue(), normaliseQueue() (+15 more)

### Community 36 - "HermidataController"
Cohesion: 0.18
Nodes (4): capitalizeFirstLetterOfString(), HermidataController, reportSaveError(), getElement()

### Community 37 - "render.ts"
Cohesion: 0.23
Nodes (26): buildAddRow(), buildCover(), buildGroupDivider(), buildHandle(), buildMenu(), buildMeta(), buildPickCard(), buildPriority() (+18 more)

### Community 39 - "bookmarks.ts"
Cohesion: 0.11
Nodes (29): findNodeByTitle(), FOLDER_ROOT_ID, getCompleteTab(), getCurrentTab(), getHermidataColour(), getHermidataFromUrl(), getTrashFolderId(), renameBookmarks() (+21 more)

### Community 40 - "rss.ts"
Cohesion: 0.06
Nodes (36): findFolderPath(), findNestedFolder(), getBookmarkChildren(), getFolderRootId(), bestTitleSimilarity(), detectFuzzyBookmark(), fuzzyCache, getFolderPathsFromMapping() (+28 more)

### Community 41 - "with"
Cohesion: 0.07
Nodes (26): runs-on, steps, timeout-minutes, concurrency, cancel-in-progress, group, jobs, check (+18 more)

### Community 42 - "in/main.ts"
Cohesion: 0.22
Nodes (10): chooseItem(), createOption(), describeCandidate(), formatDate(), getHost(), db, startup(), startupPromise (+2 more)

### Community 43 - "WebDavBackend"
Cohesion: 0.12
Nodes (11): basicAuth(), isHashVersion(), isStrong(), sha256Hex(), WebDavBackend, AlarmsLike, ConnectionTest, WebDavConfig (+3 more)

### Community 44 - "StorageId.test.ts"
Cohesion: 0.13
Nodes (22): dbUpdateImageKey(), deleteHermidata(), putHermidata(), moveHermidata(), removeHermidata(), retargetLinks(), saveAllHermidata(), storageCalls (+14 more)

### Community 45 - "HermidataSelector.ts"
Cohesion: 0.22
Nodes (17): isHermidataLatestVersion(), isHermidataV1(), isHermidataV10(), isHermidataV12(), isHermidataV2(), isHermidataV3(), isHermidataV4(), isHermidataV5() (+9 more)

### Community 46 - "Relations.ts"
Cohesion: 0.21
Nodes (20): linkAsSameStory(), linkHermidata(), unlinkHermidata(), Relation, applyGroupRoles(), findRelatedGroup(), getRelatedWorks(), groupRoles() (+12 more)

### Community 47 - "BrowserSyncBackend"
Cohesion: 0.13
Nodes (11): BrowserSyncBackend, bytesNeeded(), itemBytes(), Items, KEPT_KEYS, Meta, splitChunks(), LocalBackend (+3 more)

### Community 48 - "vitest"
Cohesion: 0.08
Nodes (37): vitest, SYNC_STATUS_KEY, pair(), tie(), withNotes(), unlock(), currentVersionOnly(), fromNewerBuild() (+29 more)

### Community 49 - "details.ts"
Cohesion: 0.13
Nodes (9): Controller, ensureEntryExists(), getIdFromUrl(), handleNavigation(), createTabForLocation(), openLink(), createEntry(), openPage() (+1 more)

### Community 50 - "LibraryLazyRender.test.ts"
Cohesion: 0.18
Nodes (8): coversOf(), coverStep(), FakeIntersectionObserver, stubLibraryPage(), drawFirstScreen(), coversLoaded(), drawLibrary(), library

### Community 51 - "TrimTitle"
Cohesion: 0.19
Nodes (9): RegexConfig, TrimmedTitle, TrimTitle, isChapterLike(), isSpecialMarker(), isSubTitle(), hasChapter(), isBareChapter() (+1 more)

### Community 52 - "NovelStatusCalculator.ts"
Cohesion: 0.10
Nodes (25): AutoReadingListSettings, AutoSetStatusMode, AutoSetStatusSettings, LegacyAutoSetStatusSettings, AutoStatus, DEFAULT_STATUS_THRESHOLDS, evaluateStatus(), FALLBACK_STATUS_THRESHOLD (+17 more)

### Community 53 - "compilerOptions"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, forceConsistentCasingInFileNames, lib, module, moduleDetection, moduleResolution (+13 more)

### Community 54 - "Overview page (entry detail, Overview.html)"
Cohesion: 0.12
Nodes (20): general/errors.css, general/prompts.css, general/theme.css, general/transitions.css, overview/base.css, overview/content.css, overview/editing.css, reading-list/base.css (+12 more)

### Community 55 - "PastHermidata"
Cohesion: 0.28
Nodes (3): getMatchConfidence(), PastHermidata, AllHermidata

### Community 56 - "Tags.ts"
Cohesion: 0.15
Nodes (6): Colour, getRandomColor(), TagAutocomplete, TagName, TagsSystem, getAllTags()

### Community 57 - "makeDevice"
Cohesion: 0.09
Nodes (8): cloudContents(), Device, ids(), clone(), FakeLocalArea, FakeSyncArea, makeDevice(), MemoryKeyStore

### Community 58 - "sync.encryption.test.ts"
Cohesion: 0.09
Nodes (15): POLL_ALARM, Device, FAST, pair(), puts(), AlarmListener, asFolder(), FakeAlarms (+7 more)

### Community 59 - "Messaging"
Cohesion: 0.15
Nodes (3): BuildElement, Message, Messaging

### Community 60 - ".from"
Cohesion: 0.08
Nodes (18): pageFor(), createEntry(), makeItem(), createCurrent(), createSaved(), manga, novel, store (+10 more)

### Community 61 - "CalcDiff"
Cohesion: 0.16
Nodes (8): getHost(), resolveItem(), scoreCandidate(), seriesUrlSimilarity(), CalcDiff(), levenshteinDistance(), getSuggestedTags(), createItem()

### Community 62 - "getSettings"
Cohesion: 0.18
Nodes (16): fetchAllFeeds(), getAllRawFeeds(), migrateHermidataToLatest(), readAllHermidata(), readAllRawFeeds(), getAllHermidata(), getAllRawFeeds(), getRawFeedByTitle() (+8 more)

### Community 63 - "HermidataSync engine"
Cohesion: 0.15
Nodes (15): Conflict resolution (most recent edit wins), Library encryption, HermidataSync engine, HMENC1 encrypted envelope, LibraryEncryption settings card, LibrarySync settings card, Per-device state (storage.local keys), Recovery keys (+7 more)

### Community 64 - "rss/main.ts"
Cohesion: 0.14
Nodes (7): getHermidataNotification(), getHermidataWithRssFromBackground(), RSS_CHANGED_EVENT, RSS, setActiveModeButton(), RSSData, RssDOM

### Community 65 - "setElement"
Cohesion: 0.10
Nodes (23): setClassicLoading(), activateOther(), activateSetup(), confirmMigrationPrompt(), createDialog(), customConfirm(), customPrompt(), deactivateOther() (+15 more)

### Community 67 - "rssCache.ts"
Cohesion: 0.14
Nodes (17): findPaths(), handleGetAllPossiblePaths(), handleStorageCall(), onSettingsSaved(), queuedNovelSaves, queueNovelSave(), runningNovelSaves, saveNovelDirect() (+9 more)

### Community 68 - ".GetUrl"
Cohesion: 0.11
Nodes (27): addBookmark(), countBookmarkRenames(), createBookmark(), createMissingFolders(), createNestedFolders(), findBookmarksToRename(), moveBookmark(), replaceBookmark() (+19 more)

### Community 69 - "SearchAutocompleteListener.test.ts"
Cohesion: 0.13
Nodes (5): FakeDocument, fakeDocument, FakeElement, searchInput, SearchWiring

### Community 70 - "Extension Behavior section"
Cohesion: 0.18
Nodes (14): Spreadsheet URL prompt, Account and Connection section, Auto-subscribe bookmarks with similarity threshold, Bookmark title format editor, Optional sync encryption card (passphrase, recovery keys), Extension Behavior section, Google Spreadsheet and account card, Keyboard shortcuts (browser-wide and popup) (+6 more)

### Community 71 - "background/shortcuts.ts"
Cohesion: 0.19
Nodes (18): ActiveWebTab, Command, getActiveWebTab(), initShortcuts(), isCommand(), notifyAmbiguous(), notifyNoPast(), notifyPartialSave() (+10 more)

### Community 73 - "Library page (Library.html)"
Cohesion: 0.18
Nodes (13): general/buttons.css, library/base.css, library/feed.css, library/merge.css, library/merger.css, Library page (Library.html), Bulk open confirm prompt (customConfirm), Library entries container with view mode toggle (+5 more)

### Community 74 - "steps"
Cohesion: 0.15
Nodes (12): runs-on, steps, HEAD_REF, jobs, check-source-branch, name, on, pull_request (+4 more)

### Community 75 - "Hermidata browser extension"
Cohesion: 0.21
Nodes (13): Browser bookmark integration, Browser sync, Firefox permanent install via policies, Hermidata browser extension, Installation (packaged release), Library Sync, Local IndexedDB library, Marker System (+5 more)

### Community 76 - "bookmarkFolderRoot.test.ts"
Cohesion: 0.25
Nodes (3): bookmarksApi, Node, tree

### Community 77 - "feedFetch.ts"
Cohesion: 0.29
Nodes (7): fetchFeedText(), fetchWithRetry(), fetchWithTimeout(), rateLimitWait(), tail, withFeedLock(), retryAfterMs()

### Community 78 - "AltLookupSave.test.ts"
Cohesion: 0.20
Nodes (6): LookupPatch, createPage(), createPanel(), element(), MATCH, mocks

### Community 79 - "RawFeed"
Cohesion: 0.15
Nodes (4): RawFeed, dialog(), FakeNode, nodesOf()

### Community 80 - "ImportChecks.ts"
Cohesion: 0.39
Nodes (9): countItems(), ImportError, importResultText(), isPlainObject(), looksLikeHermidata(), mergeSection(), parseHermidataImport(), parseSettingsImport() (+1 more)

### Community 81 - "SyncDeps"
Cohesion: 0.14
Nodes (5): compareEdits(), deletedAfter(), SyncDeps, ts(), withLocalRssCache()

### Community 83 - "feedDetection.ts"
Cohesion: 0.19
Nodes (7): FeedDetection, RawScrapedItem, RawScrappedFeed, resolveHref(), isDisconnected(), sendToBackground(), sendMessage

### Community 84 - "culling.ts"
Cohesion: 0.27
Nodes (9): cull(), isCooledDown(), runCull(), schedule(), scheduleCull(), cullRawFeeds(), browser, { cullRawFeeds } (+1 more)

### Community 85 - "Settings"
Cohesion: 0.16
Nodes (3): LibraryBuilder, Settings, store

### Community 87 - "Accessibility.ts"
Cohesion: 0.20
Nodes (6): InteractiveRole, makeButtonLike(), makeSortOption(), makeTriStateOption(), TRI_STATE_LABEL, wired

### Community 88 - "Popup page (popup.html)"
Cohesion: 0.18
Nodes (11): marker/add-marker-menu.css, marker/general.css, marker/main-menu.css, marker/manager-menu.css, popup/classic.css, popup/item-chooser.css, popup/rss-feed.css, Popup page (popup.html) (+3 more)

### Community 89 - "FilterMatching.test.ts"
Cohesion: 0.24
Nodes (4): isShown(), Logic, makeItem(), makeLogic()

### Community 90 - "pickerFeedback.ts"
Cohesion: 0.19
Nodes (8): PickedElementData, PICKER_PANEL_ID, dedupeContainerTexts(), getMultipleTitles(), isConcatenationOfOthers(), PickerFeedbackCallbacks, PickerFeedbackController, PickerFeedbackView

### Community 91 - "IdRekeyFlows.test.ts"
Cohesion: 0.12
Nodes (5): createHermidata(), createItem(), createStored(), Internals, page

### Community 92 - "Settings page (settings.html)"
Cohesion: 0.20
Nodes (10): general/context-menu.css, general/dual-range-slider.css, general/loading.css, settings/base.css, settings/folder-mapping.css, settings/folder-mapping-layout.css, settings/import-and-actions.css, settings/sections.css (+2 more)

### Community 93 - "Classic view (title, chapter, type, status, tags, notes)"
Cohesion: 0.22
Nodes (10): Markers card (search and sort), Add marker popover, Classic view (title, chapter, type, status, tags, notes), Marker manager popover, Marker menu popover, RSS link state indicator, RSS view (subscribe, notifications, entries, sync), Save and save as separate item actions (+2 more)

### Community 94 - "sources.ts"
Cohesion: 0.25
Nodes (11): aniListTitles(), Fetcher, fetchMangaUpdatesCover(), fetchSeriesTitles(), LookupError, LookupTimeoutError, postJson(), requestJson() (+3 more)

### Community 95 - "HermidataService"
Cohesion: 0.18
Nodes (7): PastHermidataPromptOptions, HermidataService, service(), createPage(), seed(), settings, store

### Community 96 - "KeyStore"
Cohesion: 0.20
Nodes (3): idb, IdbKeyStore, KeyStore

### Community 97 - "syncSettings.ts"
Cohesion: 0.22
Nodes (13): handleRefreshSync(), handleSetSyncBackend(), handleSetSyncEncryption(), handleSyncLocalChange(), handleSyncRecordDelete(), Respond, pushLocalChange(), recordLocalDelete() (+5 more)

### Community 98 - "picker.ts"
Cohesion: 0.15
Nodes (11): feedDetector, CancelPickingMessage, ChildInfo, ElementAttribute, ElementPickedMessage, ElementPickerCallbacks, NAVIGATION_KEYS, PickingCancelledMessage (+3 more)

### Community 99 - "sync.ts"
Cohesion: 0.13
Nodes (10): Capabilities, PassphraseSlot, PullOutcome, RecoverySlot, SyncClientMessage, SyncOwner, SyncStatus, TooBigResult (+2 more)

### Community 100 - "SyncBackend interface"
Cohesion: 0.25
Nodes (8): Adding a backend, Backend contract (read/write/watch), BrowserSyncBackend, ETag / If-Match conditional writes, Sync types (SyncBackend, RemoteBlob, WriteResult, SyncBackendConfig), SyncBackend interface, Test connection, WebDavBackend

### Community 101 - "Data & Privacy"
Cohesion: 0.25
Nodes (8): Security and privacy, Notes for store listing and privacy policy, Data & Privacy, declarativeNetRequestWithHostAccess permission, Installation (Developer), Google OAuth setup, Google Sheets Sync (optional), MangaUpdates integration

### Community 102 - "picking.ts"
Cohesion: 0.17
Nodes (10): ElementPicker, handleStartPickingFlow(), pendingPicks, settlePick(), waitForPick(), RuntimeMessage, PickResultResponse, Listener (+2 more)

### Community 103 - "WebDAV server setup"
Cohesion: 0.29
Nodes (7): FakeDavServer test fake, sync.live.test.ts (real server test), Nextcloud / ownCloud setup, rclone local test server, Sync test suites, WebDAV server setup, Development commands

### Community 104 - "Settings sidebar navigation"
Cohesion: 0.52
Nodes (7): Import from browser bookmarks section, Content Types and Statuses section, Default Bookmark Settings section (popup and context menu defaults), Folder Mapping section (root, aliases, custom rules, sub-folders), Import and Export section (backup, settings, entries, mapping, MAL, developer data), Settings sidebar navigation, Tag Management section (add, edit, merge)

### Community 105 - "AltTitleBackground.test.ts"
Cohesion: 0.29
Nodes (5): scheduleAltTitleLookup(), storedKeyOf(), dragonnap, saved(), store

### Community 106 - ".tryPush"
Cohesion: 0.21
Nodes (3): headerRev(), toKb(), PushOutcome

### Community 108 - "package.mjs"
Cohesion: 0.17
Nodes (9): EXCLUDE, files, INCLUDE, listFiles(), outDir, outFile, root, { version } (+1 more)

### Community 109 - "Library sync (docs)"
Cohesion: 0.40
Nodes (6): Browser sync (about 100 KB quota), Library sync (docs), LocalBackend, Switching a device over (merge or use copy), This device only (local backend), Troubleshooting

### Community 110 - "Permissions"
Cohesion: 0.40
Nodes (6): alarms permission, cookies permission, optional_host_permissions, Permissions, RSS Feed Tracking, WebDAV sync (own server)

### Community 111 - "contextMenus.ts"
Cohesion: 0.26
Nodes (8): applyContextMenuSetting(), createContextMenu(), initContextMenus(), menuUpdate, refreshContextMenu(), getCurrentDate(), handleSaveNovel(), browser

### Community 113 - "Toast"
Cohesion: 0.35
Nodes (3): Toast, dismiss(), onKeyDown()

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
Nodes (9): makeUnmatchedFeeds(), store, SubscribeInternals, library, linked, rawFeeds, store, subscribeFor() (+1 more)

### Community 122 - "scripts"
Cohesion: 0.20
Nodes (10): scripts, bench, build, dev, package, package:source, sync:server, test (+2 more)

### Community 123 - "package-source.mjs"
Cohesion: 0.22
Nodes (6): dirty, EXCLUDE, outDir, outFile, root, { version }

### Community 126 - "dependencies"
Cohesion: 0.29
Nodes (6): dependencies, fast-xml-parser@^5.11.1, idb@^8.0.3, @jaames/iro@^5.5.2, fast-xml-parser, @jaames/iro

### Community 128 - ".renderBody"
Cohesion: 0.29
Nodes (4): optionsFor(), describeRow(), startOfDay(), RankedRow

### Community 132 - "openInSpecificYPosition"
Cohesion: 0.60
Nodes (5): openInSameContainer(), openInSpecificYPosition(), cleanup(), onRemoved(), onUpdated()

### Community 133 - "OpenLink.test.ts"
Cohesion: 0.50
Nodes (3): assign, chromeStub, update

### Community 134 - "engines"
Cohesion: 0.67
Nodes (3): engines, node, npm

## Knowledge Gaps
- **64 isolated node(s):** `Sync types (SyncBackend, RemoteBlob, WriteResult, SyncBackendConfig)`, `Adding a backend`, `Backend contract (read/write/watch)`, `Notes for store listing and privacy policy`, `FakeDavServer test fake` (+59 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 743 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **19 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `mangaUpdatesFeedLinker.ts`, `ErrorMessage.ts`, `BulkOpen.test.ts`, `types/index.ts`, `altTitleLookup.ts`, `sheets.ts`, `settings/controller.ts`, `OpenLink.test.ts`, `libraryCrypto.ts`, `ref_node_path`, `Storage.ts`, `StringOutput.ts`, `logConsoleError`, `package.json`, `load.ts`, `service.ts`, `rssNotify.ts`, `rss/controller.ts`, `fixtures.ts`, `core/shortcuts.ts`, `Hermidata`, `parseXML.ts`, `rank.ts`, `StatusAndReleaseDateFilters.test.ts`, `syncConfig.ts`, `altTitleBackfill.ts`, `reading-list/controller.ts`, `rss.ts`, `WebDavBackend`, `StorageId.test.ts`, `HermidataSelector.ts`, `Relations.ts`, `BrowserSyncBackend`, `details.ts`, `LibraryLazyRender.test.ts`, `NovelStatusCalculator.ts`, `makeDevice`, `sync.encryption.test.ts`, `.from`, `CalcDiff`, `getSettings`, `setElement`, `SettingsMigration`, `rssCache.ts`, `.GetUrl`, `SearchAutocompleteListener.test.ts`, `sync.backend.test.ts`, `bookmarkFolderRoot.test.ts`, `feedFetch.ts`, `AltLookupSave.test.ts`, `RawFeed`, `ImportChecks.ts`, `feedDetection.ts`, `culling.ts`, `Settings`, `FilterMatching.test.ts`, `IdRekeyFlows.test.ts`, `sources.ts`, `HermidataService`, `syncSettings.ts`, `picking.ts`, `AltTitleBackground.test.ts`, `contextMenus.ts`, `Listeners.ts`, `subscribe.bench.ts`, `library/controller.ts`, `MergeRobustness.test.ts`?**
  _High betweenness centrality (0.122) - this node is a cross-community bridge._
- **What connects `Sync types (SyncBackend, RemoteBlob, WriteResult, SyncBackendConfig)`, `Adding a backend`, `Backend contract (read/write/watch)` to the rest of the system?**
  _64 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `mangaUpdatesFeedLinker.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07191961924907457 - nodes in this community are weakly interconnected._
- **Why does `Hermidata` connect `Hermidata` to `.renderBody`, `mangaUpdatesFeedLinker.ts`, `BulkOpen.test.ts`, `types/index.ts`, `altTitleLookup.ts`, `HermidataModel`, `settings/controller.ts`, `HermidataSync`, `Storage.ts`, `StringOutput.ts`, `sync.engine.ts`, `ReadingListController`, `logConsoleError`, `feeds.ts`, `BookmarkController`, `load.ts`, `service.ts`, `rssNotify.ts`, `rss/controller.ts`, `readingList.ts`, `oldVersions.ts`, `fixtures.ts`, `rank.ts`, `constants/index.ts`, `StatusAndReleaseDateFilters.test.ts`, `altTitleBackfill.ts`, `AnyNovelType`, `reading-list/controller.ts`, `HermidataController`, `render.ts`, `BuildRSSController`, `in/main.ts`, `StorageId.test.ts`, `HermidataSelector.ts`, `Relations.ts`, `vitest`, `details.ts`, `LibraryLazyRender.test.ts`, `NovelStatusCalculator.ts`, `PastHermidata`, `.from`, `CalcDiff`, `getSettings`, `rss/main.ts`, `rssCache.ts`, `AltLookupSave.test.ts`, `ImportChecks.ts`, `SyncDeps`, `culling.ts`, `Settings`, `FilterMatching.test.ts`, `IdRekeyFlows.test.ts`, `HermidataService`, `sync.ts`, `picking.ts`, `AltTitleBackground.test.ts`, `Controller`, `subscribe.bench.ts`, `.getAllHermidata`, `library/controller.ts`, `SyncDeps`, `MergeRobustness.test.ts`?**
  _High betweenness centrality (0.091) - this node is a cross-community bridge._
- **Should `ErrorMessage.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10344827586206896 - nodes in this community are weakly interconnected._
- **Why does `HermidataModel` connect `HermidataModel` to `mangaUpdatesFeedLinker.ts`, `BulkOpen.test.ts`, `types/index.ts`, `altTitleLookup.ts`, `sheets.ts`, `settings/controller.ts`, `StringOutput.ts`, `logConsoleError`, `BookmarkController`, `load.ts`, `service.ts`, `rssNotify.ts`, `rss/controller.ts`, `readingList.ts`, `fixtures.ts`, `core/shortcuts.ts`, `Hermidata`, `rank.ts`, `constants/index.ts`, `StatusAndReleaseDateFilters.test.ts`, `AnyNovelType`, `reading-list/controller.ts`, `HermidataController`, `render.ts`, `BuildRSSController`, `bookmarks.ts`, `rss.ts`, `in/main.ts`, `StorageId.test.ts`, `HermidataSelector.ts`, `Relations.ts`, `details.ts`, `LibraryLazyRender.test.ts`, `NovelStatusCalculator.ts`, `PastHermidata`, `.from`, `CalcDiff`, `rss/main.ts`, `setElement`, `rssCache.ts`, `.GetUrl`, `background/shortcuts.ts`, `bookmarkFolderRoot.test.ts`, `AltLookupSave.test.ts`, `ImportChecks.ts`, `FilterMatching.test.ts`, `IdRekeyFlows.test.ts`, `HermidataService`, `picking.ts`, `AltTitleBackground.test.ts`, `contextMenus.ts`, `subscribe.bench.ts`, `.getAllHermidata`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **Should `types/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06153846153846154 - nodes in this community are weakly interconnected._