import { debugLog, debugTable, debugGroup, debugGroupEnd } from "../utils/Log";
import { logConsoleError } from "../utils/ErrorMessage";
import { CalcDiff, PastHermidata } from "../../popup/core/Past";
import { makeHermidata } from "../../popup/core/save";
import { confirmMigrationPrompt, customConfirm } from "../../popup/frontend/confirm";
import { getAllHermidata, getAllHermidataWithRss, getDb, readAllHermidata, readAllRawFeeds, isHermidataV1, isHermidataV10, isHermidataV2, isHermidataV3, isHermidataV4, isHermidataV5, isHermidataV6, isHermidataV7, isHermidataV8, isHermidataV9, removeRawFeeds } from "../db/db";
import { getHermidataViaKey, setAllHermidata, setAllRawFeeds, moveHermidata, dbAccess } from "../db/Storage";
import { getChapterFromTitle, normalizeDateToIso, generateBookmarkId, generateHermidataHash, generateRawFeedId, TrimTitle } from "..//utils/StringOutput";
import type { AllHermidata, AnyHermidataVersion, AnyNovelStatus, AnyNovelType, Bookmark, BookmarkV1, BookmarkV2, BookmarkV3, BookmarkV4, BookmarkV5, Feed, FeedItem, FeedItemV1, FeedV1, Hermidata, HermidataImageSource, HermidataV1, HermidataV10, HermidataV11, HermidataV12, HermidataV2, HermidataV3, HermidataV4, HermidataV5, HermidataV6, HermidataV7, HermidataV8, HermidataV9, Migration, migrationReturn, PotentialSameHermidata, RawFeed, RawFeedV1, Settings, HermidataMigrationConfiguration, ScalarConflict, ContentWarning } from "../types";
import { HermidataModel } from "../utils/HermidataSelector";
import { AutoSetAllHermidata } from "../utils/AutoSetAllHermidata";
import { getRelatedWorks, mergeRelations } from "../utils/Relations";
import { HERMIDATA_VERSION } from "../constants";


interface DuplicationResult {
    key_A: string;
    key_B: string;
    title_A: string;
    title_B: string;
    novelType_A: string;
    novelType_B: string;
    source_A: string;
    source_B: string;
    score: number;
}



const FEEDS_V2_FLAG = 'migrated_Feeds_V2';

export class HermidataMigration {

    private AllHermidata: AllHermidata | undefined;
    
    public async init() {
        this.AllHermidata = await PastHermidata.getAllHermidata();
    }
    /**
     *  Entry point to find potential duplicates by similarity score
     * @param threshold - The minimum similarity score for two entries to be considered duplicates
     * @returns 
     */
    public async findPotentialDuplicates(threshold: number = 0.9): Promise<Array<DuplicationResult>> {
        
        const data = this.AllHermidata || await getAllHermidata();
        const entries = Object.entries(data);
        const duplicates = [];

        debugGroup("[Duplication] Duplicate Title Scan");

        for (let i = 0; i < entries.length; i++) {
            const [keyA, valA] = entries[i];
            for (let j = i + 1; j < entries.length; j++) {
                const [, valB] = entries[j];

                // Skip if same source and title already identical
                if (valA.source === valB.source && valA.title === valB.title && valA.id === valB.id ) continue;

                const score = CalcDiff(valA.title, valB.title);
                if (score >= threshold) {
                    duplicates.push({
                        key_A: keyA,
                        key_B: keyA,
                        title_A: valA.title,
                        title_B: valB.title,
                        novelType_A: valA.novelType,
                        novelType_B: valB.novelType,
                        source_A: valA.source,
                        source_B: valB.source,
                        score
                    });

                    debugLog(`[DUPLICATE ${score.toFixed(2)}] (${valA.source}) "${valA.title}" ↔ (${valB.source}) "${valB.title}"`);
                }
            }
        }
        debugLog(`Scan complete: found ${duplicates.length} potential duplicates.`);

        debugGroupEnd();

        return duplicates;
    }
    /**
     * Entry to auto merge duplicates
     * @param threshold - decimal number dictating the threshold of similarity to merge found entries
     * @returns - merged Keys, titles, sources and levenshtein score
     */
    public async migrateAndAutoMergeDuplicates(threshold: number = 0.9): Promise<Array<DuplicationResult>> {
        // Step 1: migrate all old hashes first
        await this.migrateOldHashes();

        // Step 2: scan for duplicates
        const duplicates = await this.findPotentialDuplicates(threshold);

        if (!duplicates.length) {
            debugLog("No duplicates found after migration.");
            return [];
        }

        console.warn(`Found ${duplicates.length} potential duplicates.`);
        debugTable(
            duplicates.map(d => ({
                Title_A: d.title_A,
                Title_B: d.title_B,
                Score: d.score.toFixed(2),
            }))
        );

        // Step 3: automatically merge them
        for (const dup of duplicates) {
            await this.autoMergeDuplicate(dup.key_A, dup.key_B);
        }

        debugLog("All possible duplicates processed.");
        return duplicates;
    }
    /**
     * Automatically merges two entries by picking the one
     * with the highest chapter.latest (or the newest update).
     */
    private async autoMergeDuplicate(idA: string, idB: string) {
        const data = this.AllHermidata || await getAllHermidata();
        const objA = data[idA];
        const objB = data[idB];
    
        if (!objA || !objB) {
            console.warn(`Skipping missing objects:`, idA, idB);
            return;
        }
    
        // Compare chapter.latest as "progress"
        const latestA = objA.chapter?.latest ?? 0;
        const latestB = objB.chapter?.latest ?? 0;
    
        // Pick which one is "newer"
        let newer = objA;
        let older = objB;
        if (latestB > latestA) [newer, older] = [objB, objA];
    
        const newerHashType = HermidataMigration.detectHashType(newer);
        const olderHashType = HermidataMigration.detectHashType(older);
        debugLog(`Auto-merging "${older.title}" → "${newer.title}" ( newer hash: ${newerHashType}, older hash: ${olderHashType} )`);
        // check if Hash is the old way
        // Use your existing mergeTwoHermidata logic
        const merged: Hermidata | Error = await HermidataMigration.mergeTwoHermidata(newer, older,
            olderHashType === 'old' ? 'OLD' : 'DEFAULT',
            newerHashType === 'old' ? 'OLD' : 'DEFAULT'
        );
    
        // Save and remove the old entry key
        if (!(merged instanceof Error)) {
            await moveHermidata(older.id, merged.id, merged);
            debugLog(`Merged "${older.title}" into "${newer.title}"`);
        } else {
            logConsoleError(`Merge failed for:`, older.title, newer.title);
        }
    }

