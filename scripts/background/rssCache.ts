import { debugLog } from "../shared/utils/Log";
import { logConsoleError } from "../shared/utils/ErrorMessage";
import { getHermidataWithRss } from "../rss/load"
import { ext } from "../shared/utils/BrowserCompat"
import { putAllRawFeeds } from "../shared/db/db"
import type { DetectedFeed, Filters, Hermidata, QueuedNovelSave, RawFeed, SaveNovelResponse, SaveTargetOptions } from "../shared/types"
import { updateCurrentBookmarkAndIcon, writeToBookmarks } from "./bookmarks"
import { writeToSheet } from "./sheets"
import { HermidataModel } from "../shared/utils/HermidataSelector"
import { getAllUnread } from "../shared/utils/Unread"
import { PastHermidata } from "../popup/core/Past"
import { updateUnreadBadge } from "./rssNotify"
import { generateRssFeedId } from "../shared/utils/StringOutput"
import { fetchFeedText, looksLikeHtml } from "./feedFetch"
import { getLatestToken, parseChannelInfo, parseFeedXml, parseItems } from "./parseXML"
import { runStorageCall } from "../shared/db/Storage"
import { scheduleAltTitleLookup, storedKeyOf } from "./altTitles"

let rssCache: Record<string, Hermidata> | null = null
let rssCachePromise: Promise<Record<string, Hermidata>> | null = null
const runningNovelSaves = new Map<string, Promise<SaveNovelResponse>>()
const queuedNovelSaves = new Map<string, QueuedNovelSave>()

export function initRssCache() {
    void rebuildRssCache().then(refreshBadgeFrom);
}

/** Rebuilds the cache from storage; a newer rebuild started meanwhile wins */
export function rebuildRssCache(): Promise<Record<string, Hermidata>> {
    // the popup and the background each keep their own copy of all items: re-read what the popup saved
    PastHermidata.invalidateCache();
    const promise: Promise<Record<string, Hermidata>> = getHermidataWithRss().then(result => {
        if (rssCachePromise === promise) rssCache = structuredClone(result); // deep copy into cache
        return result;
    });
    rssCache = null;
    rssCachePromise = promise;
    return promise;
}

/** The items with RSS as the popup sees them ( stored items merged with the raw feeds ) */
export function getRssData(): Promise<Record<string, Hermidata>> {
    if (rssCache) return Promise.resolve(rssCache);
    return rssCachePromise ?? rebuildRssCache();
}

function refreshBadgeFrom(data: Record<string, Hermidata>): Promise<void> {
    return updateUnreadBadge(getAllUnread(data).length);
}

/** From the popup when it opens: the badge follows what the popup will show */
export function handleRefreshRssBadge(): void {
    void getRssData().then(refreshBadgeFrom).catch(error => logConsoleError('[RSS] badge refresh failed:', error));
}

export function handleGetRSS(sendResponse: (r: unknown) => void): true {
    getRssData()
        .then(data => sendResponse({ status: 'ready', data }))
        .catch(error => sendResponse({ status: 'failed', error: String(error) }));
    return true
}

export function handleInvalidateRSS(sendResponse: (r: unknown) => void): true {
    const rebuilt = rebuildRssCache();
    rebuilt.then(refreshBadgeFrom).catch(error => logConsoleError('[RSS] cache rebuild failed:', error));
    // answer once the new data is there, so a GET_RSS right after sees it
    rebuilt.then(() => sendResponse({ status: 'ok' }), () => sendResponse({ status: 'failed' }));
    return true
}

export function handleSaveNovel(data: Hermidata, args: SaveTargetOptions, sendResponse: (r: unknown) => void): true {
    void saveNovelDirect(data, args).then(sendResponse);
    return true;
}

/** One save per item at a time; a save asked for meanwhile runs after it, with the newest data asked for */
export function saveNovelDirect(data: Hermidata, args: SaveTargetOptions): Promise<SaveNovelResponse> {
    const running = runningNovelSaves.get(data.id);
    return running ? queueNovelSave(data, args, running) : startNovelSave(data, args);
}

function startNovelSave(data: Hermidata, args: SaveTargetOptions): Promise<SaveNovelResponse> {
    const save = saveNovelSafely(data, args).finally(() => {
        if (runningNovelSaves.get(data.id) === save) runningNovelSaves.delete(data.id);
    });
    runningNovelSaves.set(data.id, save);
    return save;
}

function queueNovelSave(data: Hermidata, args: SaveTargetOptions, running: Promise<SaveNovelResponse>): Promise<SaveNovelResponse> {
    const queued = queuedNovelSaves.get(data.id);
    if (queued) {
        Object.assign(queued, { data, args });
        return queued.result;
    }
    const next = { data, args } as QueuedNovelSave;
    next.result = running.then(() => {
        queuedNovelSaves.delete(data.id);
        return startNovelSave(next.data, next.args);
    });
    queuedNovelSaves.set(data.id, next);
    return next.result;
}

async function saveNovelSafely(data: Hermidata, args: SaveTargetOptions): Promise<SaveNovelResponse> {
    try {
        return await saveNovel(data, args);
    } catch (error) {
        logConsoleError('[Background] Save failed:', error);
        return { success: false, errors: [error instanceof Error ? error.message : String(error)] };
    }
}

