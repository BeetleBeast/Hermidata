import { debugLog } from "../utils/Log";
import { logConsoleError } from "../utils/ErrorMessage";
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { type Hermidata, type HermidataV11, type HermidataV12, type RawFeed, type Settings, type AnyNovelType, type AnyReadStatus, type HermidataV5 } from '../types';
import { ext } from '../utils/BrowserCompat';
import { pushToSync, removeFromSync } from '../sync/syncClient';
import { LEGACY_SHEET_URL_KEY } from '../sync/BrowserSyncBackend';
import { HermidataMigration } from '../migration/Hermidata';
import { defaultSettings, HERMIDATA_VERSION } from '../constants';
import type { AnyHermidataVersion, HermidataV1, HermidataV10, HermidataV2, HermidataV3, HermidataV4, HermidataV6, HermidataV7, HermidataV8, HermidataV9 } from '../types/oldVersions';
import type { OnlyPlainHermidata } from '../types/popup';
import { announceChange } from './changes';


// ============================================================
// Schema
// ============================================================

interface HermidataSchema extends DBSchema {
    hermidata: {
        key: string;
        value: Hermidata;
        indexes: {
            'by-title': string;
            'by-type': AnyNovelType;
            'by-status': AnyReadStatus;
            'by-source': string;
            'by-updated': string;
        };
    };
    feeds: {
        key: string;           // hashed title key ( is url instead )
        value: RawFeed;
        indexes: {
            'by-domain': string;
            'by-url': string;
        };
    };
    settings: {
        key: string;           // single record: 'Settings'
        value: Settings;
    };
    images: {
        key: string;
        value: Blob;
        indexes: {
            'by-id': string;
        }
    };
}

// ============================================================
// DB init — singleton promise so every module shares one connection
// ============================================================

const SETTINGS_KEY = 'Settings';

const DB_NAME = 'Hermidata';
const DB_VERSION = 2;

let _db: IDBPDatabase<HermidataSchema> | null = null;

export async function getDb(): Promise<IDBPDatabase<HermidataSchema>> {
    if (_db) return _db;

    _db = await openDB<HermidataSchema>(DB_NAME, DB_VERSION, {
        upgrade(db) {
            // ---- hermidata store ----
            if (!db.objectStoreNames.contains('hermidata')) {
                const hermidataStore = db.createObjectStore('hermidata', { keyPath: 'id' });
                hermidataStore.createIndex('by-title',   'title',          { unique: false });
                hermidataStore.createIndex('by-type',    'type',           { unique: false });
                hermidataStore.createIndex('by-status',  'status',         { unique: false });
                hermidataStore.createIndex('by-source',  'source',         { unique: false });
                hermidataStore.createIndex('by-updated', 'meta.updated',   { unique: false });
            }

            // ---- feeds store ----
            if (!db.objectStoreNames.contains('feeds')) {
                const feedsStore = db.createObjectStore('feeds', { keyPath: 'url' });
                feedsStore.createIndex('by-domain', 'domain', { unique: false });
                feedsStore.createIndex('by-url',    'url',    { unique: true  });
            }

            // ---- settings store ----
            if (!db.objectStoreNames.contains('settings')) {
                db.createObjectStore('settings');
            }

            // ---- images store ----
            if (!db.objectStoreNames.contains('images')) {
                const imagesStore = db.createObjectStore('images');
                imagesStore.createIndex('by-id', 'id', { unique: true });

            }
        },
        blocked() {
            console.warn('[Hermidata DB] Upgrade blocked — close other tabs using the extension');
        },
        blocking() {
            // Another tab wants to upgrade — release our connection
            _db?.close();
            _db = null;
            console.warn('[Hermidata DB] Closing connection to allow upgrade in another tab');
        },
        terminated() {
            _db = null;
            logConsoleError('[Hermidata DB] Connection terminated unexpectedly');
        },
    });

    return _db;
}

// ============================================================
// Hermidata — CRUD
// ============================================================

/** Get a single entry by its hashed id key */
export async function getHermidataByKey(key: string): Promise<Hermidata | null> {
    try {
        const db = await getDb();
        return await db.get('hermidata', key) ?? null;
    } catch (err) {
        logConsoleError('[DB] getHermidataByKey:', err);
        return null;
    }
}