    public static async findPotentialSameHermidata(title: string, allHermidata: { [key: string]: Hermidata }, threshold: number): Promise<PotentialSameHermidata> {
        const data = allHermidata;
        const entries = Object.entries(data);
        const HermidataFound = [];

        for (let i = 0; i < entries.length; i++) {
            const [keyA, valA] = entries[i];
            // Skip if same source and title already identical
            if (valA.title === title) continue;

            const score = CalcDiff(valA.title, title);
            if (score >= threshold) {
                HermidataFound.push({
                    key: keyA,
                    titleFound: valA.title,
                    titleGiven: title,
                    score
                });
            }
        }
        if (HermidataFound.length > 1) {
            console.warn(`Found ${HermidataFound.length} potential Hermidata for title "${title}":`);
            debugTable(
                HermidataFound.map(d => ({
                    TitleA: d.titleFound,
                    TitleB: d.titleGiven,
                    Score: d.score.toFixed(2),
                }))
            );
            return {
                result: null,
                found: true,
                amountFound: HermidataFound.length
            }
        }
        if (HermidataFound.length === 0) {
            return {
                result: null,
                found: false,
                amountFound: 0
            }
        }
        return {
            result: HermidataFound[0],
            found: true,
            amountFound: HermidataFound.length
        }
    }
    
    
    /**
     * Manual Entry to manually merge duplicates
     * Select 2 ID's which the user wants to merge
     * @param {String} id1 
     * @param {String} id2 
     */
    public async SelectDuplicatesToMerge(id1: string, id2: string) {
        const data = this.AllHermidata || await getAllHermidata();
        const obj1 = data[id1];
        const obj2 = data[id2];
        await HermidataMigration.migrationSteps(obj1, obj2);
    }
    /**
     * Manual Entry to compare two entries and get a similarity score
     * compare the similarity between both inputs
     * @param {String} id1 
     * @param {String} id2 
     * @returns {Premise<DuplicationResult[]>} - the similarity score and details of both entries
     */
    public async findDuplicateScore(id1: string, id2: string): Promise<DuplicationResult[]> {
        const data = this.AllHermidata || await getAllHermidata();
        const score = CalcDiff(data[id1].title, data[id2].title);
        let output = []
        output.push({
            key_A: id1,
            key_B: id2,
            title_A: data[id1].title,
            title_B: data[id2].title,
            source_A: data[id1].source,
            source_B: data[id2].source,
            novelType_A: data[id1].novelType,
            novelType_B: data[id2].novelType,
            RssA: data[id1]?.rss || null,
            RssB: data[id2]?.rss || null,
            score: score
        })
        return output;
    }

    private async detectOldHashEntries() {
        const all = this.AllHermidata || await getAllHermidata();
        const results = [];

        for (const [key, obj] of Object.entries(all)) {
            const oldHash = HermidataMigration.getOldIDType(obj);
            const newHash = generateHermidataHash(obj.title, obj.novelType);

            if (obj.id === oldHash && oldHash !== newHash) {
                results.push({
                    key,
                    title: obj.title,
                    type: obj.novelType,
                    source: obj.source,
                    oldHash,
                    newHash
                });
            }
        }

        debugTable(results);
        debugLog(`Found ${results.length} entries using the old hash method.`);
        return results;
    }

    private async migrateOldHashes() {
        const oldEntries = await this.detectOldHashEntries();
        if (!oldEntries.length) {
            debugLog("No old-hash entries found.");
            return;
        }

        const all = this.AllHermidata || await getAllHermidata();

        for (const entry of oldEntries) {
            const older = all[entry.oldHash];
            const newer = { ...older, id: entry.newHash };
            try {
                await HermidataMigration.mergeTwoHermidata(newer, older, 'YES');
            } catch (err) {
                logConsoleError(`Migration failed for ${entry.title}:`, err);
            }
        }

        debugLog(`Finished migrating ${oldEntries.length} entries to new hash.`);
    }
    /**
     * Entry to migrate duplicates by user selection
     * Migrates old hash entries and checks for duplicates
     * @returns 
     */
    public async migrateAndCheckDuplicates(): Promise<DuplicationResult[]> {
        await this.migrateOldHashes();
        const duplicates = await this.findPotentialDuplicates(0.9);

        if (duplicates.length === 0) {
            debugLog("No duplicates found after migration.");
        } else {
            console.warn(`Found ${duplicates.length} potential duplicates.`);
            debugTable(duplicates.map(d => ({
                TitleA: d.title_A,
                TitleB: d.title_B,
                Score: d.score.toFixed(2)
            })));
        }

        return duplicates;
    }


    private static async migrationSteps(
        obj1: Hermidata,
        obj2: Hermidata,
        confirmMigration: (newer: HermidataModel, older: HermidataModel) => Promise<boolean> = confirmMigrationPrompt
    ) {
        // Pick by date or lastUpdated
        const date1 = new Date(obj1.meta.updated || 0);
        const date2 = new Date(obj2.meta.updated || 0);

        let newer = new HermidataModel(obj1);
        let older = new HermidataModel(obj2);

        if (date1 < date2) {
            newer = new HermidataModel(obj2);
            older = new HermidataModel(obj1);
        }

        // Confirm with clear indication which is which
        const confirmMerge = await confirmMigration(newer, older);

        if (confirmMerge) {
            const migrated = await this.mergeTwoHermidata(newer, older);
            return migrated; // Stop after successful merge
        } else {
            // Confirm with clear indication which is which
            let New_older = newer;
            let New_newer = older
            const confirm_NewMerge = await confirmMigration(New_newer, New_older);

            if (confirm_NewMerge) {
                const migrated = await this.mergeTwoHermidata(New_newer, New_older);
                return migrated; // Stop after successful merge
            } else {
                return newer;
            }   
        }
    }
    public async tryToFindByOtherMeans(possibleObj: Hermidata[], HermidataV3: Hermidata) {
        // Try to find by URL domain or substring
        const urlDomain = HermidataV3.chapter.bookmarks[HermidataV3.chapter.bookmarkInUse].url ? new URL(HermidataV3.chapter.bookmarks[HermidataV3.chapter.bookmarkInUse].url).hostname.replace(/^www\./, '') : "";
        const byUrl = Object.values(possibleObj).find(item => {
            try {
                const storedDomain = new URL(item.chapter.bookmarks[item.chapter.bookmarkInUse].url || "").hostname.replace(/^www\./, '');
                return storedDomain === urlDomain;
            } catch { return false; }
        });
        if (byUrl) return byUrl;

        // Try to find same title + newest date
        const sameTitleMatches = Object.values(possibleObj).filter(item => {
            return TrimTitle.trimTitle(item.title, item.chapter.bookmarks[item.chapter.bookmarkInUse].url).title.toLowerCase() === TrimTitle.trimTitle(HermidataV3.title, HermidataV3.chapter.bookmarks[HermidataV3.chapter.bookmarkInUse].url).title.toLowerCase();
        });
        if (sameTitleMatches.length) {
            sameTitleMatches.sort((a, b) => new Date(b.meta.updated || 0).getTime() - new Date(a.meta.updated || 0).getTime());
            return sameTitleMatches[0];
        }
        // Prefer the same type if exists
        const typeKey = generateHermidataHash(HermidataV3.title, HermidataV3.novelType);
        if (possibleObj.some(item => item.id === typeKey)) return possibleObj.some(item => item.id === typeKey);

        // Fallback: old V1 hash (title only)
        const fallbackKey = generateHermidataHash(HermidataV3.title, HermidataV3.novelType, HermidataV3.chapter.bookmarks[HermidataV3.chapter.bookmarkInUse].url);
        const fallbackObj = await getHermidataViaKey(fallbackKey);
        if (fallbackObj) return fallbackObj;

        // Nothing found
        return '';
    }




