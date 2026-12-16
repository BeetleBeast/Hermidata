import { debugLog } from "../shared/utils/Log";
import { browserApi, ext } from "../shared/utils/BrowserCompat";
import type { InputArraySheetType, ReadStatusChanged, SaveTargetOptions, Settings, ShouldReplaceOrBlockReturn, ShouldReplaceReturn } from "../shared/types/index";
import { getAllHermidata, getSettings } from "../shared/db/Storage";
import { getPageTracking } from "./fuzzy";
import { updateIcon } from "./tabs";
import { getTitleAndChapterFromUrl, isWebBookmark, TrimTitle } from "../shared/utils/StringOutput";
import { FolderMapping } from "../settings/build/FolderMapping";
import { HermidataModel } from "../shared/utils/HermidataSelector";
import type { BookmarkFolderNode } from "../shared/types/settings";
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

export async function writeToBookmarks(hermidata: HermidataModel, options: Pick<SaveTargetOptions, 'statusIsDefault' | 'previousType'> = {}) {
    const { statusIsDefault = false, previousType } = options;
    const settings = await getSettings();
    const titleFormat = settings.ExtensionBehaviour.BookmarkTitleFormat;
    // a context menu save has a default type, not the item's: its bookmark can be in the folders of any type
    const types = statusIsDefault
        ? [hermidata.novelType, ...settings.ContentTypesAndStatuses.TYPE_OPTIONS]
        : [hermidata.novelType, ...(previousType ? [previousType] : [])];
    const rows = await bookmarksInTypeFolders(types, hermidata.GetReadStatus(), settings);
    rows.forEach(b => b.title = extractTitleFromFormattedBookmark(b.title, titleFormat));

    // a bookmark holds its read status as the folder it is in; null: that folder does not exist yet
    const folderPath = FolderMapping.resolveFolder(hermidata.novelType, hermidata.GetReadStatus(), settings.FolderMapping);
    const folderId = await findNestedFolder(folderPath.split('/').filter(Boolean), getFolderRootId());
    const statusChanged: ReadStatusChanged | undefined = statusIsDefault ? undefined : i => rows[i].parentId !== folderId;

    const decision = shouldReplaceOrBlock(hermidata.toInputArraySheetRow(), rows, statusChanged);
    if (decision.action === "append") {
        await addBookmark(hermidata);
        debugLog("Added bookmark entry.");
    } else if (decision.action === "replace") {
        await replaceBookmark(hermidata, decision, statusIsDefault);
        debugLog("Replaced bookmark entry.");
    } else {
        debugLog("Skipping bookmark entry.");
    }
}

/**
 * The bookmarks a save may update: those directly in the folders of these types ( see FolderMapping.foldersOfTypes ),
 * not every bookmark in the browser, so a same-titled bookmark of another type or of the user's own is left alone.
 * The folders of the first type come first.
 */
async function bookmarksInTypeFolders(types: readonly string[], status: string, settings: Settings): Promise<chrome.bookmarks.BookmarkTreeNode[]> {
    const statuses = [...new Set([...settings.ContentTypesAndStatuses.STATUS_OPTIONS, status])];
    const found = new Map<string, chrome.bookmarks.BookmarkTreeNode>();
    for (const folder of FolderMapping.foldersOfTypes([...new Set(types)], statuses, settings.FolderMapping)) {
        const folderId = await findNestedFolder(folder.split('/').filter(Boolean), getFolderRootId());
        if (!folderId) continue;
        for (const child of await getBookmarkChildren(folderId)) if (child.url) found.set(child.id, child);
    }
    return [...found.values()];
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
}
/** keepFolder: the type and read status are context menu defaults, so the bookmark stays in the folder it is in */
async function replaceBookmark(hermidata: HermidataModel, decision: ShouldReplaceReturn, keepFolder: boolean) {
    const { replacedURL: OldURL, replaceID: OldID } = decision;
    
    const settings = await getSettings();
    const bookmarkTitle = formatBookmarkTitle(settings.ExtensionBehaviour.BookmarkTitleFormat, bookmarkTitleValues(hermidata));
    const folderMapPath = FolderMapping.resolveFolder(hermidata.novelType, hermidata.GetReadStatus(), settings.FolderMapping);
    if (!folderMapPath) {
        console.warn("Folder mapping not found for", hermidata.novelType, hermidata.GetReadStatus());
        return;
    }

    // the bookmark the decision picked, if it is still there and still on the URL it was picked by;
    // not any bookmark with that URL, which can be one of the user's own elsewhere
    const freshBookmarks = await searchValidBookmarks();
    const bookmarkToUpdate = freshBookmarks.find(b => b.id === OldID && b.url === OldURL);
    if (bookmarkToUpdate) {
        // Move to new folder if needed
        const finalFolderId = keepFolder ? bookmarkToUpdate.parentId : await createNestedFolders(folderMapPath.split('/').filter(Boolean));
        if (finalFolderId && bookmarkToUpdate.parentId !== finalFolderId) {
            await moveBookmark(bookmarkToUpdate.id, finalFolderId);
            debugLog("Moved bookmark to new folder");
        }
        await updateBookmark(bookmarkToUpdate.id, {title:bookmarkTitle, url: hermidata.GetUrl()});
    } else {
        console.warn("Old bookmark not found, adding new one.");
        await addBookmark(hermidata);
    }
}



/**
 * What a save does to the browser bookmarks: move or update the bookmark of the same title when its chapter or folder
 * changed, add one when there is none. The sheet decides for itself ( shared/sheets/sheetRows.ts ).
 * The date is not compared: a bookmark shows none, and its `dateAdded` cannot be changed.
 */
export function shouldReplaceOrBlock(newEntry: InputArraySheetType, bookmarks: chrome.bookmarks.BookmarkTreeNode[], statusChanged?: ReadStatusChanged): ShouldReplaceOrBlockReturn {
    const [ title, chapter, url ] = [newEntry[0], newEntry[2], newEntry[3]];
    const trimmedTitle = TrimTitle.trimTitle(title, url).title;

    for (let i = 0; i < bookmarks.length; i++) {
        const { title: oldTitle, url: oldUrl, id } = bookmarks[i];

        if (trimmedTitle !== TrimTitle.trimTitle(oldTitle, oldUrl ?? '').title) continue;

        const chapterChanged = chapter !== getTitleAndChapterFromUrl(oldUrl ?? '').chapter;
        if (chapterChanged || statusChanged?.(i)) return { action: "replace", replacedURL: oldUrl, replaceID: id };
        return { action: "skip" };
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

/** Redraws the toolbar icon of the active tab to show how far its page is tracked */
export async function updateCurrentBookmarkAndIcon() {
    const requestId = ++currentRequestId;
    const isStale = () => requestId !== currentRequestId;

    const tab = await getCurrentTab();
    const completeTab = tab ? await getCompleteTab(tab) : null;
    if (!completeTab?.id) return;

    const tracking = await getPageTracking(completeTab);
    if (isStale()) return;

    await updateIcon(completeTab.id, tracking);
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