/**
 * Get all entries as a Record keyed by id. Throws when the read fails, so a failed read is never mistaken
 * for an empty library. Use this wherever the result decides what to write, delete or publish.
 */
export async function readAllHermidata(): Promise<Record<string, Hermidata>> {
    const db = await getDb();
    const all = await db.getAll('hermidata');
    return Object.fromEntries(all.map(h => [h.id, h]));
}

/** Get all entries as a Record keyed by id. A failed read is logged and gives {}: fine for display, see readAllHermidata */
export async function getAllHermidata(): Promise<Record<string, Hermidata>> {
    try {
        return await readAllHermidata();
    } catch (err) {
        logConsoleError('[DB] getAllHermidata:', err);
        return {};
    }
}

/** Add or replace an entry. Rejects when the write fails, so the caller never takes a lost save for a stored one */
export async function putHermidata(entry: Hermidata, sync: boolean = true): Promise<void> {
    const db = await getDb();
    await db.put('hermidata', entry);
    announceChange('hermidata');
    if (sync) pushToSync(entry);
}

/** Add or replace multiple entries in a single transaction — use this for bulk imports. Rejects when the transaction fails */
export async function putAllHermidata(entries: Hermidata[]): Promise<void> {
    if (entries.length === 0) return;
    const db = await getDb();
    const tx = db.transaction('hermidata', 'readwrite');
    await Promise.all([
        ...entries.map(e => tx.store.put(e)),
        tx.done,
    ]);
    announceChange('hermidata');
}

/** Delete a single entry */
export async function deleteHermidata(key: string, sync: boolean = true): Promise<void> {
    try {
        const db = await getDb();
        await db.delete('hermidata', key);
        announceChange('hermidata');
        if (sync) removeFromSync(key);
    } catch (err) {
        logConsoleError('[DB] deleteHermidata:', err);
    }
}

// ============================================================
// Hermidata — Index queries
// ============================================================

/** Get all entries of a given type */
export async function getHermidataByType(type: AnyNovelType): Promise<Hermidata[]> {
    try {
        const db = await getDb();
        return await db.getAllFromIndex('hermidata', 'by-type', type);
    } catch (err) {
        logConsoleError('[DB] getHermidataByType:', err);
        return [];
    }
}

/** Get all entries with a given read status */
export async function getHermidataByStatus(status: AnyReadStatus): Promise<Hermidata[]> {
    try {
        const db = await getDb();
        return await db.getAllFromIndex('hermidata', 'by-status', status);
    } catch (err) {
        logConsoleError('[DB] getHermidataByStatus:', err);
        return [];
    }
}

/** Get all entries from a given source domain */
export async function getHermidataBySource(source: string): Promise<Hermidata[]> {
    try {
        const db = await getDb();
        return await db.getAllFromIndex('hermidata', 'by-source', source);
    } catch (err) {
        logConsoleError('[DB] getHermidataBySource:', err);
        return [];
    }
}

/** Get all entries that have an RSS feed linked */
export async function getAllHermidataWithRss(preAll: Record<string, OnlyPlainHermidata> | null = null): Promise<Record<string, Hermidata>> {
    try {
        const all = preAll ?? await getAllHermidata();
        return Object.fromEntries(
            Object.entries(all).filter(([_, h]) => h.rss.length > 0)
        )
    } catch (err) {
        logConsoleError('[DB] getAllHermidataWithRss:', err);
        return {};
    }
}

// ============================================================
// Feeds — CRUD
// ============================================================

/** Get a single raw feed by URL */
export async function getRawFeedByUrl(url: string): Promise<RawFeed | null> {
    try {
        const db = await getDb();
        return await db.getFromIndex('feeds', 'by-url', url) ?? null;
    } catch (err) {
        logConsoleError('[DB] getRawFeedByUrl:', err);
        return null;
    }
}

/** Get all raw feeds as a Record keyed by URL. Throws when the read fails, like readAllHermidata */
export async function readAllRawFeeds(): Promise<Record<string, RawFeed>> {
    const db = await getDb();
    const all = await db.getAll('feeds');
    return Object.fromEntries(all.map(f => [f.url, f]));
}