    public static async mergeTwoHermidata(newer: Hermidata, older: Hermidata, OLD_KEY = 'DEFAULT', NEW_KEY = 'DEFAULT'): Promise<Hermidata | Error> {
        // step 1. new key
        // re-make keys
        const [ newTitle, newType ] = [newer.title, newer.novelType]
        const [ oldTitle, oldType ] = [older.title, older.novelType]
        const newKey = NEW_KEY == 'DEFAULT' ? generateHermidataHash(newTitle, newType) : this.getOldIDType(newer);
        const oldKey = OLD_KEY == 'DEFAULT' ? generateHermidataHash(oldTitle, oldType) : this.getOldIDType(older);
        // check keys validity
        if ( newKey !== newer.id || oldKey !== older.id) return new Error("Invalid keys, aborting.");
        // step 2. start with shell
        const mergeAltTitles = (mainTitle: string, ...altLists: string[][]) => {
            return [
                mainTitle,
                ...Array.from(new Set( 
                    altLists.flat().filter(t => TrimTitle.trimTitle(t, '').title && TrimTitle.trimTitle(t, '').title !== TrimTitle.trimTitle(mainTitle, '').title) ) )
            ];
        }
        const base = await makeHermidata(newTitle, newer.chapter.bookmarks[newer.chapter.bookmarkInUse].url || older.chapter.bookmarks[older.chapter.bookmarkInUse].url, newType);
        const merged: Hermidata = {
            ...base,
            id: newKey,
            title: newTitle || oldTitle,
            novelType: newType || oldType,
            source: newer.source || older.source,
            chapter: {
                bookmarks: {
                    ...older.chapter?.bookmarks,
                    ...newer.chapter?.bookmarks
                },
                latest: newer.chapter?.latest ?? older.chapter?.latest ?? null,
                lastChecked: newer.chapter?.lastChecked || older.chapter?.lastChecked || new Date().toISOString(),
                revisitingCount: newer.chapter?.revisitingCount || older.chapter?.revisitingCount || 0,
                bookmarkInUse: newer.chapter?.bookmarkInUse || older.chapter?.bookmarkInUse || this.NEW_simpleHash('Primary'),
                releaseSchedule: newer.chapter?.releaseSchedule || older.chapter?.releaseSchedule

            },
            rss: this.mergeRssFeeds(newer.rss, older.rss),
            import: newer.import || older.import || null,
            meta: {
                tags: Array.from(
                    new Set([
                        ...(older.meta?.tags || []),
                        ...(newer.meta?.tags || [])
                    ])
                ),
                notes: newer.meta?.notes || older.meta?.notes || "",
                altSources: mergeAltTitles(
                    newer.source || older.source,
                    older.meta?.altSources || [],
                    newer.meta?.altSources || [],
                    [newer.source, older.source]
                ),
                altTitles: mergeAltTitles(
                    newTitle,
                    older.meta?.altTitles || [],
                    newer.meta?.altTitles || [],
                    [newer.title, older.title]
                ),
                added: older.meta?.added || base.meta.added,
                updated: new Date().toISOString(),
                originalRelease: older.meta?.originalRelease || newer.meta?.originalRelease || null,
                novelStatus: newer.meta?.novelStatus || older.meta?.novelStatus,

                contentRating: newer.meta.contentRating ?? older.meta.contentRating,
                contentWarnings: newer.meta.contentWarnings ?? older.meta.contentWarnings,
                starRating: newer.meta.starRating ?? older.meta.starRating,
                image: newer.meta.image ?? older.meta.image,
                readingQueue: newer.meta.readingQueue ?? older.meta.readingQueue,
                relations: mergeRelations(newer.meta.relations, older.meta.relations, [newer.id, older.id]),
            }
        }
        // step 3. save & remove key ( awaited, so a save right after the merge finds the merged item )
        await moveHermidata(oldKey, newKey, merged);

        return merged;
    
    }
    private static newer(a: string, b: string): string {
        return new Date(a).getTime() >= new Date(b).getTime() ? a : b;
    }
    private static unionDedupe(a: string[], b: string[]): string[] {
        return Array.from(new Set([...a, ...b]));
    }
    private static mergeRssFeeds(...feedLists: Feed[][]): Feed[] {
        const merged = new Map<string, Feed>();
        for (const feed of feedLists.flat()) {
            if (!merged.has(feed.url)) merged.set(feed.url, feed);
        }
        return Array.from(merged.values());
    }
    private static recomputeHermidataId(record: Hermidata): string {
        return generateHermidataHash(record.title, record.novelType, record?.chapter?.bookmarks?.[record.chapter?.bookmarkInUse]?.url);
    }

    private static resolveBookmarkInUse( keep: Hermidata, discard: Hermidata, mergedBookmarks: Record<string, Bookmark> ): string {
        const keepInUse = keep.chapter.bookmarks[keep.chapter.bookmarkInUse];

        if (keepInUse) {
            const key = generateBookmarkId(keepInUse.label);
            if (mergedBookmarks[key]) return key;
        }

        const discardInUse = discard.chapter.bookmarks[discard.chapter.bookmarkInUse];
        
        if (discardInUse) {
            const key = generateBookmarkId(discardInUse.label);
            if (mergedBookmarks[key]) return key;
        }

        return Object.keys(mergedBookmarks)[0] ?? "";
    }

