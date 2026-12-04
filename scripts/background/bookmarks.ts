import { debugLog } from "../shared/utils/Log";
import { browserApi, ext } from "../shared/utils/BrowserCompat";
import type { FuzzyMatchResult, InputArraySheetType, ReadStatusChanged, ShouldReplaceOrBlockReturn, ShouldReplaceReturn } from "../shared/types/index";
import { getAllHermidata, getSettings } from "../shared/db/Storage";
import { hasRelatedBookmarkCached } from "./fuzzy";
import { currentBookmark, setState } from "./state";
import { updateIcon } from "./tabs";
import { getTitleAndChapterFromUrl, isWebBookmark, TrimTitle } from "../shared/utils/StringOutput";
import { FolderMapping } from "../settings/build/FolderMapping";
import { HermidataModel } from "../shared/utils/HermidataSelector";
import type { BookmarkFolderNode } from "../shared/types/settings";
import { SHEET_FIRST_DATA_ROW } from "../shared/sheets/sheetConfig";
import { bookmarkTitleValues, extractTitleFromFormattedBookmark, formatBookmarkTitle } from "../shared/utils/BookmarkTitle";

let currentRequestId = 0;

/**
 * Where Hermidata keeps its mapped folders, by the browser's fixed id: folder titles are translated
 * ( "Other bookmarks" is "Weitere Lesezeichen" in German ), the ids are not.
 */
const FOLDER_ROOT_ID = { firefox: "menu________", chromium: "2" } as const; // Bookmarks Menu, Other bookmarks

/** The id of the folder that holds the folder mapping: the same one for saving, renaming and the fuzzy search */
export function getFolderRootId(): string {
    const isFirefox = browserApi !== undefined && navigator.userAgent.includes("Firefox");
    return isFirefox ? FOLDER_ROOT_ID.firefox : FOLDER_ROOT_ID.chromium;
}

export async function writeToBookmarks(hermidata: HermidataModel, statusIsDefault = false) {
    const bookmarks = await searchValidBookmarks();
    const settings = await getSettings();
    const titleFormat = settings.ExtensionBehaviour.BookmarkTitleFormat;
    const rows: chrome.bookmarks.BookmarkTreeNode[] = bookmarks.filter(b => b.url);
    rows.forEach(b => b.title = extractTitleFromFormattedBookmark(b.title, titleFormat));

    // a bookmark holds its read status as the folder it is in; null: that folder does not exist yet
    const folderPath = FolderMapping.resolveFolder(hermidata.novelType, hermidata.GetReadStatus(), settings.FolderMapping);
    const folderId = await findNestedFolder(folderPath.split('/').filter(Boolean), getFolderRootId());
    const statusChanged: ReadStatusChanged | undefined = statusIsDefault ? undefined : i => rows[i].parentId !== folderId;

    const decision = shouldReplaceOrBlock(hermidata.toInputArraySheetRow(), rows, false, statusChanged);
    if (decision.action === "append") {
        await addBookmark(hermidata);
        debugLog("Added bookmark entry.");
    } else if (decision.action === "replace") {
        await replaceBookmark(hermidata, decision);
        debugLog("Replaced bookmark entry.");
    } else {
        debugLog("Skipping bookmark entry.");
    }
}

/** The browser bookmarks of saved items whose title is not what the format gives. */
async function findBookmarksToRename(format: string): Promise<{ id: string; title: string }[]> {
    const bookmarksByUrl = new Map<string, chrome.bookmarks.BookmarkTreeNode[]>();
    for (const bookmark of await searchValidBookmarks()) {
        if (bookmark.url) bookmarksByUrl.set(bookmark.url, [...(bookmarksByUrl.get(bookmark.url) ?? []), bookmark]);
    }
    const renames: { id: string; title: string }[] = [];
    for (const data of Object.values(await getAllHermidata())) {
        const hermidata = new HermidataModel(data);
        const title = formatBookmarkTitle(format, bookmarkTitleValues(hermidata));
        for (const bookmark of bookmarksByUrl.get(hermidata.GetUrl()) ?? []) {
            if (bookmark.title !== title) renames.push({ id: bookmark.id, title });
        }
    }
    return renames;
}