/** Get all raw feeds as a Record keyed by URL. A failed read is logged and gives {}: fine for display, see readAllRawFeeds */
export async function getAllRawFeeds(): Promise<Record<string, RawFeed>> {
    try {
        return await readAllRawFeeds();
    } catch (err) {
        logConsoleError('[DB] getAllRawFeeds:', err);
        return {};
    }
}

/** Get all feeds for a given domain */
export async function getRawFeedsByDomain(domain: string): Promise<RawFeed[]> {
    try {
        const db = await getDb();
        return await db.getAllFromIndex('feeds', 'by-domain', domain);
    } catch (err) {
        logConsoleError('[DB] getRawFeedsByDomain:', err);
        return [];
    }
}

/** Add or replace a raw feed */
export async function putRawFeed(feed: RawFeed): Promise<void> {
    try {
        const db = await getDb();
        await db.put('feeds', feed);
        announceChange('feeds');
    } catch (err) {
        logConsoleError('[DB] putRawFeed:', err);
    }
}

/** Add or replace multiple feeds in a single transaction. Rejects when the transaction fails */
export async function putAllRawFeeds(feeds: RawFeed[]): Promise<void> {
    if (feeds.length === 0) return;
    const db = await getDb();
    const tx = db.transaction('feeds', 'readwrite');
    await Promise.all([
        ...feeds.map(f => tx.store.put(f)),
        tx.done,
    ]);
    announceChange('feeds');
}

/** Delete a feed by URL */
export async function deleteRawFeed(url: string): Promise<void> {
    try {
        const db = await getDb();
        await db.delete('feeds', url);
        announceChange('feeds');
    } catch (err) {
        logConsoleError('[DB] deleteRawFeed:', err);
    }
}

/** Deletes these feeds in one transaction. Rejects when it fails */
export async function removeRawFeeds(urls: string[]): Promise<void> {
    if (urls.length === 0) return;
    const db = await getDb();
    const tx = db.transaction('feeds', 'readwrite');
    await Promise.all([
        ...urls.map(url => tx.store.delete(url)),
        tx.done,
    ]);
    announceChange('feeds');
}
// ============================================================
// Images
// ============================================================

export async function dbSaveImage(id: string, blob: Blob): Promise<void> {
    try {
        const db = await getDb();
        
        await db.put('images', blob, id);
        announceChange('images');
    } catch (err) {
        logConsoleError('[DB] saveImage:', err);
        throw err;
    }
}
/** save multiple images in a single transaction */
export async function dbSaveAllImages(blobs: Record<string, Blob>): Promise<void> {
    const ids = Object.keys(blobs);
    try {
        const db = await getDb();
        const tx = db.transaction('images', 'readwrite');
        await Promise.all([
            ...ids.map(id => tx.store.put(blobs[id], id)),
            tx.done,
        ]);
        announceChange('images');
    } catch (err) {
        logConsoleError('[DB] saveAllImages:', err);
    }
}

export async function dbGetImage(id: string): Promise<Blob | undefined> {
    try {
        const db = await getDb();
        return await db.get('images', id);
    } catch (err) {
        logConsoleError('[DB] getImage:', err);
        return undefined;
    }
}
/** returns all images or a subset of them if ids are provided */
export async function dbGetAllImages(ids?: string[]): Promise<Blob[]> {
    try {
        const db = await getDb();
        if (ids === undefined) return await db.getAll('images');
        const allImages: Promise<Blob | undefined>[] = [];
        for (const id of ids) {
            const image = db.get('images', id);
            allImages.push(image);
        }
        const images = await Promise.all(allImages);
        return images.filter(image => image !== undefined);
    } catch (err) {
        logConsoleError('[DB] getAllImages:', err);
        return [];
    }
}
/** Moves an image to another id in one transaction. Resolves once that is committed, rejects when it failed */
export async function dbUpdateImageKey(oldId: string, newId: string): Promise<void> {
    if (oldId === newId) return; // nothing to do

    const db = await getDb();
    const tx = db.transaction('images', 'readwrite');
    const blob = await tx.store.get(oldId);

    // nothing stored under the old id — nothing to move
    if (!blob) return tx.done;

    await Promise.all([
        tx.store.put(blob, newId),
        tx.store.delete(oldId),
        tx.done,
    ]);
    announceChange('images');
}