    public static mergeHermidata(keep: Hermidata, discard: Hermidata): { merged: Hermidata; conflicts: ScalarConflict[]; autoResolved: string[]; } {
        const conflicts: ScalarConflict[] = [];
        const autoResolved: string[] = [];
        
        const flagOrSkip = (path: string, a: unknown, b: unknown) => {
            if (a === b) return a;
            if (a === "" || a == null) { autoResolved.push(path); return b; }
            if (b === "" || b == null) { autoResolved.push(path); return a; }
            conflicts.push({ field: path, path, valueA: a, valueB: b });
            return a; // placeholder until user resolves it
        };
        
        const bookmarks = BookmarkMerge.merge(keep.chapter.bookmarks, discard.chapter.bookmarks);
        autoResolved.push("chapter.bookmarks");
        
        const merged: Hermidata = {
            version: keep.version ?? discard.version ?? 11,
            id: keep.id,
            title: flagOrSkip("title", keep.title, discard.title) as string,
            novelType: flagOrSkip("novelType", keep.novelType, discard.novelType) as AnyNovelType,
            source: flagOrSkip("source", keep.source, discard.source) as string,
            chapter: {
                latest: Math.max(keep.chapter.latest, discard.chapter.latest),
                lastChecked: this.newer(keep.chapter.lastChecked, discard.chapter.lastChecked),
                bookmarks,
                revisitingCount: keep.chapter.revisitingCount + discard.chapter.revisitingCount,
                bookmarkInUse: this.resolveBookmarkInUse(keep, discard, bookmarks),
                releaseSchedule: keep.chapter.releaseSchedule ?? discard.chapter.releaseSchedule
            },
            rss: this.mergeRssFeeds(keep.rss, discard.rss),
            import: keep.import ?? discard.import,
            titleTrimming: keep.titleTrimming ?? discard.titleTrimming,
            meta: {
                tags: this.unionDedupe(keep.meta.tags, discard.meta.tags),
                notes: flagOrSkip("meta.notes", keep.meta.notes, discard.meta.notes) as string,
                added: keep.meta.added < discard.meta.added ? keep.meta.added : discard.meta.added, // earliest
                updated: this.newer(keep.meta.updated, discard.meta.updated),
                altSources: this.unionDedupe(keep.meta.altSources, discard.meta.altSources),
                altTitles: this.unionDedupe(keep.meta.altTitles, discard.meta.altTitles),
                originalRelease: keep.meta.originalRelease ?? discard.meta.originalRelease,
                novelStatus: flagOrSkip("meta.novelStatus", keep.meta.novelStatus, discard.meta.novelStatus) as AnyNovelStatus,

                contentRating: keep.meta.contentRating ?? discard.meta.contentRating,
                contentWarnings: this.unionDedupe(keep.meta.contentWarnings,discard.meta.contentWarnings) as ContentWarning[],
                starRating: keep.meta.starRating ?? discard.meta.starRating,
                image: keep.meta.image ?? discard.meta.image,
                readingQueue: keep.meta.readingQueue ?? discard.meta.readingQueue,
                relations: mergeRelations(keep.meta.relations, discard.meta.relations, [keep.id, discard.id]),
                // optional fields
                author: keep.meta.author ?? discard.meta.author ?? undefined,
                language: keep.meta.language ?? discard.meta.language ?? undefined,
                translator: keep.meta.translator ?? discard.meta.translator ?? undefined,

            },
        };
        
        autoResolved.push(
            "meta.tags", "meta.altSources", "meta.altTitles",
            "chapter.latest", "chapter.lastChecked", "meta.updated", "meta.added"
        );
        if (getRelatedWorks(keep.meta.relations).length || getRelatedWorks(discard.meta.relations).length) autoResolved.push("meta.relations");
        
        return { merged, conflicts, autoResolved };
    }
    private static applyConflictResolution(merged: Hermidata, path: string, value: unknown): void {
        // Only the fields that can ever end up in `conflicts` need a setter here —
        // this list should stay in sync with the flagOrSkip(...) calls in mergeHermidata().
        const CONFLICT_FIELD_SETTERS: Record<string, (target: Hermidata, value: unknown) => void> = {
        title: (target, value) => { target.title = value as string; },
        novelType: (target, value) => { target.novelType = value as AnyNovelType; },
        source: (target, value) => { target.source = value as string; },
        "meta.notes": (target, value) => { target.meta.notes = value as string; },
        "meta.novelStatus": (target, value) => { target.meta.novelStatus = value as AnyNovelStatus; },
        };
        const setter = CONFLICT_FIELD_SETTERS[path];
        if (!setter) throw new Error(`No setter registered for conflict field "${path}"`);
        setter(merged, value);
    }

    /**
     * The Library's merge. It writes through the background like every other page write: a Library page in a Firefox
     * container has its own IndexedDB, so a write from the page itself would leave both entries in the library.
     */
    public static async mergeTwoHermidataWithConfiguration(recordToKeep: Hermidata, recordToRemove: Hermidata, config: HermidataMigrationConfiguration): Promise<{
        merged: boolean;
        removedIds: string[];
        addedId: string | null;
    }> {
        const removedIds: string[] = [];
        try {
            if (config.keepId !== recordToKeep.id || config.removeId !== recordToRemove.id) {
                throw new Error("Configuration does not match the provided records");
            }
        
            const { merged, conflicts } = this.mergeHermidata(recordToKeep, recordToRemove);
        
            for (const conflict of conflicts) {
                const chosen = config.resolutions[conflict.path];
                if (!chosen) throw new Error(`Missing resolution for field "${conflict.path}"`);
                const value = chosen === "A" ? conflict.valueA : conflict.valueB;
                this.applyConflictResolution(merged, conflict.path, value);

            }

            merged.id = this.recomputeHermidataId(merged);
            const db = new dbAccess();
            
            if (merged.id !== recordToKeep.id) {
                // identity shifted — neither original key is valid for the merged record, unless it came out as the id of one of them
                removedIds.push(...[recordToKeep.id, recordToRemove.id].filter(id => id !== merged.id));
                await db.moveHermidata(recordToRemove.id, merged.id, merged);
                await db.moveHermidata(recordToKeep.id, merged.id, merged); // the kept record moves too, so its links, image and open pages follow it
            } else {
                await db.moveHermidata(recordToRemove.id, merged.id, merged);
                removedIds.push(recordToRemove.id);
            }

            return { merged: true, removedIds: removedIds, addedId: merged.id };
        } catch (err) {
            logConsoleError("Failed to merge Hermidata:", err);
            return { merged: false, removedIds: [], addedId: null };
        }
    }

    public static async mergeTwoHermidataWithConfirmation(newer: Hermidata, older: Hermidata): Promise<boolean> {
        const msg = `
            Are you sure you want to merge "${older.title}" with "${newer.title}".

            here is the new one: ${JSON.stringify(newer, null, 4)}
            here is the old one: ${JSON.stringify(older, null, 4)}
        `;
        const confirmed = await customConfirm(msg, { accept: "Merge", reject: "Cancel"});
        if (!confirmed) return false;
        const merged = await this.mergeTwoHermidata(newer, older);
        if (!merged) return false;
        debugLog(`Merged "${older.title}" with "${newer.title}"`);
        return true;
    }

    public static detectHashType(obj: Hermidata) {
        if (!obj?.title || !obj?.novelType || !obj?.id) return "unknown";

        const normalizedTitle = TrimTitle.trimTitle(obj.title, obj.chapter.bookmarks[obj.chapter.bookmarkInUse].url).title.toLowerCase();

        if (obj.id === this.OLD_simpleHash(`${obj.novelType}:${normalizedTitle}`)) return "old";
        if (obj.id === this.NEW_simpleHash(`${obj.novelType}:${normalizedTitle}`)) return "new";
        return "unknown";
    }

    private static OLD_simpleHash(str: string) {
        let hash = 0, i, chr;
        if (str.length === 0) return hash.toString();
        for (i = 0; i < str.length; i++) {
            chr = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + chr;
            hash |= 0;
        }
        return hash.toString();
    }
    private static NEW_simpleHash(str: string) {
        let hash = 0, chr;
        for (let i = 0; i < str.length; i++) {
            chr = str.codePointAt(i)!;
            hash = ((hash << 5) - hash) + chr;
            hash = Math.trunc(hash);
        }
        return hash.toString();
    }

