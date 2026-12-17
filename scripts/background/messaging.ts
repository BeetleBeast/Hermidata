import { debugLog } from "../shared/utils/Log";
import { ext } from "../shared/utils/BrowserCompat"
import { PopupGuideStore } from "../shared/db/Storage"
import { countBookmarkRenames, renameBookmarks, updateCurrentBookmarkAndIcon } from "./bookmarks"
import { checkFeedsForUpdates, handleGetLastSync, handleReloadRss } from "./feeds"
import { handleBuildAndSaveRawFeeds, handleGetAllPossiblePaths, handleGetRSS, handleInvalidateRSS, handleLocalFilterReset, handleRefreshRssBadge, handleSaveNovel, handleStorageCall } from "./rssCache"
import { handleStartPickingFlow } from "./picking"
import { ready, whenReady } from "./ready"
import { showNotice } from "./notify"
import { handleLinkSheetRows, handleRestoreSheetRows, handleVerifySheet } from "./sheets"
import { handleRefreshSync, handleSetSyncBackend, handleSetSyncEncryption, handleSyncLocalChange, handleSyncRecordDelete, handleWipeAllData } from "./syncSettings"
import { countBackfill, startBackfill, stopBackfill } from "./altTitleBackfill"


type Respond = (response?: unknown) => void;
interface Route {
    run: (msg: any, respond: Respond) => unknown;
    respondsAsync: boolean; // false = fire and forget
};

const routes: Record<string, Route> = {
    SAVE_NOVEL: { run: (m, r) => handleSaveNovel(m.data, m.args, r), respondsAsync: true },
    RELOAD_RSS_SYNC: { run: (_, r) => handleReloadRss(r), respondsAsync: true },
    GET_LAST_SYNC: { run: (_, r) => handleGetLastSync(r), respondsAsync: true },
    GET_RSS: { run: (_, r) => handleGetRSS(r), respondsAsync: true },
    INVALIDATE_RSS: { run: (_, r) => handleInvalidateRSS(r), respondsAsync: true },
    REFRESH_RSS_BADGE: { run: () => handleRefreshRssBadge(), respondsAsync: false },
    BUILD_AND_SAVE_FEEDS: { run: (m, r) => handleBuildAndSaveRawFeeds(m.data, r), respondsAsync: true },
    GET_ALL_POSSIBLE_PATHS: { run: (m, r) => handleGetAllPossiblePaths(r, m.data), respondsAsync: true },
    STORAGE_CALL: { run: (m, r) => handleStorageCall(m.fn, m.args, r), respondsAsync: true },
    RESET_LOCAL_FILTERS: { run: (_, r) => handleLocalFilterReset(r), respondsAsync: true },
    START_PICKING_FLOW: { run: (m) => handleStartPickingFlow(m.entry, m.tabID), respondsAsync: false },
    SHOW_NOTICE_TOAST: { run: (m) => showNotice(m.message, m.closeAfterMs), respondsAsync: false },
    SYNC_SET_BACKEND: { run: (m, r) => handleSetSyncBackend(m.config, m.mode, r), respondsAsync: true },
    SYNC_REFRESH: { run: () => handleRefreshSync(), respondsAsync: false },
    SYNC_LOCAL_CHANGE: { run: () => handleSyncLocalChange(), respondsAsync: false },
    SYNC_RECORD_DELETE: { run: (m) => handleSyncRecordDelete(m.id), respondsAsync: false },
    WIPE_ALL_DATA: { run: (_, r) => handleWipeAllData(r), respondsAsync: true },
    VERIFY_SHEET: { run: (m, r) => handleVerifySheet(m.url, m.sheetName, r), respondsAsync: true },
    LINK_SHEET_ROWS: { run: (_, r) => handleLinkSheetRows(r), respondsAsync: true },
    RESTORE_SHEET_ROWS: { run: (m, r) => handleRestoreSheetRows(m.rows, r), respondsAsync: true },
    SYNC_SET_ENCRYPTION: { run: (m, r) => handleSetSyncEncryption(m.header ?? null, m.replace === true, r), respondsAsync: true },
    BOOKMARK_RENAME_COUNT: { run: async (m, r) => r(await countBookmarkRenames(m.format)), respondsAsync: true },
    BOOKMARK_RENAME_APPLY: { run: async (m, r) => r(await renameBookmarks(m.format)), respondsAsync: true },
    ALT_TITLE_BACKFILL_COUNT: { run: async (_, r) => r(await countBackfill()), respondsAsync: true },
    ALT_TITLE_BACKFILL_START: { run: async (_, r) => r(await startBackfill()), respondsAsync: true },
    ALT_TITLE_BACKFILL_STOP: { run: async (_, r) => { await stopBackfill(); r(true); }, respondsAsync: true },
};

export function initMessaging() {
    ext.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
        const route = routes[msg?.type];
        if (!route) return false; // not ours, don't hold the channel open

        ready.then(() => route.run(msg, sendResponse)).catch((error) => {
            console.error(`[Hermidata] ${msg.type} failed`, error);
            if (route.respondsAsync) sendResponse({ error: String(error) });
        });

        return route.respondsAsync; // synchronous, so the channel stays open
    });
}

export function initInstalled() {
    ext.runtime.onInstalled.addListener(whenReady(async details => {
        checkFeedsForUpdates();

        if (details.reason === "install") {
            // a new user is walked through the popup the first time they open it
            await PopupGuideStore.start();
        } else if (details.reason === "update") {
            const thisVersion = ext.runtime.getManifest().version;
            debugLog(`Updated to version ${thisVersion}`);
        }
    }));
    ext.runtime.onStartup.addListener(whenReady(() => {
        updateCurrentBookmarkAndIcon();
        checkFeedsForUpdates();
    }));
}