export async function dbDeleteImage(id: string): Promise<void> {
    try {
        const db = await getDb();
        await db.delete('images', id);
        announceChange('images');
    } catch (err) {
        logConsoleError('[DB] deleteImage:', err);
        throw err;
    }
}


// ============================================================
// Wipe
// ============================================================

/** Empties every store: entries, feeds, images, settings and the migration flags. The database itself stays, so open pages keep working */
export async function clearAllLibraryData(): Promise<void> {
    const db = await getDb();
    const stores = ['hermidata', 'feeds', 'images', 'settings'] as const;
    const tx = db.transaction(stores, 'readwrite');
    await Promise.all([
        ...stores.map(store => tx.objectStore(store).clear()),
        tx.done,
    ]);
    for (const store of stores) announceChange(store);
}

// ============================================================
// Settings
// ============================================================

export async function getSettings(): Promise<Settings | null> {
    try {
        const db = await getDb();
        return await db.get('settings', SETTINGS_KEY) ?? null;
    } catch (err) {
        logConsoleError('[DB] getSettings:', err);
        return null;
    }
}

export async function putSettings(settings: Settings): Promise<void> {
    try {
        const db = await getDb();
        await db.put('settings', settings, SETTINGS_KEY);
        announceChange('settings');
    } catch (err) {
        logConsoleError('[DB] putSettings:', err);
    }
}

// ============================================================
// Migration — import from storage.sync / storage.local
// ============================================================

/**
 * One-time migration from chrome.storage to IndexedDB.
 * Call this on extension startup — it checks a flag so it only runs once.
 */
export async function migrateFromChromeStorage(): Promise<void> {
    const db = await getDb();
    const alreadyMigrated = await db.get('settings', 'migrated_v1');
    if (alreadyMigrated) return;

    // the writes happen out here, not in the callback, so a failed one rejects instead of leaving startup waiting forever
    const syncData = await new Promise<Record<string, unknown>>(resolve => ext.storage.sync.get(null, resolve));
    const entries: Hermidata[] = [];

    for (const [key, value] of Object.entries(syncData)) {
        if (key === 'Settings' || key === LEGACY_SHEET_URL_KEY) continue;
        if (typeof value === 'object' && value !== null && 'title' in value) {
            // Ensure id is set — old entries may use the key as their id
            entries.push({ id: key, ...value } as Hermidata);
        }
    }

    if (entries.length) await putAllHermidata(entries);
    // migrateSettings runs first and may already have stored the user's migrated settings: only fill an empty slot
    if (!(await getSettings())) await putSettings((syncData['Settings'] as Settings | undefined) ?? defaultSettings);

    // Mark as done
    await db.put('settings', true as unknown as Settings, 'migrated_v1');
    debugLog(`[DB] Migrated ${entries.length} entries from chrome.storage.sync`);
}
/**
 * Brings every entry to the latest version. Runs on every start until all of them made it: an entry that failed is
 * tried again next time, one that was migrated is already latest and skipped.
 */