    /**
     * Feeds V2, once per device. Every read and write is awaited and a failed one rejects, so the done flag is only
     * set once everything is stored, and a start that failed tries again. Feeds with data that cannot be migrated are
     * handled one by one ( see migrateRawFeeds and migrateFeeds ) instead of stopping the whole migration.
     */
    public static async migrateFeedsToLatest(): Promise<void> {
        const db = await getDb();
        const alreadyMigrated = await db.get('settings', FEEDS_V2_FLAG);
        if (alreadyMigrated) return;

        // reads that reject: a library that failed to load would look like one without feeds, and every raw feed would go
        const [ feeds, hermidata ] = await Promise.all([
            readAllRawFeeds(),
            readAllHermidata().then(all => getAllHermidataWithRss(all)),
        ]);
        await this.migrateRawFeeds(feeds, hermidata);
        await this.migrateFeeds(hermidata);

        await db.put('settings', true as unknown as Settings, FEEDS_V2_FLAG);
    }
    /**
     * Raw feeds are the fetched-feed cache: one whose site no entry with a feed is on is removed, and so is a V1 one
     * without items ( the next feed check fetches it again ). One whose url cannot be read is left as it is.
     */
    private static async migrateRawFeeds(feeds: Record<string, RawFeed>, hermidata: Record<string, Hermidata>): Promise<void> {
        const removingFeedsIds: string[] = []; // to be removed RawFeeds
        const savingFeeds: RawFeed[] = []; // to be saved RawFeeds

        const hermidataDomains = new Set(Object.values(hermidata).flatMap(h => {
            const domain = this.domainOf(h.chapter.bookmarks[h.chapter.bookmarkInUse]?.url);
            return domain ? [domain] : [];
        }));

        for (const [key, feed] of Object.entries(feeds)) {
            const feedDomain = this.domainOf(feed.url);
            if (feedDomain !== null && !hermidataDomains.has(feedDomain)) {
                removingFeedsIds.push(key);
                continue;
            }
            if (this.isRawFeedV2(feed)) continue; // already latest

            const migrated = this.migrateRawFeedV1ToV2(feed);
            if (migrated) savingFeeds.push(migrated);
            else removingFeedsIds.push(key);
        }

        if (savingFeeds.length) await setAllRawFeeds(savingFeeds);
        if (removingFeedsIds.length) await removeRawFeeds(removingFeedsIds);
    }

    /** The feeds linked on entries are the user's own: one that cannot be migrated is kept as it is, never dropped. */
    private static async migrateFeeds(hermidatas: Record<string, Hermidata>): Promise<void> {
        const changed: Hermidata[] = [];
        for (const hermidata of Object.values(hermidatas)) {
            const rss = hermidata.rss.map(feed => this.isFeedV2(feed) ? feed : this.migrateFeedV1ToV2(feed) ?? feed);
            if (rss.some((feed, i) => feed !== hermidata.rss[i])) changed.push({ ...hermidata, rss });
        }

        if (changed.length) await setAllHermidata(changed);
    }

    /** The host of a url without `www.`, or null when it is not a url. */
    private static domainOf(url: string | undefined): string | null {
        if (!url) return null;
        try {
            return new URL(url).hostname.replace(/^www\./, '');
        } catch {
            return null;
        }
    }

    private static isFeedV2(feed: Feed | FeedV1): feed is Feed {
        return ('id' in feed);
    }
    /** null when the feed has no latest item to build the V2 one from */
    private static migrateFeedV1ToV2(feed: FeedV1): Feed | null {
        if (!feed.latestItem) {
            logConsoleError(`[Migration] feed ${feed.url} has no latest item, kept as it is`);
            return null;
        }
        const newFeedItem = this.migrateFeedItemV1ToV2(feed.latestItem);
        const migratedFeed: Feed = {
            url: feed.url,
            latestItem: newFeedItem,
            image: feed.image ?? null,
            title: feed.title,
            domain: feed.domain,
            lastFetched: feed.lastFetched,
            lastBuildDate: feed.lastBuildDate ?? null,
            id: generateRawFeedId(newFeedItem.title, feed.url)
        }
        return migratedFeed;
    }

    /** null when the feed has no items to take the latest one from */
    private static migrateRawFeedV1ToV2(feed: RawFeedV1): RawFeed | null {
        const latest = feed.items?.[0];
        if (!latest) return null;
        const newFeedItem = this.migrateFeedItemV1ToV2(latest);
        const migratedFeed: RawFeed = {
            url: feed.url,
            latestItem: newFeedItem,
            image: feed.image ?? null,
            title: feed.title,
            domain: feed.domain,
            lastFetched: feed.lastFetched,
            lastBuildDate: feed.lastBuildDate ?? null,
            lastToken: feed.lastToken ?? null,
            id: generateRawFeedId(newFeedItem.title, feed.url)
        }
        return migratedFeed;
    }

    private static migrateFeedItemV1ToV2(item: FeedItemV1): FeedItem {
        const trimmedTitle = TrimTitle.trimTitle(item.title, item.link).title;
        return {
            title: trimmedTitle,
            rawTitle: item.title,
            link: item.link,
            chapter: getChapterFromTitle(item.title, item.link),
            pubDate: item.pubDate,
            guid: item.guid ?? null,
            id: generateRawFeedId(trimmedTitle, item.link),
        };
    }

    private static isRawFeedV2(feed: RawFeed | RawFeedV1): feed is RawFeed {
        const hasLatestItem = "latestItem" in feed;
        return hasLatestItem;
    }


