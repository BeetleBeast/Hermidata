# Graph Report - chore-reduce-logging-d386f0114bfad87d  (2026-11-29)

## Corpus Check
- 269 files · ~195,087 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 4)

## Summary
- 2898 nodes · 8530 edges · 124 communities (110 shown, 14 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 291 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a39cae7c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- ElementPicker
- mangaUpdatesFeedLinker.ts
- Log.ts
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
- library/controller.ts
- syncConfig.ts
- background/shortcuts.ts
- migration/Settings.ts
- reading-list/controller.ts
- HermidataController
- render.ts
- Hermidata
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
- FakeElement
- TrimTitle
- NovelStatusCalculator.ts
- compilerOptions
- Overview page (entry detail, Overview.html)
- libraryCrypto.ts
- TagsSystem
- FakeSyncArea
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
- Remote
- Library page (Library.html)
- steps
- Hermidata browser extension
- fuzzy.ts
- debugLog
- sheets.test.ts
- CustomConfirm.test.ts
- ImportChecks.ts
- .GetUrl
- DualRangeSlider
- sync.encryption.test.ts
- mangaUpdatesPace.ts
- LibraryBuilder
- rssNotify.ts
- Accessibility.ts
- Popup page (popup.html)
- classicLoading.test.ts
- .tryPush
- RelatedWorks.test.ts
- details.ts
- Classic view (title, chapter, type, status, tags, notes)
- LibraryLazyRender.test.ts
- SeparateItem.test.ts
- KeyStore
- subscribableHint.test.ts
- Toast
- Builder
- shouldReplaceOrBlock
- FeedDiscovery.test.ts
- openLink
- WebDAV server setup
- Extension Behavior section
- Settings
- AlarmsLike
- Library sync (docs)
- getSettings
- MergeRobustness.test.ts
- Release PR Template
- Controller
- Entry details hero (cover, title, properties)
- Reading list header (auto badge, reload, pick, add)
- Listeners.ts
- SubscribeInternals
- .GetLatestRssFeed
- FakeIntersectionObserver
- Picking.test.ts
- SaveNovelQueue.test.ts
- debugLog
- ref_node_path
- engines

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
- `savedKeys()` --indirect_call--> `saveHermidata()`  [INFERRED]
  tests/popup/updateChapterProgress.test.ts → scripts/shared/db/Storage.ts
- `openPage()` --calls--> `HermidataModel`  [EXTRACTED]
  tests/library/RelatedWorks.test.ts → scripts/shared/utils/HermidataSelector.ts
- `subscribeFor()` --calls--> `HermidataModel`  [EXTRACTED]
  tests/popup/subscribableFeed.test.ts → scripts/shared/utils/HermidataSelector.ts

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

## Communities (124 total, 14 thin omitted)

### Community 1 - "mangaUpdatesFeedLinker.ts"
Cohesion: 0.08
Nodes (42): addCover(), batchFailure(), clearAlarm(), ensureAlarm(), findCover(), getRetryAfter(), idleProgress, initMangaUpdatesFeedAlarm() (+34 more)

### Community 2 - "Log.ts"
Cohesion: 0.33
Nodes (9): checkSyncQuota(), getMaxByteCount(), getMaxByteCountPerItem(), getMaxItemsCount(), kbCounter(), debugGroup(), debugGroupEnd(), LABEL_COLOURS (+1 more)

### Community 3 - "types/index.ts"
Cohesion: 0.07
Nodes (55): getSeparateProminence(), allOlderHermidata, ChipListOptions, CommitChange, CommitOptions, CoverSource, MarkerSortKey, SaveState (+47 more)

### Community 4 - "mangaUpdatesFeeds.ts"
Cohesion: 0.15
Nodes (23): checkedNow(), findPatch(), lookupCandidate(), lookupManual(), ManualOutcome, patchFor(), RECHECK_MS, SearchOutcome (+15 more)

### Community 5 - "HermidataModel"
Cohesion: 0.07
Nodes (3): resolveCover(), ValueAtPath, HermidataModel

### Community 6 - "sheets.ts"
Cohesion: 0.17
Nodes (24): apiFetch(), appendRow(), readSheet(), resolveTarget(), SheetsAuthError, SheetTarget, updateRow(), verifySheet() (+16 more)

### Community 7 - "settings/controller.ts"
Cohesion: 0.05
Nodes (8): BuildController, prefersReducedMotion(), withViewTransition(), FakeFileReader, Handlers, item(), readers, state

### Community 8 - "libraryCrypto.ts"
Cohesion: 0.13
Nodes (21): assertHeader(), DEFAULT_PBKDF2_ITERATIONS, ENVELOPE_PREFIX, formatRecoveryKey(), fromB64(), fromB64url(), isEnvelope(), isHeader() (+13 more)

### Community 9 - "manifest.json"
Cohesion: 0.04
Nodes (48): action, default_icon, default_popup, author, background, scripts, service_worker, type (+40 more)

### Community 10 - "HermidataSync"
Cohesion: 0.07
Nodes (10): headerRev(), compareEdits(), deletedAfter(), HermidataSync, SyncDeps, toKb(), ts(), withLocalRssCache() (+2 more)

### Community 11 - "Storage.ts"
Cohesion: 0.09
Nodes (26): handleNavigation(), adoptStored(), dbAccess, getLastFilter(), getLastLibraryFilters(), getLastLibrarySortOption(), getLastSortOption(), isStorageCall() (+18 more)

### Community 12 - "StringOutput.ts"
Cohesion: 0.08
Nodes (36): toRawFeed(), CHAPTER_KEYWORDS, ChapterResult, ChapterSource, convertCjkNumerals(), createTabForLocation(), dedupeContainerTexts(), detectChapter() (+28 more)

### Community 13 - "sync.engine.ts"
Cohesion: 0.05
Nodes (55): handleRefreshSync(), handleSetSyncEncryption(), handleSyncLocalChange(), handleSyncRecordDelete(), Respond, backendEnv(), compareText(), decodePayload() (+47 more)

### Community 14 - "ReadingListController"
Cohesion: 0.11
Nodes (7): plural(), ReadingListController, open(), bandCount(), requireElement(), resetCovers(), QueueFilters

### Community 15 - "logConsoleError"
Cohesion: 0.13
Nodes (38): handleBuildAndSaveRawFeeds(), dbDeleteImage(), dbGetAllImages(), dbGetImage(), dbSaveAllImages(), dbSaveImage(), deleteRawFeed(), exportAll() (+30 more)

### Community 16 - "package.json"
Cohesion: 0.13
Nodes (19): author, description, devDependencies, concurrently@^10.0.5, @types/chrome@^0.1.40, @types/firefox-webext-browser@^143.0.0, @types/node@^25.6.0, typescript@^6.0.2 (+11 more)

### Community 17 - "rssCache.ts"
Cohesion: 0.21
Nodes (17): applyFeedExtras(), applyToItem(), checkFeedsForUpdates(), handleReloadRss(), initFeedListeners(), settingsChanged(), RSS_CHECK_ALARM, runCheck() (+9 more)

### Community 18 - "BookmarkController"
Cohesion: 0.07
Nodes (12): cull(), isCooledDown(), runCull(), schedule(), scheduleCull(), BookmarkController, ColorPicker, cullRawFeeds() (+4 more)

### Community 19 - "load.ts"
Cohesion: 0.09
Nodes (42): getMatchConfidence(), CalcDiffCache, detectAltTitleNeeded(), PastHermidata, appendAltTitle(), createSeparateItem(), getPagePosition(), makeHermidata() (+34 more)

### Community 20 - "saveCurrentTab.test.ts"
Cohesion: 0.07
Nodes (20): PastHermidataPromptOptions, HermidataService, SaveTargetExecutor, CurrentTab, NoPastFoundError, PartialSaveError, SaveFailedError, UnsureMatchError (+12 more)

### Community 21 - "rssNotify.ts"
Cohesion: 0.21
Nodes (16): FEEDS_SEEN_MIGRATION_FLAG, LegacyFeed, migratedSeen(), migrateFeedsToSeen(), newest(), SeenMarker, applyLatestItem(), Comparable (+8 more)

### Community 22 - "rss/controller.ts"
Cohesion: 0.07
Nodes (13): Filters, library, linked, rawFeeds, store, subscribeFor(), unlinked, FakeElement (+5 more)

### Community 23 - "sync.ts"
Cohesion: 0.15
Nodes (10): AutoRowOptions, GrabbedRow, PickActions, QueueIconName, QueueProgress, RankedRow, ReadingGroup, RowActions (+2 more)

### Community 24 - "oldVersions.ts"
Cohesion: 0.14
Nodes (19): BookmarkV1, BookmarkV2, BookmarkV3, BookmarkV4, ChapterV3, ChapterV4V5, ChapterV7Plus, ChapterWithBookmarks (+11 more)

### Community 25 - "fixtures.ts"
Cohesion: 0.18
Nodes (22): store, altTitlesOf(), clearTitleCaches(), COVER_STEP_MS, feedItem(), itemAt(), LIBRARY_SIZES, LibraryOptions (+14 more)

### Community 26 - "core/shortcuts.ts"
Cohesion: 0.11
Nodes (29): clearPendingSequence(), closeWindow(), completesSequence(), db, focusOnSearchBar(), getModeSwitcher(), isTyping(), loadShortcutSettings() (+21 more)

### Community 27 - "Hermidata"
Cohesion: 0.07
Nodes (23): HERMIDATA_VERSION, DuplicationResult, HermidataMigration, BookmarkV5, FeedItemV1, FeedV1, HermidataV10, HermidataV11 (+15 more)

### Community 28 - "parseXML.ts"
Cohesion: 0.17
Nodes (23): looksLikeHtml(), fetchAllFeeds(), AtomFeedBody, AtomLink, authorOf(), categoriesOf(), entriesOf(), FeedItemRaw (+15 more)

### Community 29 - "rank.ts"
Cohesion: 0.11
Nodes (29): optionsFor(), getActiveStatus(), getPriorityBand(), priorityOf(), activePin(), byBacklog(), byRelease(), describe() (+21 more)

### Community 30 - "constants/index.ts"
Cohesion: 0.15
Nodes (23): AllSorts, CONTENT_RATING, CONTENT_RATING_MAP, DEFAULT_NOVEL_STATUSES, DEFAULT_NOVEL_TYPES, DEFAULT_READ_STATUSES, DEFAULT_SORT, DEFAULT_TAG_COLOURS (+15 more)

### Community 31 - "library/controller.ts"
Cohesion: 0.09
Nodes (9): isShown(), Logic, makeItem(), makeLogic(), FakeNode, isShown(), Logic, makeItem() (+1 more)

### Community 32 - "syncConfig.ts"
Cohesion: 0.09
Nodes (33): ETag / If-Match conditional writes, Test connection, WebDavBackend, handleSetSyncBackend(), switchSyncBackend(), AlarmListener, initSyncAlarmListener(), listeners (+25 more)

### Community 33 - "background/shortcuts.ts"
Cohesion: 0.11
Nodes (31): allItems(), BACKFILL_ALARM, countBackfill(), initBackfillAlarm(), readState(), resumeBackfill(), runBackfillBatch(), runBatch() (+23 more)

### Community 34 - "migration/Settings.ts"
Cohesion: 0.11
Nodes (33): HermidataSchema, DefaultChoice_V5, FolderEntry, oldFolderMapping, oldSettingsV4, oldSettingsV5, oldSettingsV6, oldSettingsV7 (+25 more)

### Community 35 - "reading-list/controller.ts"
Cohesion: 0.20
Nodes (23): addToQueue(), clampPriority(), FINISHED_STATUSES, getQueue(), isQueueable(), isQueued(), moveInQueue(), normaliseQueue() (+15 more)

### Community 36 - "HermidataController"
Cohesion: 0.17
Nodes (3): capitalizeFirstLetterOfString(), HermidataController, reportSaveError()

### Community 37 - "render.ts"
Cohesion: 0.23
Nodes (26): buildAddRow(), buildCover(), buildGroupDivider(), buildHandle(), buildMenu(), buildMeta(), buildPickCard(), buildPriority() (+18 more)

### Community 38 - "Hermidata"
Cohesion: 0.07
Nodes (8): getRootByTitle(), RssBuild, BuildRSSController, Hermidata, ReleaseSchedule, SyncDeps, AutoSetAllHermidata, generateBookmarkId()

### Community 39 - "bookmarks.ts"
Cohesion: 0.13
Nodes (26): countBookmarkRenames(), findBookmarksToRename(), findNodeByTitle(), FOLDER_ROOT_ID, getCompleteTab(), getCurrentTab(), getHermidataColour(), getHermidataFromUrl() (+18 more)

### Community 40 - "rss.ts"
Cohesion: 0.08
Nodes (24): AllSortsType, CancelPickingMessage, ChildInfo, ElementAttribute, ElementPickedMessage, ExceptionSortsType, FilterClassName, FilterName (+16 more)

### Community 41 - "with"
Cohesion: 0.07
Nodes (26): runs-on, steps, timeout-minutes, concurrency, cancel-in-progress, group, jobs, check (+18 more)

### Community 42 - "in/main.ts"
Cohesion: 0.17
Nodes (10): getCurrentTabInfo(), toCurrentTab(), chooseItem(), createOption(), describeCandidate(), formatDate(), getHost(), startup() (+2 more)

### Community 43 - "WebDavBackend"
Cohesion: 0.12
Nodes (11): basicAuth(), isHashVersion(), isStrong(), sha256Hex(), WebDavBackend, AlarmsLike, ConnectionTest, WebDavConfig (+3 more)

### Community 44 - "StorageId.test.ts"
Cohesion: 0.16
Nodes (17): dbUpdateImageKey(), deleteHermidata(), putHermidata(), moveHermidata(), removeHermidata(), retargetLinks(), saveAllHermidata(), updateImageKey() (+9 more)

### Community 45 - "HermidataSelector.ts"
Cohesion: 0.25
Nodes (12): isHermidataV1(), isHermidataV10(), isHermidataV12(), isHermidataV2(), isHermidataV3(), isHermidataV4(), isHermidataV5(), isHermidataV6() (+4 more)

### Community 46 - "Relations.ts"
Cohesion: 0.32
Nodes (15): applyGroupRoles(), findRelatedGroup(), getRelatedWorks(), groupRoles(), hasRelatedWork(), mergeRelations(), resolveRelatedGroup(), retargetRelations() (+7 more)

### Community 47 - "BrowserSyncBackend"
Cohesion: 0.09
Nodes (14): BrowserSyncBackend, bytesNeeded(), itemBytes(), Items, KEPT_KEYS, LEGACY_SHEET_URL_KEY, Meta, splitChunks() (+6 more)

### Community 48 - "vitest"
Cohesion: 0.06
Nodes (45): vitest, SYNC_STATUS_KEY, implementations, pair(), tie(), withNotes(), Device, FAST (+37 more)

### Community 49 - "details.ts"
Cohesion: 0.21
Nodes (4): Controller, ensureEntryExists(), getIdFromUrl(), resolveIdRedirect()

### Community 50 - "FakeElement"
Cohesion: 0.11
Nodes (10): coversOf(), coverStep(), FakeElement, FakeImage, FakeIntersectionObserver, stubLibraryPage(), drawFirstScreen(), coversLoaded() (+2 more)

### Community 51 - "TrimTitle"
Cohesion: 0.19
Nodes (9): RegexConfig, TrimmedTitle, TrimTitle, isChapterLike(), isSpecialMarker(), isSubTitle(), hasChapter(), isBareChapter() (+1 more)

### Community 52 - "NovelStatusCalculator.ts"
Cohesion: 0.13
Nodes (19): AutoSetStatusMode, AutoStatus, DEFAULT_STATUS_THRESHOLDS, evaluateStatus(), FALLBACK_STATUS_THRESHOLD, LadderStatus, lastActivityAt(), STATUS_LADDER (+11 more)

### Community 53 - "compilerOptions"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, forceConsistentCasingInFileNames, lib, module, moduleDetection, moduleResolution (+13 more)

### Community 54 - "Overview page (entry detail, Overview.html)"
Cohesion: 0.12
Nodes (20): general/errors.css, general/prompts.css, general/theme.css, general/transitions.css, overview/base.css, overview/content.css, overview/editing.css, reading-list/base.css (+12 more)

### Community 55 - "libraryCrypto.ts"
Cohesion: 0.20
Nodes (22): IdbKeyStore (keyStore.ts), base32(), checkPassphrase(), createEncryption(), enc, MIN_PASSPHRASE_LENGTH, NewEncryption, newRecoveryKey() (+14 more)

### Community 56 - "TagsSystem"
Cohesion: 0.16
Nodes (6): Colour, getRandomColor(), TagAutocomplete, TagName, TagsSystem, getAllTags()

### Community 58 - "feedDetection.ts"
Cohesion: 0.10
Nodes (14): POLL_ALARM, puts(), AlarmListener, asFolder(), FakeAlarms, FakeDavOptions, FakeDavServer, LoggedRequest (+6 more)

### Community 59 - "WarningMessage"
Cohesion: 0.09
Nodes (13): getCurrentTab(), showNotice(), browserApi, g, BuildElement, ConsoleLevel, ErrorElements, Message (+5 more)

### Community 60 - ".from"
Cohesion: 0.06
Nodes (20): storedKeyOf(), dragonnap, saved(), store, createHermidata(), pageFor(), createEntry(), createEntry() (+12 more)

### Community 61 - "pickerFeedback.ts"
Cohesion: 0.18
Nodes (10): getHost(), MATCH_MARGIN, MIN_MATCH_SCORE, resolveItem(), scoreCandidate(), seriesUrlSimilarity(), CalcDiff(), levenshteinDistance() (+2 more)

### Community 62 - "HermidataService"
Cohesion: 0.16
Nodes (14): getAllRawFeeds(), readAllHermidata(), readAllRawFeeds(), getAllRawFeeds(), getRawFeedByTitle(), migrateSettings(), setAllHermidata(), MigrationDb (+6 more)

### Community 63 - "HermidataSync engine"
Cohesion: 0.15
Nodes (15): Conflict resolution (most recent edit wins), Library encryption, HermidataSync engine, HMENC1 encrypted envelope, LibraryEncryption settings card, LibrarySync settings card, Per-device state (storage.local keys), Recovery keys (+7 more)

### Community 64 - "getElement"
Cohesion: 0.14
Nodes (7): getHermidataNotification(), getHermidataWithRssFromBackground(), RSS_CHANGED_EVENT, RSS, setActiveModeButton(), RSSData, RssDOM

### Community 65 - "confirm.ts"
Cohesion: 0.18
Nodes (20): setClassicLoading(), activateOther(), activateSetup(), confirmMigrationPrompt(), createDialog(), customConfirm(), customPrompt(), deactivateOther() (+12 more)

### Community 67 - "picker.ts"
Cohesion: 0.11
Nodes (24): handleGetLastSync(), Respond, Route, routes, findPaths(), handleGetAllPossiblePaths(), handleGetRSS(), handleInvalidateRSS() (+16 more)

### Community 68 - "BookmarkTitle.ts"
Cohesion: 0.23
Nodes (14): BOOKMARK_TITLE_PLACEHOLDERS, escapeRegExp(), extractTitleFromFormattedBookmark(), formatBookmarkTitle(), isValidBookmarkTitleFormat(), missingBookmarkTitlePlaceholders(), parseBookmarkTitleFormat(), PLACEHOLDER_SPLIT (+6 more)

### Community 69 - "SearchAutocompleteListener.test.ts"
Cohesion: 0.13
Nodes (5): FakeDocument, fakeDocument, FakeElement, searchInput, SearchWiring

### Community 70 - "Account and Connection section"
Cohesion: 0.18
Nodes (14): Spreadsheet URL prompt, Account and Connection section, Auto-subscribe bookmarks with similarity threshold, Bookmark title format editor, Optional sync encryption card (passphrase, recovery keys), Extension Behavior section, Google Spreadsheet and account card, Keyboard shortcuts (browser-wide and popup) (+6 more)

### Community 71 - "InputArraySheetType"
Cohesion: 0.17
Nodes (20): onSettingsSaved(), ActiveWebTab, Command, getActiveWebTab(), initShortcuts(), isCommand(), notifyAmbiguous(), notifyNoPast() (+12 more)

### Community 73 - "Library page (Library.html)"
Cohesion: 0.18
Nodes (13): general/buttons.css, library/base.css, library/feed.css, library/merge.css, library/merger.css, Library page (Library.html), Bulk open confirm prompt (customConfirm), Library entries container with view mode toggle (+5 more)

### Community 74 - "steps"
Cohesion: 0.15
Nodes (12): runs-on, steps, HEAD_REF, jobs, check-source-branch, name, on, pull_request (+4 more)

### Community 75 - "Hermidata browser extension"
Cohesion: 0.11
Nodes (25): alarms permission, Browser bookmark integration, Browser sync, cookies permission, Data & Privacy, declarativeNetRequestWithHostAccess permission, Installation (Developer), Firefox permanent install via policies (+17 more)

### Community 76 - "fuzzy.ts"
Cohesion: 0.14
Nodes (17): createMissingFolders(), createNestedFolders(), findFolderPath(), findNestedFolder(), getBookmarkChildren(), getFolderRootId(), bestTitleSimilarity(), detectFuzzyBookmark() (+9 more)

### Community 77 - "debugLog"
Cohesion: 0.29
Nodes (7): fetchFeedText(), fetchWithRetry(), fetchWithTimeout(), rateLimitWait(), tail, withFeedLock(), retryAfterMs()

### Community 78 - "sheets.test.ts"
Cohesion: 0.15
Nodes (11): BackgroundStorageItems, clearToken(), getToken(), signIn(), handleVerifySheet(), browser, entry, fetchMock (+3 more)

### Community 79 - "CustomConfirm.test.ts"
Cohesion: 0.17
Nodes (3): dialog(), FakeNode, nodesOf()

### Community 80 - "ImportChecks.ts"
Cohesion: 0.39
Nodes (9): countItems(), ImportError, importResultText(), isPlainObject(), looksLikeHermidata(), mergeSection(), parseHermidataImport(), parseSettingsImport() (+1 more)

### Community 81 - ".GetUrl"
Cohesion: 0.24
Nodes (7): addBookmark(), createBookmark(), replaceBookmark(), writeToBookmarks(), saveNovel(), InputArraySheetType, bookmarkTitleValues()

### Community 83 - "sync.encryption.test.ts"
Cohesion: 0.19
Nodes (7): FeedDetection, RawScrapedItem, RawScrappedFeed, resolveHref(), isDisconnected(), sendToBackground(), sendMessage

### Community 84 - "mangaUpdatesPace.ts"
Cohesion: 0.24
Nodes (11): mangaUpdatesFeedLabel(), estimateRemainingMs(), formatDuration(), MANGAUPDATES_CYCLE_MS, MAX_ETA_MS, MAX_SLOWDOWN, MAX_THROTTLE_PAUSE_MS, nextSlowdown() (+3 more)

### Community 86 - "rssNotify.ts"
Cohesion: 0.31
Nodes (10): createItemNotification(), createSummaryNotification(), initRssNotificationClicks(), itemNotificationText(), notificationType(), notifyNewReleases(), openAndClear(), summaryNotificationText() (+2 more)

### Community 87 - "Accessibility.ts"
Cohesion: 0.20
Nodes (6): InteractiveRole, makeButtonLike(), makeSortOption(), makeTriStateOption(), TRI_STATE_LABEL, wired

### Community 88 - "Popup page (popup.html)"
Cohesion: 0.18
Nodes (11): marker/add-marker-menu.css, marker/general.css, marker/main-menu.css, marker/manager-menu.css, popup/classic.css, popup/item-chooser.css, popup/rss-feed.css, Popup page (popup.html) (+3 more)

### Community 89 - "classicLoading.test.ts"
Cohesion: 0.33
Nodes (3): fakeElement(), fields, main

### Community 90 - ".tryPush"
Cohesion: 0.19
Nodes (8): PickedElementData, PICKER_PANEL_ID, dedupeContainerTexts(), getMultipleTitles(), isConcatenationOfOthers(), PickerFeedbackCallbacks, PickerFeedbackController, PickerFeedbackView

### Community 91 - "RelatedWorks.test.ts"
Cohesion: 0.06
Nodes (14): LookupPatch, createItem(), createPanel(), element(), MATCH, mocks, createHermidata(), createEntry() (+6 more)

### Community 92 - "details.ts"
Cohesion: 0.20
Nodes (10): general/context-menu.css, general/dual-range-slider.css, general/loading.css, settings/base.css, settings/folder-mapping.css, settings/folder-mapping-layout.css, settings/import-and-actions.css, settings/sections.css (+2 more)

### Community 93 - "Classic view (title, chapter, type, status, tags, notes)"
Cohesion: 0.22
Nodes (10): Markers card (search and sort), Add marker popover, Classic view (title, chapter, type, status, tags, notes), Marker manager popover, Marker menu popover, RSS link state indicator, RSS view (subscribe, notifications, entries, sync), Save and save as separate item actions (+2 more)

### Community 94 - "LibraryLazyRender.test.ts"
Cohesion: 0.28
Nodes (10): aniListTitles(), fetchMangaUpdatesCover(), fetchSeriesTitles(), LookupError, LookupTimeoutError, postJson(), requestJson(), searchAniList() (+2 more)

### Community 95 - "SeparateItem.test.ts"
Cohesion: 0.38
Nodes (6): linkAsSameStory(), linkHermidata(), createPage(), seed(), settings, store

### Community 96 - "KeyStore"
Cohesion: 0.14
Nodes (4): idb, IdbKeyStore, KeyStore, MemoryKeyStore

### Community 97 - "subscribableHint.test.ts"
Cohesion: 0.33
Nodes (3): button, dot, fakeElement()

### Community 98 - "Toast"
Cohesion: 0.15
Nodes (11): feedDetector, CancelPickingMessage, ChildInfo, ElementAttribute, ElementPickedMessage, ElementPickerCallbacks, NAVIGATION_KEYS, PickingCancelledMessage (+3 more)

### Community 100 - "shouldReplaceOrBlock"
Cohesion: 1.00
Nodes (3): shouldReplaceOrBlock(), isSheetArray(), returnExistingRowInfo()

### Community 102 - "openLink"
Cohesion: 0.17
Nodes (10): ElementPicker, handleStartPickingFlow(), pendingPicks, settlePick(), waitForPick(), RuntimeMessage, PickResultResponse, Listener (+2 more)

### Community 103 - "WebDAV server setup"
Cohesion: 0.29
Nodes (7): FakeDavServer test fake, sync.live.test.ts (real server test), Nextcloud / ownCloud setup, rclone local test server, Sync test suites, WebDAV server setup, Development commands

### Community 104 - "Extension Behavior section"
Cohesion: 0.52
Nodes (7): Import from browser bookmarks section, Content Types and Statuses section, Default Bookmark Settings section (popup and context menu defaults), Folder Mapping section (root, aliases, custom rules, sub-folders), Import and Export section (backup, settings, entries, mapping, MAL, developer data), Settings sidebar navigation, Tag Management section (add, edit, merge)

### Community 107 - "Settings"
Cohesion: 0.13
Nodes (13): Build, defaultSettings, getGoogleSheetURL(), getSpreadsheetUrl(), migrateStandaloneSheetUrl(), resetSettings(), setSpreadsheetUrl(), sheetUrlInput() (+5 more)

### Community 108 - "AlarmsLike"
Cohesion: 0.17
Nodes (9): EXCLUDE, files, INCLUDE, listFiles(), outDir, outFile, root, { version } (+1 more)

### Community 109 - "Library sync (docs)"
Cohesion: 0.17
Nodes (13): Adding a backend, Backend contract (read/write/watch), Browser sync (about 100 KB quota), BrowserSyncBackend, Library sync (docs), LocalBackend, Security and privacy, Notes for store listing and privacy policy (+5 more)

### Community 111 - "getSettings"
Cohesion: 0.14
Nodes (18): applyContextMenuSetting(), createContextMenu(), initContextMenus(), menuUpdate, refreshContextMenu(), ensureRssAlarm(), getCurrentDate(), initFeeds() (+10 more)

### Community 113 - "MergeRobustness.test.ts"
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

### Community 122 - ".GetLatestRssFeed"
Cohesion: 0.20
Nodes (10): scripts, bench, build, dev, package, package:source, sync:server, test (+2 more)

### Community 123 - "FakeIntersectionObserver"
Cohesion: 0.22
Nodes (6): dirty, EXCLUDE, outDir, outFile, root, { version }

### Community 126 - "Picking.test.ts"
Cohesion: 0.29
Nodes (6): dependencies, fast-xml-parser@^5.11.1, idb@^8.0.3, @jaames/iro@^5.5.2, fast-xml-parser, @jaames/iro

### Community 129 - "debugLog"
Cohesion: 0.44
Nodes (4): getAllHermidata(), unlinkHermidata(), debugLog(), debugTable()

### Community 134 - "engines"
Cohesion: 0.67
Nodes (3): engines, node, npm

## Knowledge Gaps
- **64 isolated node(s):** `Sync types (SyncBackend, RemoteBlob, WriteResult, SyncBackendConfig)`, `Adding a backend`, `Backend contract (read/write/watch)`, `Notes for store listing and privacy policy`, `FakeDavServer test fake` (+59 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 746 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `mangaUpdatesFeedLinker.ts`, `types/index.ts`, `mangaUpdatesFeeds.ts`, `ref_node_path`, `sheets.ts`, `settings/controller.ts`, `libraryCrypto.ts`, `StringOutput.ts`, `sync.engine.ts`, `package.json`, `BookmarkController`, `load.ts`, `saveCurrentTab.test.ts`, `rssNotify.ts`, `rss/controller.ts`, `fixtures.ts`, `core/shortcuts.ts`, `parseXML.ts`, `rank.ts`, `library/controller.ts`, `syncConfig.ts`, `background/shortcuts.ts`, `reading-list/controller.ts`, `Hermidata`, `in/main.ts`, `WebDavBackend`, `StorageId.test.ts`, `Relations.ts`, `BrowserSyncBackend`, `FakeElement`, `NovelStatusCalculator.ts`, `feedDetection.ts`, `.from`, `pickerFeedback.ts`, `HermidataService`, `SettingsMigration`, `picker.ts`, `BookmarkTitle.ts`, `SearchAutocompleteListener.test.ts`, `fuzzy.ts`, `debugLog`, `sheets.test.ts`, `CustomConfirm.test.ts`, `ImportChecks.ts`, `sync.encryption.test.ts`, `mangaUpdatesPace.ts`, `classicLoading.test.ts`, `RelatedWorks.test.ts`, `LibraryLazyRender.test.ts`, `SeparateItem.test.ts`, `subscribableHint.test.ts`, `FeedDiscovery.test.ts`, `openLink`, `Settings`, `getSettings`, `Listeners.ts`, `SaveNovelQueue.test.ts`?**
  _High betweenness centrality (0.132) - this node is a cross-community bridge._
- **What connects `Sync types (SyncBackend, RemoteBlob, WriteResult, SyncBackendConfig)`, `Adding a backend`, `Backend contract (read/write/watch)` to the rest of the system?**
  _64 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `mangaUpdatesFeedLinker.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07676767676767676 - nodes in this community are weakly interconnected._
- **Why does `Hermidata` connect `Hermidata` to `mangaUpdatesFeedLinker.ts`, `types/index.ts`, `mangaUpdatesFeeds.ts`, `HermidataModel`, `settings/controller.ts`, `HermidataSync`, `Storage.ts`, `StringOutput.ts`, `sync.engine.ts`, `ReadingListController`, `logConsoleError`, `rssCache.ts`, `BookmarkController`, `load.ts`, `saveCurrentTab.test.ts`, `rssNotify.ts`, `rss/controller.ts`, `sync.ts`, `oldVersions.ts`, `fixtures.ts`, `Hermidata`, `rank.ts`, `constants/index.ts`, `library/controller.ts`, `background/shortcuts.ts`, `migration/Settings.ts`, `reading-list/controller.ts`, `HermidataController`, `render.ts`, `in/main.ts`, `StorageId.test.ts`, `HermidataSelector.ts`, `Relations.ts`, `vitest`, `details.ts`, `FakeElement`, `NovelStatusCalculator.ts`, `feedDetection.ts`, `.from`, `pickerFeedback.ts`, `HermidataService`, `getElement`, `confirm.ts`, `picker.ts`, `ImportChecks.ts`, `LibraryBuilder`, `RelatedWorks.test.ts`, `SeparateItem.test.ts`, `FeedDiscovery.test.ts`, `openLink`, `Controller`, `SaveNovelQueue.test.ts`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **Should `types/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06502732240437159 - nodes in this community are weakly interconnected._
- **Why does `HermidataModel` connect `HermidataModel` to `mangaUpdatesFeedLinker.ts`, `types/index.ts`, `mangaUpdatesFeeds.ts`, `sheets.ts`, `settings/controller.ts`, `Storage.ts`, `StringOutput.ts`, `BookmarkController`, `load.ts`, `saveCurrentTab.test.ts`, `rss/controller.ts`, `sync.ts`, `fixtures.ts`, `core/shortcuts.ts`, `Hermidata`, `rank.ts`, `constants/index.ts`, `library/controller.ts`, `migration/Settings.ts`, `reading-list/controller.ts`, `HermidataController`, `render.ts`, `Hermidata`, `bookmarks.ts`, `in/main.ts`, `StorageId.test.ts`, `HermidataSelector.ts`, `Relations.ts`, `details.ts`, `FakeElement`, `NovelStatusCalculator.ts`, `.from`, `pickerFeedback.ts`, `getElement`, `confirm.ts`, `picker.ts`, `BookmarkTitle.ts`, `InputArraySheetType`, `fuzzy.ts`, `sheets.test.ts`, `ImportChecks.ts`, `.GetUrl`, `RelatedWorks.test.ts`, `SeparateItem.test.ts`, `openLink`, `getSettings`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Should `mangaUpdatesFeeds.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1471264367816092 - nodes in this community are weakly interconnected._