export async function migrateHermidataToLatest(_allHermidata?: Record<string, Hermidata>): Promise<void> {
    const db = await getDb();
    const migrationFlag = `migrated_Hermidata_v${HERMIDATA_VERSION}`;
    const alreadyMigrated = await db.get('settings', migrationFlag);
    if (alreadyMigrated) return;

    
    const allHermidata = _allHermidata ?? await readAllHermidata(); // a failed read must not mark the migration as done
    const entries: Hermidata[] = [];
    let failCount: number = 0;

    for (const value of Object.values(allHermidata)) {
        
        if (isHermidataLatestVersion(value)) continue;
        
        const { result: hermidata, isMigratedSuccessfully} = HermidataMigration.migrateAllHermidataToLatest(value);
        if (isMigratedSuccessfully) entries.push(hermidata);
        else failCount++;
    }

    if (entries.length) await putAllHermidata(entries);
    debugLog(`[DB] Migrated ${entries.length} Hermidata entries to V${HERMIDATA_VERSION}`);

    if (failCount > 0) {
        logConsoleError(`[DB] ${failCount} Hermidata entries could not be migrated, trying again on the next start`);
        return;
    }
    await db.put('settings', true as unknown as Settings, migrationFlag);
    debugLog('[DB] Migration complete');
}
export function isHermidataV1( data: AnyHermidataVersion ): data is HermidataV1 {
    return (
        "Page_Title" in data &&
        "GoogleSheetURL" in data &&
        "Past" in data &&
        !("Hash" in data)
    );
}
export function isHermidataV2( data: AnyHermidataVersion ): data is HermidataV2 {
    return (
        "Page_Title" in data &&
        "GoogleSheetURL" in data &&
        "Past" in data &&
        "Hash" in data
    );
}
export function isHermidataV3( data: AnyHermidataVersion ): data is HermidataV3 {
    if (!("chapter" in data)) return false;
    return (
        "current" in data.chapter &&
        typeof data.chapter.current === 'string' &&
        "type" in data &&
        "status" in data && (
        !("originalRelease" in data) ||
        (typeof data.meta.tags === 'string'))
    );
}
export function isHermidataV4( data: AnyHermidataVersion ): data is HermidataV4 {
    if (!("chapter" in data)) return false;
    return (
        "current" in data.chapter &&
        typeof data.chapter.current === 'number' &&
        "type" in data &&
        "status" in data && (
        !("originalRelease" in data) ||
        (typeof data.meta.tags === 'string')) &&
        !("bookmarks" in data.chapter)

    );
}
export function isHermidataV5( data: AnyHermidataVersion ): data is HermidataV5 {
    if (!("chapter" in data)) return false;
    const hasCurrentChapter = "current" in data.chapter;
    const hasType = "type" in data;
    const hasStatus = "status" in data;
    const hasOriginalRelease = "originalRelease" in data || ("originalRelease" in data.meta && data.meta.originalRelease == null);
    const hasNotBookmarks = !("bookmarks" in data.chapter)

    return (
        hasCurrentChapter &&
        hasType &&
        hasStatus &&
        hasOriginalRelease &&
        hasNotBookmarks
    );
}
export function isHermidataV6( data: AnyHermidataVersion ): data is HermidataV6 {
    if (!("chapter" in data)) return false;
    return (
        "bookmarks" in data.chapter &&
        "revisitingCount" in data.chapter &&
        "type" in data &&
        "status" in data &&
        "bookmarkInUse" in data.meta
    );
}
export function isHermidataV7( data: AnyHermidataVersion ): data is HermidataV7 {
    if (!("chapter" in data)) return false;
    if (!("bookmarkInUse" in data.chapter)) return false;

    const hasBookmarks = "bookmarks" in data.chapter;
    const hasType = "type" in data;
    const hasStatus = ("status" in data);
    const hasNotScrollPosition = !("scrollPosition" in data.chapter.bookmarks[data.chapter?.bookmarkInUse]);

    return (
        hasBookmarks &&
        hasType &&
        hasStatus &&
        hasNotScrollPosition
    );
}
export function isHermidataV8( data: AnyHermidataVersion ): data is HermidataV8 {
    if (!("chapter" in data)) return false;
    if (!("bookmarkInUse" in data.chapter)) return false;
    
    const hasBookmarks = "bookmarks" in data.chapter;
    const hasType = "novelType" in data;
    const hasNotStatus = !("status" in data);
    const hasNotScrollPosition = !("scrollPosition" in data.chapter.bookmarks[data.chapter?.bookmarkInUse]);
    const hasUrlInRoot = "url" in data && data.url != undefined
        && typeof  data.url === "string" 
        && data.url.length > 0;
    return (
        hasBookmarks &&
        hasType &&
        hasNotStatus &&
        hasNotScrollPosition &&
        hasUrlInRoot
    )
}
export function isHermidataV9( data: AnyHermidataVersion ): data is HermidataV9 {
    if (!("chapter" in data)) return false;
    if (!("bookmarkInUse" in data.chapter)) return false;
    
    const hasBookmarks = "bookmarks" in data.chapter;
    const hasType = "novelType" in data;
    const hasNotStatus = !("status" in data);
    const bookmark = data.chapter?.bookmarks?.[data.chapter?.bookmarkInUse];
    const hasScrollPosition = bookmark != undefined 
        && "scrollPosition" in bookmark && bookmark.scrollPosition != undefined 
        && typeof  bookmark.scrollPosition === "number" 
        && !isNaN(bookmark.scrollPosition) && bookmark.scrollPosition >= 0;
    const hasUrlInRoot = "url" in data && data.url != undefined
        && typeof  data.url === "string" 
        && data.url.length > 0;
    return (
        hasBookmarks &&
        hasType &&
        hasNotStatus &&
        hasScrollPosition &&
        hasUrlInRoot
    )
}
export function isHermidataV10( data: AnyHermidataVersion ): data is HermidataV10 {
    if (!("chapter" in data)) return false;
    if (!("bookmarkInUse" in data.chapter)) return false;
    if ("version" in data && data.version === 10) return true;
    
    const hasBookmarks = "bookmarks" in data.chapter;
    const hasType = "novelType" in data;
    const hasNotStatus = !("status" in data);
    const bookmark = data.chapter?.bookmarks?.[data.chapter?.bookmarkInUse];
    const hasScrollPosition = bookmark != undefined 
        && "scrollPosition" in bookmark && bookmark.scrollPosition != undefined 
        && typeof  bookmark.scrollPosition === "number" 
        && !isNaN(bookmark.scrollPosition) && bookmark.scrollPosition >= 0;
    const hasUrlInBookmark = bookmark != undefined 
        && "url" in bookmark && bookmark.url != undefined
        && typeof  bookmark.url === "string";
    const hasNotContentRating = !("contentRating" in data.meta);
    return (
        hasBookmarks &&
        hasType &&
        hasNotStatus &&
        hasScrollPosition &&
        hasUrlInBookmark &&
        hasNotContentRating
    )
}
export function isHermidataV11( data: AnyHermidataVersion ): data is HermidataV11 {
    const hasCorrectVersion = (data as Hermidata)?.version === 11;
    
    return (
        hasCorrectVersion
    )

}
export function isHermidataV12( data: AnyHermidataVersion ): data is HermidataV12 {
    return (data as HermidataV12)?.version === 12;
}
export function isHermidataLatestVersion(data: AnyHermidataVersion): data is Hermidata {
    return 'version' in data && data.version === HERMIDATA_VERSION;
}