    private static getOldIDType(Obj: Hermidata) {
        return this.OLD_simpleHash(`${Obj.novelType}:${TrimTitle.trimTitle(Obj.title, Obj.chapter.bookmarks[Obj.chapter.bookmarkInUse].url).title.toLowerCase()}`);
    }
    /** - force a array of strings or a string to be an array */
    private static setTagsFromStringToList(list: string[]): string[];
    private static setTagsFromStringToList(str: string): string[];
    private static setTagsFromStringToList(input: string | string[]): string[] {
        const list = typeof input === 'string' ? input.split(',') : input;
        const trim = list.map(t => t.trim())
        // remove duplicates
        return Array.from(new Set(trim));
        
    }
    /** force a list of strings to be a list of numbers */
    private static setNumbersFromStringToList(combination: (string | number)[]): number[];
    private static setNumbersFromStringToList(list: string[]): number[];
    private static setNumbersFromStringToList(list: number[]): number[];
    private static setNumbersFromStringToList(input: string[] | number[] | (number | string)[]): number[] {
        const list = input.map(t => Number(t));
        // remove duplicates
        return Array.from(new Set(list));
    }
    public static readonly MIGRATIONS: Record<number, Migration> = {
        1: (data) => this.migrateHermidataV1ToV2(data),
        2: (data) => this.migrateHermidataV2ToV3(data),
        3: (data) => this.migrateHermidataV3OrV4ToV5(data),
        4: (data) => this.migrateHermidataV3OrV4ToV5(data),
        5: (data) => this.migrateHermidataV5ToV6(data),
        6: (data) => this.migrateHermidataV6ToV7(data),
        7: (data) => this.migrateHermidataV7ToV8(data),
        8: (data) => this.migrateHermidataV8ToV9(data),
        9: (data) => this.migrateHermidataV9ToV10(data),
        10: (data) => this.migrateHermidataV10ToV11(data),
        11: (data) => this.migrateHermidataV11ToV12(data),
        12: (data) => this.migrateHermidataV12ToV13(data),
    };
    public static migrateAllHermidataToLatest(older: AnyHermidataVersion): migrationReturn {
        
        let current: any = older;
        let version = this.detectLegacyVersion(current);

        while (this.MIGRATIONS[version]) {
            current = this.MIGRATIONS[version](current);
            version = current.version ?? version + 1;
        }

        if (current.version !== HERMIDATA_VERSION) {
            console.warn('[Migration] Failed to reach latest version:', current);
            return { result: current, isMigratedSuccessfully: false };
        }

        return { result: current, isMigratedSuccessfully: true };
    }
    private static isHermidataV11OrMore(older: AnyHermidataVersion): older is Hermidata {
        const hasVersion = "version" in older;
        return hasVersion;
    }
    private static detectLegacyVersion(older: AnyHermidataVersion): number {
        if (this.isHermidataV11OrMore(older)) return older.version;
        else if (isHermidataV10(older)) return 10;
        else if (isHermidataV9(older)) return 9;
        else if (isHermidataV8(older)) return 8;
        else if (isHermidataV7(older)) return 7;
        else if (isHermidataV6(older)) return 6;
        else if (isHermidataV5(older)) return 5;
        else if (isHermidataV4(older)) return 4;
        else if (isHermidataV3(older)) return 3;
        else if (isHermidataV2(older)) return 2;
        else if (isHermidataV1(older)) return 1;
        else return 0;
    }
    private static migrateHermidataV1ToV2(older: HermidataV1): HermidataV2 {
        return {
            Hash: generateHermidataHash(older.Title, older.Type, older.Url),
            Title: older.Title,
            Type: older.Type,
            Url: older.Url,
            Status: older.Status,
            Tag: older.Tag ?? '',
            Notes: older.Notes ?? "",
            Chapter: older.Chapter,
            Date: older.Date ?? new Date().toISOString(),
            GoogleSheetURL: older.GoogleSheetURL ?? '',
            Past: older.Past ?? {},
            Page_Title: older.Title ?? '',
        }
    }

    private static migrateHermidataV2ToV3(older: HermidataV2): HermidataV3 {
        const possibleSource = new RegExp(/:\/\/(?:www\.)?([^./]+)/i).exec(older.Url)
        const source = possibleSource ? possibleSource[1] : 'DummySite';
        return {
            id: generateHermidataHash(older.Title, older.Type, older.Url),
            title: older.Title,
            type: older.Type,
            url: older.Url,
            source,
            status: older.Status,
            rss: null,
            import: null,
            chapter: {
                current: older?.Chapter ?? 0,
                history: this.setNumbersFromStringToList([older.Chapter]) ?? [],
                latest: null,
                lastChecked: older.Date ?? new Date().toISOString()
            },
            meta: {
                tags: older.Tag ?? '',
                notes: older.Notes ?? "",
                altTitles: [older.Title],
                added: older.Date ?? new Date().toISOString(),
                updated: older.Date ?? new Date().toISOString()
            }
        }
    }