async function saveNovel(data: Hermidata, args: SaveTargetOptions): Promise<SaveNovelResponse> {
    const hermidata = new HermidataModel(data);
    const errors: string[] = [];
    
    if (args.allowedSendSHeet) {
        try {
            await writeToSheet(hermidata, args.statusIsDefault);
        } catch (err) {
            logConsoleError('[Background] Sheet write failed:', err);
            errors.push(`Sheet sync failed: ${err instanceof Error ? err.message : String(err)}`);
        }
    }
    if (args.allowedSendBookmark) {
        try {
            await writeToBookmarks(hermidata, args.statusIsDefault);
        } catch (err) {
            logConsoleError('[Background] Bookmark write failed:', err);
            errors.push(`Bookmark save failed: ${err instanceof Error ? err.message : String(err)}`);
        }
    }
    try {
        await updateCurrentBookmarkAndIcon(hermidata.getBookmark().color, hermidata.GetUrl());
    } catch (err) {
        logConsoleError('[Background] Icon update failed:', err);
    }

    debugLog('[Background] SAVE_NOVEL complete', ...(errors.length ? [{ errors }] : []));
    scheduleAltTitleLookup(storedKeyOf(data)); // in the background; does nothing unless the user switched the lookup on
    return errors.length === 0 ? true : { success: false, errors };
}

/** Feeds the content script found on a page: each is fetched once and stored under its own address */
export async function handleBuildAndSaveRawFeeds(detected: DetectedFeed[], sendResponse: (r: unknown) => void): Promise<true> {
    const results = await Promise.allSettled((detected ?? []).map(buildRawFeed));
    const feeds = results.flatMap(r => r.status === 'fulfilled' && r.value ? [r.value] : []);

    if (!feeds.length) { sendResponse({ status: 'failed' }); return true; }
    try {
        await putAllRawFeeds(feeds);
        debugLog(`Saved ${feeds.length} feed(s)`);
        sendResponse({ status: 'ok' });
    } catch (err) {
        logConsoleError('[Hermidata] Could not save the detected feeds:', err);
        sendResponse({ status: 'failed' });
    }
    return true
}

async function buildRawFeed(detected: DetectedFeed): Promise<RawFeed | null> {
    if (!detected?.url) return null;
    try {
        const result = await fetchFeedText(detected.url);
        if (result.status !== 'ok' || looksLikeHtml(result.text)) return null;
        const doc = parseFeedXml(result.text);
        const latestItem = doc ? parseItems(doc, detected.title) : null;
        if (!doc || !latestItem) {
            console.warn(`[Hermidata] ${detected.url} is not a feed, or has no items`);
            return null;
        }
        const channel = parseChannelInfo(doc);
        return {
            id: generateRssFeedId(latestItem.title, detected.url),
            title: latestItem.title,
            url: detected.url, // the feed's own address: the feed check fetches this, so never a chapter link
            domain: detected.domain || new URL(detected.url).hostname.replace(/^www\./, ''),
            lastFetched: new Date().toISOString(),
            lastBuildDate: channel.lastBuildDate ?? new Date(),
            image: channel.image,
            latestItem,
            lastToken: getLatestToken(doc, result.text),
            // no validators: the next feed check fetches it in full and moves the linked items along
            etag: null,
            lastModified: null,
        };
    } catch (err) {
        console.warn(`[Hermidata] Failed to fetch feed ${detected.url}:`, err);
        return null;
    }
}

const settingsListeners = new Set<() => void>();
/** Called after a page saved the settings through STORAGE_CALL */
export function onSettingsSaved(listener: () => void): void {
    settingsListeners.add(listener);
}

/** A page ( through `dbAccess` ) asks for one of the `storageCalls`: it runs the same function the background itself uses */
export async function handleStorageCall(fn: unknown, args: unknown, sendResponse: (r: unknown) => void): Promise<true> {
    const response = await runStorageCall(fn, args);
    sendResponse(response);
    if (response.success && fn === 'setSettings') {
        for (const listener of settingsListeners) listener();
    }
    return true;
}

export async function handleGetAllPossiblePaths(sendResponse: (r: unknown) => void, searchStart?: string): Promise<true> {
    // Immediately start the async work
    const results = await ext.bookmarks.search({ title: searchStart || '' });
    const searchStartID = (results.length > 0) ? results[0].id : null;
    
    let bookmarkTreeNodes;
    if (searchStartID) bookmarkTreeNodes = await ext.bookmarks.getSubTree(searchStartID)
    else bookmarkTreeNodes = await ext.bookmarks.getTree();
    
    const paths = new Set<string>();
    for (const node of bookmarkTreeNodes || []) {
        if (!node.id && !node.title || node.url) continue; // skip if no id/title or if it's a bookmark (has url)
        paths.add(node.title);
        findPaths(node).forEach(path => paths.add(path));
    }
    
    sendResponse({ status: 'ready', data: [...paths] }); // Match your expected response format
    
    return true; // Keep the message channel open
}

function findPaths(node: chrome.bookmarks.BookmarkTreeNode, currentPath = ''): string[] {
    if (!node.id && !node.title || node.url) return [currentPath]; // skip if no id/title or if it's a bookmark (has url)
    const newPath = currentPath ? `${currentPath}/${node.title}` : node.title;
    if (!node.children) return [newPath];
    return node.children.flatMap(child => findPaths(child, newPath));
}
export function handleLocalFilterReset(sendResponse: (r: unknown) => void): true {
    ext.storage.local.get('lastFilter', (result: { lastFilter: Filters }) => {
        if (ext.runtime.lastError) return logConsoleError(ext.runtime.lastError.message);
        if (result.lastFilter) ext.storage.local.remove('lastFilter');
    })
    sendResponse({ status: 'ok' });
    return true;
}