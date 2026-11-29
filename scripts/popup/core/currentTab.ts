import type { CurrentTab } from "../../shared/types";
import { ext } from "../../shared/utils/BrowserCompat";
import { getChapterFromTitle } from "../../shared/utils/StringOutput";

/** The active tab of this window; always settles, rejecting when there is no tab or it cannot be read */
export function getCurrentTabInfo(): Promise<CurrentTab> {
    return new Promise<CurrentTab>((resolve, reject) => {
        ext.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            try {
                resolve(toCurrentTab(tabs?.[0], ext.runtime.lastError?.message));
            } catch (error) {
                reject(error);
            }
        });
    });
}

function toCurrentTab(tab: chrome.tabs.Tab | undefined, lastError?: string): CurrentTab {
    if (!tab?.title || !tab.url) throw new Error(lastError || "Could not read the current tab.");
    return {
        currentChapter: getChapterFromTitle(tab.title, tab.url) || 0,
        pageTitle: tab.title,
        url: tab.url
    };
}