    private static migrateHermidataV3OrV4ToV5(older: HermidataV3 | HermidataV4): HermidataV5 {
        return {
            id: generateHermidataHash(older.title, older.type, older.url),
            title: older.title,
            type: older.type,
            url: older.url,
            source: older.source,
            status: older.status,
            rss: older.rss,
            import: older.import,
            chapter: {
                current: Number(older?.chapter?.current) ?? 0,
                history: this.setNumbersFromStringToList(older.chapter?.history) ?? [],
                latest: Number(older.chapter?.latest) ?? 0,
                lastChecked: older.chapter?.lastChecked ?? new Date().toISOString()
            },
            meta: {
                tags: this.setTagsFromStringToList(older.meta?.tags) ?? [],
                notes: older.meta?.notes ?? "",
                altTitles: older.meta?.altTitles ?? [older.title],
                added: older.meta?.added ?? new Date().toISOString(),
                updated: older.meta?.updated ?? new Date().toISOString(),
                originalRelease: null,
                novelStatus: 'Ongoing'
            }
        }
    }
    /**
     * @summary
     * upgrade Hermidata V5 to V6
     */
    private static migrateHermidataV5ToV6(data: HermidataV5): HermidataV6 {
        const defaultBookmarkLabel = 'Primary';
        const bookmark: BookmarkV1 = {
            id: generateBookmarkId(defaultBookmarkLabel),
            current: Number(data?.chapter?.current) ?? 0,
            history: this.setNumbersFromStringToList(data.chapter.history) ?? [],
            label: defaultBookmarkLabel,
            color: 'blue',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            note: data.meta?.notes ?? "",
            isPrimary: true
        }
        return {
            id: data.id,
            status: data.status,
            title: data.title,
            type: data.type,
            url: data.url,
            source: data.source,
            rss: data.rss ?? null,
            import: data.import ?? null,
            chapter: {
                bookmarks: {
                    [bookmark.id]: bookmark
                },
                revisitingCount: 0,
                latest: Number(data.chapter?.latest) ?? 0,
                lastChecked: data.chapter?.lastChecked ?? new Date().toISOString()
            },
            meta: {
                tags: this.setTagsFromStringToList(data.meta?.tags) ?? [],
                notes: data.meta?.notes ?? "",
                altTitles:  data.meta?.altTitles ?? [data.title],
                altSources: [data.source],
                added: data.meta?.added ?? new Date().toISOString(),
                updated: data.meta?.updated ?? new Date().toISOString(),
                originalRelease: data.meta?.originalRelease ?? null,
                novelStatus: data.meta?.novelStatus ?? 'Ongoing',
                bookmarkInUse: bookmark.id
            }
        }
    }
    private static migrateHermidataV6ToV7(data: HermidataV6): HermidataV7 {
        const allBookmarks: Record<string, BookmarkV1> = {};
        for (const [id, bookmark] of Object.entries(data.chapter.bookmarks)) {
            allBookmarks[id] = bookmark;
        }
        return {
            id: data.id,
            status: data.status,
            title: data.title,
            type: data.type,
            url: data.url,
            source: data.source,
            rss: data.rss ?? null,
            import: data.import ?? null,
            chapter: {
                bookmarks: allBookmarks,
                revisitingCount: Number(data.chapter?.revisitingCount) ?? 0,
                latest: Number(data.chapter?.latest) ?? 0,
                lastChecked: data.chapter?.lastChecked ?? new Date().toISOString(),
                bookmarkInUse: data.meta?.bookmarkInUse
            },
            meta: {
                tags: this.setTagsFromStringToList(data.meta?.tags) ?? [],
                notes: data.meta?.notes ?? "",
                altTitles:  data.meta?.altTitles ?? [data.title],
                altSources: data.meta?.altSources ?? [data.source],
                added: data.meta?.added ?? new Date().toISOString(),
                updated: data.meta?.updated ?? new Date().toISOString(),
                originalRelease: data.meta?.originalRelease ?? null,
                novelStatus: data.meta?.novelStatus ?? 'Ongoing'
            }
        }
    }
    private static migrateHermidataV7ToV8(data: HermidataV7): HermidataV8 {
        const allBookmarks: Record<string, BookmarkV2> = {};
        for (const [id, bookmark] of Object.entries(data.chapter.bookmarks)) {
            allBookmarks[id] = {
                id: bookmark.id,
                current: Number(bookmark.current),
                history: this.setNumbersFromStringToList(bookmark.history),
                label: bookmark.label,
                color: bookmark.color,
                createdAt: bookmark.createdAt,
                updatedAt: bookmark.updatedAt,
                note: bookmark.note,
                isPrimary: bookmark.isPrimary,
                readStatus: data.status
            }
        }
        return {
            id: data.id,
            title: data.title,
            novelType: data.type,
            url: data.url,
            source: data.source,
            rss: data.rss ?? null,
            import: data.import ?? null,
            chapter: {
                bookmarks: allBookmarks,
                revisitingCount: Number(data.chapter?.revisitingCount) ?? 0,
                latest: Number(data.chapter?.latest) ?? 0,
                lastChecked: data.chapter?.lastChecked ?? new Date().toISOString(),
                bookmarkInUse: data.chapter?.bookmarkInUse
            },
            meta: {
                tags: this.setTagsFromStringToList(data.meta?.tags) ?? [],
                notes: data.meta?.notes ?? "",
                altTitles:  data.meta?.altTitles ?? [data.title],
                altSources: data.meta?.altSources ?? [data.source],
                added: data.meta?.added ?? new Date().toISOString(),
                updated: data.meta?.updated ?? new Date().toISOString(),
                originalRelease: data.meta?.originalRelease ?? null,
                novelStatus: data.meta?.novelStatus ?? 'Ongoing'
            }
        }
    }
    private static migrateHermidataV8ToV9(data: HermidataV8): HermidataV9 {
        const newBookmarks: Record<string, BookmarkV3> = {};

        for (const [id, bookmark] of Object.entries(data.chapter.bookmarks)) {
            newBookmarks[id] = {
                id: bookmark.id,
                current: Number(bookmark.current),
                history: this.setNumbersFromStringToList(bookmark.history),
                label: bookmark.label,
                color: bookmark.color,
                createdAt: bookmark.createdAt,
                updatedAt: bookmark.updatedAt,
                note: bookmark.note,
                isPrimary: bookmark.isPrimary,
                readStatus: bookmark.readStatus,
                scrollPosition: 0
            }
        }

        //const hermidata
        return {
            ...data,
            chapter: {
                ...data.chapter,
                bookmarks: newBookmarks
            }
        };
    }
    private static migrateHermidataV9ToV10(data: HermidataV9): HermidataV10 {
        const newBookmarks: Record<string, BookmarkV4> = {};

        for (const [id, bookmark] of Object.entries(data.chapter.bookmarks)) {
            newBookmarks[id] = {
                id: bookmark.id,
                current: Number(bookmark.current),
                history: this.setNumbersFromStringToList(bookmark.history),
                label: bookmark.label,
                color: bookmark.color,
                createdAt: new Date(normalizeDateToIso(bookmark.createdAt)).toISOString(),
                updatedAt: new Date(normalizeDateToIso(bookmark.updatedAt)).toISOString(),
                note: bookmark.note,
                isPrimary: bookmark.isPrimary,
                readStatus: bookmark.readStatus,
                scrollPosition: bookmark.scrollPosition ?? 0,
                url: data.url
            }
        }
        return {
            id: data.id,
            title: data.title,
            novelType: data.novelType,
            source: data.source,
            rss: data.rss ?? null,
            import: data.import ?? null,
            chapter: {
                bookmarks: newBookmarks,
                revisitingCount: Number(data.chapter?.revisitingCount) ?? 0,
                latest: Number(data.chapter?.latest) ?? 0,
                lastChecked: new Date(normalizeDateToIso(data.chapter?.lastChecked)).toISOString() ?? new Date().toISOString(),
                bookmarkInUse: data.chapter?.bookmarkInUse
            },
            meta: {
                tags: this.setTagsFromStringToList(data.meta?.tags) ?? [],
                notes: data.meta?.notes ?? "",
                altTitles: data.meta?.altTitles ?? [data.title],
                altSources: data.meta?.altSources ?? [data.source],
                added: new Date(normalizeDateToIso(data.meta?.added)).toISOString() ?? new Date().toISOString(),
                updated: new Date(data.meta?.updated).toISOString() ?? new Date().toISOString(),
                originalRelease: data.meta?.originalRelease ?? null,
                novelStatus: data.meta?.novelStatus
            }
        }
    }
    private static setNewHistoryFromOld(historyStrings: number[], createdAt: string): { chapter: number, at: string }[] {
        const oldHistory = this.setNumbersFromStringToList(historyStrings);
        const newHistory: { chapter: number, at: string }[] = [];
        for (const chapter of oldHistory) {
            newHistory.push({
                chapter: chapter,
                at: new Date(normalizeDateToIso(createdAt)).toISOString()
            })
        }
        return newHistory
    }
    private static setNewBookmarkV4ToV5(bookmarks: Record<string, BookmarkV4>): Record<string, BookmarkV5> {
        const newBookmarks: BookmarkV5[] = [];

        for (const bookmark of Object.values(bookmarks)) {

            const newBookmark: BookmarkV5 = {
                version: 5,
                id: bookmark.id,
                current: Number(bookmark.current),
                history: this.setNewHistoryFromOld(bookmark.history, bookmark.createdAt),
                label: bookmark.label,
                color: bookmark.color,
                createdAt: new Date(normalizeDateToIso(bookmark.createdAt)).toISOString(),
                updatedAt: new Date(normalizeDateToIso(bookmark.updatedAt)).toISOString(),
                note: bookmark.note,
                isPrimary: bookmark.isPrimary,
                readStatus: bookmark.readStatus,
                scrollPosition: bookmark.scrollPosition ?? 0,
                url: bookmark.url
            }
            
            newBookmarks.push(newBookmark);
        }
        const record: Record<string, BookmarkV5> = Object.fromEntries(newBookmarks.map(bookmark => [bookmark.id, bookmark]));
        return record
    }
    private static migrateHermidataV10ToV11(data: HermidataV10): HermidataV11 {
        
        const hermidata: HermidataV11 = {
            ...data,
            version: 11,
            id: data.id,
            title: data.title,
            novelType: data.novelType,
            source: data.source,
            rss: data.rss ?? null,
            import: data.import ?? null,
            chapter: {
                bookmarks: this.setNewBookmarkV4ToV5(data.chapter.bookmarks),
                revisitingCount: Number(data.chapter?.revisitingCount) ?? 0,
                latest: Number(data.chapter?.latest) ?? 0,
                lastChecked: new Date(normalizeDateToIso(data.chapter?.lastChecked)).toISOString() ?? new Date().toISOString(),
                bookmarkInUse: data.chapter?.bookmarkInUse,
                releaseSchedule: AutoSetAllHermidata.releaseSchedule(this.setNewHistoryFromOld(data.chapter.bookmarks[data.chapter.bookmarkInUse].history, data.chapter.bookmarks[data.chapter.bookmarkInUse].createdAt)),
            },
            meta: {
                tags: this.setTagsFromStringToList(data.meta?.tags) ?? [],
                notes: data.meta?.notes ?? "",
                altTitles: data.meta?.altTitles ?? [data.title],
                altSources: data.meta?.altSources ?? [data.source],
                added: new Date(normalizeDateToIso(data.meta?.added)).toISOString() ?? new Date().toISOString(),
                updated: new Date(data.meta?.updated).toISOString() ?? new Date().toISOString(),

                originalRelease: data.meta?.originalRelease ?? null,
                novelStatus: data.meta?.novelStatus ?? 'Ongoing',

                
                contentRating: data.meta.tags.includes('Hentai') ? 'Pornographic' : 'Safe',
                contentWarnings: [],
                starRating: 5.0,
                image: data?.rss?.image ?? '../../../assets/icon/icon48.png',

                readingQueue: false,
                relations: 'None',
            }
        }

        return hermidata
    }
    private static migrateHermidataV11ToV12(data: HermidataV11): HermidataV12 {
        const bookmarks = Object.fromEntries(
            Object.entries(data.chapter.bookmarks).map(([id, bookmark]) => [id, {
                ...bookmark,
                version: 6,
                lastUsedAt: bookmark.updatedAt,
            }])
        );
        const image: HermidataImageSource = data.meta.image === 'inside-indexedDB'
            ? { kind: 'stored', id: data.id }
            : { kind: 'url', url: data.meta.image };

        return {
            ...data,
            version: 12,
            titleTrimming: { type: 'default' },
            rss: data.rss ? [data.rss] : [],
            chapter: {
                ...data.chapter,
                bookmarks,
            },
            meta: {
                ...data.meta,
                image,
            },
        };
    }
    /** A title linked as `adaptation` is the same story in another medium, which its `novelType` already tells: the main story */
    private static migrateHermidataV12ToV13(data: HermidataV12): Hermidata {
        const relations = data.meta.relations;
        return {
            ...data,
            version: 13,
            meta: {
                ...data.meta,
                relations: relations === 'None' ? 'None' : {
                    ...relations,
                    relatedWorks: relations.relatedWorks.map(work => ({ ...work, type: work.type === 'adaptation' ? 'mainStory' : work.type })),
                },
            },
        };
    }
}

