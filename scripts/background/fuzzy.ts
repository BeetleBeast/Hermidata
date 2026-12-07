import { debugLog } from "../shared/utils/Log";
import { CalcDiff } from "../popup/core/Past";
import { getChapterFromTitle, isWebBookmark, TrimTitle } from "../shared/utils/StringOutput";
import { getAllHermidata } from "../shared/db/Storage";
import { HermidataModel } from "../shared/utils/HermidataSelector";
import type { PageTracking, TrackingState } from "../shared/types/popup";

/**
 * How far the library tracks the page in this tab: its saved address or chapter ( `chapter` ),
 * only its title ( `title` ), or not at all.
 */
export async function getPageTracking(tab: chrome.tabs.Tab): Promise<PageTracking> {
    if (!tab.url) return { state: 'untracked' };

    const items = Object.values(await getAllHermidata()).map(entry => new HermidataModel(entry));

    const saved = items.find(item => item.GetUrl() === tab.url);
    if (saved) return trackedAs('chapter', saved);

    // titles are only compared on web pages: "New Tab" and the like are never a chapter
    if (!tab.title || !isWebBookmark(tab.url)) return { state: 'untracked' };

    const matches = findTitleMatches(items, TrimTitle.trimTitle(tab.title, tab.url).title);
    if (!matches.length) return { state: 'untracked' };

    const chapter = getChapterFromTitle(tab.title, tab.url);
    const sameChapter = matches.find(item => item.GetChapter() === chapter);

    return sameChapter ? trackedAs('chapter', sameChapter) : trackedAs('title', matches[0]);
}

function trackedAs(state: TrackingState, item: HermidataModel): PageTracking {
    return { state, colour: item.getBookmark()?.color };
}

/** The items whose title looks like the page's, best first */
function findTitleMatches(items: HermidataModel[], trimmedTitle: string, threshold = 0.8): HermidataModel[] {
    const matches = items
        .map(item => ({ item, similarity: bestTitleSimilarity(item, trimmedTitle) }))
        .filter(match => match.similarity >= threshold)
        .sort((a, b) => b.similarity - a.similarity);

    for (const { item, similarity } of matches) debugLog(`[Fuzzy Match ${similarity.toFixed(2)}] "${item.title}" ↔ "${trimmedTitle}"`);

    return matches.map(match => match.item);
}
/** The highest similarity between the tab title and the item's title or any of its alt titles */
export function bestTitleSimilarity(hermidata: HermidataModel, trimmedTitle: string): number {
    const titles = new Set([hermidata.title, ...(hermidata.meta?.altTitles ?? [])].filter(Boolean));
    let best = 0;
    for (const title of titles) best = Math.max(best, CalcDiff(title, trimmedTitle));
    return best;
}