/** How many bookmarks a rename to this format would change ( for the confirmation ) */
export async function countBookmarkRenames(format: string): Promise<number> {
    return (await findBookmarksToRename(format)).length;
}

/** Gives every saved item's browser bookmark a title in this format. Returns how many were renamed. */
export async function renameBookmarks(format: string): Promise<number> {
    const renames = await findBookmarksToRename(format);
    for (const { id, title } of renames) await updateBookmark(id, { title });
    return renames.length;
}

async function addBookmark(hermidata: HermidataModel) {
    const settings = await getSettings();
    const folderMapPath = FolderMapping.resolveFolder(hermidata.novelType, hermidata.GetReadStatus(), settings.FolderMapping);
    if (!folderMapPath) {
        console.warn("Folder mapping not found for", hermidata.novelType, hermidata.GetReadStatus());
        return;
    }
    const pathSegments = folderMapPath.split('/').filter(Boolean);
    const finalFolderId: string = await createNestedFolders(pathSegments);
    const bookmarkTitle = formatBookmarkTitle(settings.ExtensionBehaviour.BookmarkTitleFormat, bookmarkTitleValues(hermidata));
    await createBookmark({
        parentId: finalFolderId,
        title: bookmarkTitle,
        url: hermidata.GetUrl()
    });
    updateCurrentBookmarkAndIcon(hermidata.getBookmark().color);
}
async function replaceBookmark(hermidata: HermidataModel, decision: ShouldReplaceReturn) {
    const { replacedURL: OldURL, replaceID: OldID } = decision;
    
    const settings = await getSettings();
    const bookmarkTitle = formatBookmarkTitle(settings.ExtensionBehaviour.BookmarkTitleFormat, bookmarkTitleValues(hermidata));
    const folderMapPath = FolderMapping.resolveFolder(hermidata.novelType, hermidata.GetReadStatus(), settings.FolderMapping);
    if (!folderMapPath) {
        console.warn("Folder mapping not found for", hermidata.novelType, hermidata.GetReadStatus());
        return;
    }

    const pathSegments = folderMapPath.split('/').filter(Boolean);

    const finalFolderId: string = await createNestedFolders(pathSegments);
    const freshBookmarks = await searchValidBookmarks();
    const bookmarkToUpdate = freshBookmarks.find(b => b.url === OldURL);
    const bookmarkToUpdateTest = freshBookmarks.find(b => b.id === OldID);
    if (bookmarkToUpdate && bookmarkToUpdateTest) {
        // Move to new folder if needed
        if (bookmarkToUpdate.parentId !== finalFolderId) {
            await moveBookmark(bookmarkToUpdate.id, finalFolderId);
            debugLog("Moved bookmark to new folder");
        }
        await updateBookmark(bookmarkToUpdate.id, {title:bookmarkTitle, url: hermidata.GetUrl()});
    } else {
        console.warn("Old bookmark not found, adding new one.");
        await addBookmark(hermidata);
    }
    updateCurrentBookmarkAndIcon(hermidata.getBookmark().color);
}