/**
 * The markers of two entries that are merged into one. Markers with different names are all kept. Two with the same
 * name ( e.g. both "Primary" ) are one reading position: the further one, with the history of both. When they link to
 * different sites, the other link stays as a marker of its own, so merging never loses a link.
 */
export class BookmarkMerge {

    /** The markers of the merged entry, those of the kept entry first. The given markers are not changed */
    public static merge(keep: Record<string, Bookmark>, discard: Record<string, Bookmark>): Record<string, Bookmark> {
        const markers: Record<string, Bookmark> = {};
        for (const bookmark of [...Object.values(keep), ...Object.values(discard)]) this.add(markers, bookmark);

        const primary = Object.keys(markers).find(id => markers[id].isPrimary);
        for (const [id, bookmark] of Object.entries(markers)) markers[id] = { ...bookmark, isPrimary: id === primary };
        return markers;
    }

    /** Adds a marker under the id of its name, combining it with the one already there */
    private static add(markers: Record<string, Bookmark>, bookmark: Bookmark): void {
        const id = generateBookmarkId(bookmark.label);
        const existing = markers[id];
        if (!existing) {
            markers[id] = { ...bookmark, id };
            return;
        }
        const [further, other] = this.byProgress(existing, bookmark);
        markers[id] = { ...this.combine(further, other), id };

        const [site, otherSite] = [this.siteOf(further), this.siteOf(other)];
        if (site && otherSite && site !== otherSite) {
            this.add(markers, { ...other, label: `${other.label} (${otherSite})`, isPrimary: false });
        }
    }

    /** The further of two markers first, on equal chapters the one used last */
    private static byProgress(a: Bookmark, b: Bookmark): [Bookmark, Bookmark] {
        const difference = this.chapterOf(a.current) - this.chapterOf(b.current)
            || this.timeOf(a.lastUsedAt ?? a.updatedAt) - this.timeOf(b.lastUsedAt ?? b.updatedAt);
        return difference >= 0 ? [a, b] : [b, a];
    }

    private static combine(further: Bookmark, other: Bookmark): Bookmark {
        const position = further.url ? further : other; // link and scroll position belong together
        return {
            ...further,
            url: position.url,
            scrollPosition: position.scrollPosition,
            history: this.mergeHistory(further, other),
            note: Array.from(new Set([further.note, other.note].filter(Boolean))).join('\n'),
            createdAt: this.earlier(further.createdAt, other.createdAt),
            updatedAt: this.later(further.updatedAt, other.updatedAt),
            lastUsedAt: this.later(further.lastUsedAt, other.lastUsedAt),
            isPrimary: further.isPrimary || other.isPrimary,
        };
    }

    /** Both histories in the order they were read, one entry per chapter, ending on the furthest chapter read */
    private static mergeHistory(a: Bookmark, b: Bookmark): Bookmark['history'] {
        const byChapter = new Map<number, Bookmark['history'][number]>();
        for (const entry of [...a.history ?? [], ...b.history ?? []].sort((x, y) => this.timeOf(x.at) - this.timeOf(y.at))) {
            byChapter.delete(entry.chapter); // so the later read also takes the later place
            byChapter.set(entry.chapter, entry);
        }
        const history = [...byChapter.values()];
        const last = history.at(-1);
        if (!last || !history.some(entry => entry.chapter > 0)) return history;

        const furthest = this.readUpTo(a) >= this.readUpTo(b) ? a : b;
        const chapter = this.readUpTo(furthest);
        if (last.chapter === chapter) return history;

        const at = this.later(last.at, byChapter.get(chapter)?.at ?? furthest.updatedAt);
        return [...history.filter(entry => entry.chapter !== chapter), { chapter, at }];
    }

    /** Like `HermidataModel.GetLatestReadChapter`: the last real chapter in the history, else the marker's chapter */
    private static readUpTo(bookmark: Bookmark): number {
        return bookmark.history?.filter(entry => entry.chapter > 0).at(-1)?.chapter ?? this.chapterOf(bookmark.current);
    }

    /** The site a marker links to, empty without a usable link */
    private static siteOf(bookmark: Bookmark): string {
        try {
            return new URL(bookmark.url).hostname.replace(/^www\./, '');
        } catch {
            return '';
        }
    }

    private static chapterOf(chapter: number): number {
        return Number.isFinite(chapter) ? chapter : 0;
    }
    private static timeOf(iso: string | undefined): number {
        return Date.parse(iso ?? '') || 0;
    }
    private static later(a: string, b: string): string {
        return this.timeOf(a) >= this.timeOf(b) ? a : b;
    }
    private static earlier(a: string, b: string): string {
        return this.timeOf(a) <= this.timeOf(b) ? a : b;
    }
}