// ============================================================
// Export / Import (for backup & cross-browser restore)
// ============================================================

export type HermidataExport = {
    version: number;
    exportedAt: string;
    hermidata: Hermidata[];
    feeds: RawFeed[];
    settings: Settings | null;
};

/** Export everything as a plain object — serialize to JSON and let the user download it */
export async function exportAll(): Promise<HermidataExport> {
    const db = await getDb();
    const [hermidata, feeds, settings] = await Promise.all([
        db.getAll('hermidata'),
        db.getAll('feeds'),
        getSettings(),
    ]);
    return {
        version: DB_VERSION,
        exportedAt: new Date().toISOString(),
        hermidata,
        feeds,
        settings,
    };
}

/* Export Hermidata as a plain object — serialize to JSON and let the user download it*/
export async function exportHermidataOnly(): Promise<{ version: number; exportedAt: string; items: Hermidata[] }> {
    const db = await getDb();
    const AllHermidata = await db.getAll('hermidata');
    return {
        version: DB_VERSION,
        exportedAt: new Date().toISOString(),
        items: AllHermidata,
    };
}

/* Export RawFeeds as a plain object — serialize to JSON and let the user download it*/
export async function exportRawFeedsOnly(): Promise<{ version: number; exportedAt: string; items: RawFeed[] }> {
    const db = await getDb();
    const AllRawFeeds = await db.getAll('feeds');
    return {
        version: DB_VERSION,
        exportedAt: new Date().toISOString(),
        items: AllRawFeeds,
    };
}

/* Export Settings as a plain object — serialize to JSON and let the user download it*/
export async function exportSettingsOnly(): Promise<{ version: number; exportedAt: string; items: Settings | null }> {
    const settings = await getSettings()
    return {
        version: DB_VERSION,
        exportedAt: new Date().toISOString(),
        items: settings,
    };
}

/** Import from a previously exported JSON — merges by id, existing entries are overwritten */
export async function importAll(data: HermidataExport): Promise<void> {
    if (data.hermidata?.length) await putAllHermidata(data.hermidata);
    if (data.feeds?.length)     await putAllRawFeeds(data.feeds);
    if (data.settings)          await putSettings(data.settings);
    debugLog(`[DB] Imported ${data.hermidata?.length ?? 0} entries, ${data.feeds?.length ?? 0} feeds`);
}