export function shouldReplaceOrBlock(newEntry: InputArraySheetType, existingSheetRows: InputArraySheetType[], isSheet: true, statusChanged?: ReadStatusChanged): ShouldReplaceOrBlockReturn
export function shouldReplaceOrBlock(newEntry: InputArraySheetType, existingBookmarksRows: chrome.bookmarks.BookmarkTreeNode[], isSheet: false, statusChanged?: ReadStatusChanged): ShouldReplaceOrBlockReturn
export function shouldReplaceOrBlock(newEntry: InputArraySheetType, existingRows: chrome.bookmarks.BookmarkTreeNode[] | InputArraySheetType[], isSheet: boolean = true, statusChanged?: ReadStatusChanged): ShouldReplaceOrBlockReturn {
    const [ title, chapter, url, date ] = [newEntry[0], newEntry[2], newEntry[3], newEntry[5]];

    const isSheetArray = (isSheet: boolean, _value: InputArraySheetType | chrome.bookmarks.BookmarkTreeNode): _value is InputArraySheetType => isSheet

    const returnExistingRowInfo = (existingRow: chrome.bookmarks.BookmarkTreeNode | InputArraySheetType, isSheet: boolean): { title: string, url: string | undefined, dateAdded: number | string | undefined, id: string | undefined } => {
        const { title, url, dateAdded, id: id } = isSheetArray(isSheet, existingRow) 
            ? {title: existingRow[0], url: existingRow[3], dateAdded: existingRow[5]} 
            : existingRow

        return { title, url, dateAdded, id: id }

    }


    for (let i = 0; i < existingRows.length; i++) {

        const { title: oldTitle, url: oldUrl, dateAdded: oldDate, id: id } = returnExistingRowInfo(existingRows[i], isSheet)
        
        const ExactSameTitle = title.trim().toLowerCase() === oldTitle?.trim().toLowerCase();
        
        const SameTrimmedTitle = TrimTitle.trimTitle(title, url).title === TrimTitle.trimTitle(oldTitle, oldUrl ?? '').title;
        
        const oldChapterParsed = getTitleAndChapterFromUrl(oldUrl ?? '').chapter;
        
        
        const isSame = isSheet ? ExactSameTitle : SameTrimmedTitle;

        if (!isSame) continue;

        const chapterChanged = chapter !== oldChapterParsed;

        if (chapterChanged || statusChanged?.(i)) return { action: "replace", rowIndex: i + SHEET_FIRST_DATA_ROW, replacedURL: oldUrl, replaceID: id };
        
        else if (oldDate !== undefined && new Date(date).getTime() > new Date(oldDate).getTime()) return { action: "alert" };
        
        else return { action: "skip" };
    }

    return { action: "append" };
}

/**
 * Opera only: This function retrieves the ID of the "Trash" folder in bookmarks.
 * @param {*} query 
 * @returns {Promise<Array>} Returns a promise that resolves to an array of valid bookmarks.
 */
async function searchValidBookmarks(query: object | string = {}) {
    const trashId = await getTrashFolderId();
    const all = await searchBookmarks(query);

    return all.filter(b => {
        return b.url && b.parentId !== trashId && b.parentId !== "undefined";
    });
}
/**
 *  This function retrieves the ID of the "Trash" folder in bookmarks.
 *  It searches through the bookmark tree for nodes with titles like "bin", "trash", or "deleted".
 * @returns {Promise<string|null>} Returns a promise that resolves to the ID of the "Trash" folder or null if not found.
 */
async function getTrashFolderId(): Promise<string | null> {
    return new Promise((resolve) => {
        ext.bookmarks.getTree((nodes) => {
            const trashNode = 
                findNodeByTitle(nodes[0], "trash") ||
                findNodeByTitle(nodes[0], "bin") ||
                findNodeByTitle(nodes[0], "Bin") ||
                findNodeByTitle(nodes[0], "deleted") ||
                findNodeByTitle(nodes[0], "Deleted");
            resolve(trashNode?.id || null);
        });
    });
}
// Helper function to find a node by title in the bookmark tree
function findNodeByTitle(node: chrome.bookmarks.BookmarkTreeNode, title: string): chrome.bookmarks.BookmarkTreeNode | null {
    if (node.title === title) return node;
    if (node.children) {
        for (const child of node.children) {
            const found = findNodeByTitle(child, title);
            if (found) {
                return found;
            }
        }
    }
    return null;
}
/** Every bookmark folder, from the top folders down, with how many web pages each holds itself */
export async function getBookmarkFolderTree(): Promise<BookmarkFolderNode[]> {
    const [root]: chrome.bookmarks.BookmarkTreeNode[] = await new Promise((resolve) => ext.bookmarks.getTree(resolve));
    return toFolderNodes(root?.children ?? []);
}
function toFolderNodes(nodes: chrome.bookmarks.BookmarkTreeNode[]): BookmarkFolderNode[] {
    return nodes.filter(node => !node.url).map(node => ({
        id: node.id,
        title: node.title || '(unnamed folder)',
        count: node.children?.filter(child => isWebBookmark(child.url)).length ?? 0,
        children: toFolderNodes(node.children ?? []),
    }));
}
async function searchBookmarks(query: object | string): Promise<chrome.bookmarks.BookmarkTreeNode[]> {
    if (browserApi?.bookmarks?.search) {
        const Results = await browserApi.bookmarks?.search(query);
        if (Results) return Results;
    }
    return await new Promise<chrome.bookmarks.BookmarkTreeNode[]>((resolve, reject) => {
        ext.bookmarks.search(query, (results) => {
        if (ext.runtime.lastError) reject(new Error(ext.runtime.lastError?.message));
        else resolve(results);
        });
    });
}
function updateBookmark(id: string, changes: Partial<chrome.bookmarks.BookmarkTreeNode>): Promise<chrome.bookmarks.BookmarkTreeNode> {
    if (browserApi?.bookmarks?.update) {
        return browserApi.bookmarks.update(id, changes);
    }
    return new Promise((resolve, reject) => {
        ext.bookmarks.update(id, changes, (result) => {
        if (ext.runtime.lastError) reject(new Error(ext.runtime.lastError?.message));
        else resolve(result);
        });
    });
}
function moveBookmark(id: string, parentId: string) {
    if (browserApi?.bookmarks?.move) {
        return browserApi.bookmarks.move(id, { parentId });
    }
    return new Promise((resolve, reject) => {
        ext.bookmarks.move(id, { parentId }, (result) => {
            if (ext.runtime.lastError) reject(new Error(ext.runtime.lastError?.message));
            else resolve(result);
        });
    });
}
function createBookmark(bookmarkObj: Partial<chrome.bookmarks.BookmarkTreeNode>): Promise<chrome.bookmarks.BookmarkTreeNode> {
    if (browserApi?.bookmarks?.create) {
        return browserApi.bookmarks.create(bookmarkObj);
    }
    return new Promise((resolve, reject) => {
        ext.bookmarks.create(bookmarkObj, (result) => {
        if (ext.runtime.lastError) reject(new Error(ext.runtime.lastError?.message));
        else resolve(result);
        });
    });
}
export function getBookmarkChildren(parentId = "2"): Promise<chrome.bookmarks.BookmarkTreeNode[]> {
    if (browserApi?.bookmarks?.getChildren) {
        return browserApi.bookmarks.getChildren(parentId);
    }
    return new Promise((resolve, reject) => {
        ext.bookmarks.getChildren(parentId, (children) => {
        if (ext.runtime.lastError) reject(new Error(ext.runtime.lastError?.message));
        else resolve(children);
        });
    });
}

async function getCurrentTab(): Promise<chrome.tabs.Tab | undefined> {
    const currentTab = await ext.tabs.query({ active: true, currentWindow: true });
    return currentTab.at(0);
}
// Chrome bug workaround: tab.title isn't populated until you re-fetch by id.
async function getCompleteTab(tab: chrome.tabs.Tab): Promise<chrome.tabs.Tab | null> {
    return tab.id ? ext.tabs.get(tab.id) : null;
}

export async function updateCurrentBookmarkAndIcon(colour: string | null = null, Url: string | null = null) {
    const requestId = ++currentRequestId;
    const isStale = () => requestId !== currentRequestId;

    // get current tab
    const tab = await getCurrentTab();

    // early exit as no tab or url specified can't be bookmarked
    if (!tab && !Url) return;

    // initialize currentBookmark
    const searchUrl = Url ?? tab?.url;
    // get complete tab
    const completeTab = tab ? await getCompleteTab(tab) : null;
    // get fuzzy promise ( slower than searchValidBookmarks and so is not awaited here)
    const fuzzyPromise = completeTab ? hasRelatedBookmarkCached(completeTab) : null;

    // get hermidata colour
    colour ??= await getHermidataColour(searchUrl);
    if (!colour) {
        // Not linked to a Hermidata: clear state, then redraw the un-tinted icon
        setState.currentBookmark(null);
        if (tab) await updateIcon(null, undefined, tab);
        return;
    }

    // get valid bookmark
    const validBookmarks = await searchValidBookmarks(searchUrl);
    if (isStale()) return;

    const bestMatch = validBookmarks.at(0);

    setState.currentBookmark(bestMatch ?? null);
    updateIcon(bestMatch?.url ?? null, colour, bestMatch ? undefined : tab);

    // update with slower fuzzy promise if best current Bookmark not found
    if ((!currentBookmark && fuzzyPromise)) await updateInvalidBookmark(fuzzyPromise, searchUrl, colour);
}
async function updateInvalidBookmark(fuzzyPromise: Promise<FuzzyMatchResult>, searchUrl: string | undefined, colour: string) {
    // get fuzzy bookmark & hermidata | slower
    const fuzzy = await fuzzyPromise;

    if (fuzzy.type === 'none' || !fuzzy.sameChapter || !fuzzy.match) return;
    
    const validEntryBookmark = (await searchValidBookmarks(fuzzy.match.fuzzySearchUrl)).at(0) ?? null;

    setState.currentBookmark(validEntryBookmark);
    updateIcon(fuzzy.match.currentUrl ?? searchUrl, colour);
}


async function getHermidataFromUrl(url?: string): Promise<HermidataModel | null> {
    if (!url) return null;

    const allHermidata = Object.values(await getAllHermidata());

    const hermidata = allHermidata.find(h => h.chapter?.bookmarks?.[h.chapter.bookmarkInUse]?.url === url) ?? null;

    if (!hermidata) return null;

    return new HermidataModel(hermidata);
}
async function getHermidataColour(url?: string): Promise<string | null> {
    const hermidata = await getHermidataFromUrl(url);

    if (!hermidata) return null;
    const bookmark = hermidata.getBookmark();

    return bookmark.color;
}

// Main entry point
export async function createNestedFolders(pathSegments: string[]): Promise<string> {
    const rootId = getFolderRootId();
    const existingFolder = await findFolderPath(rootId, pathSegments);
    if (existingFolder) return existingFolder.id;
    return createMissingFolders(rootId, pathSegments);

}

export async function findNestedFolder(pathSegments: string[], rootId: string): Promise<string | null> {
    const existingFolder = await findFolderPath(rootId, pathSegments);
    return existingFolder?.id ?? null;
}

// === Helpers ===
// Recursive helper to find a nested folder path
async function findFolderPath(rootId: string, pathSegments: string[], index: number = 0): Promise<chrome.bookmarks.BookmarkTreeNode | null> {
    const children = await getBookmarkChildren(rootId);
    if (!children) return null;
    
    for (const child of children) {
        if (!child.url && child.title === pathSegments[index]) {
            if (index === pathSegments.length - 1) return child; // found full path
            const result = await findFolderPath(child.id, pathSegments, index + 1);
            if (result) return result;
        }
    }
    
    return null;
}
// Create missing folders in the path
async function createMissingFolders(baseId: string, pathSegments: string[], index = 0) {
    if (index >= pathSegments.length) return baseId;
    
    const children = await getBookmarkChildren(baseId);
    let folder = children.find(child => !child.url && child.title === pathSegments[index]);
    
    folder ??= await createBookmark({ parentId: baseId, title: pathSegments[index] });
    
    return createMissingFolders(folder.id, pathSegments, index + 1);
}
