import { ext } from "../shared/utils/BrowserCompat"
import { updateCurrentBookmarkAndIcon } from "./bookmarks";
import { setDynamicIcon } from "../shared/utils/StringOutput";
import { whenReady } from "./ready";
import { ICON_TITLES } from "../shared/constants/icon";
import type { PageTracking } from "../shared/types/popup";

export function initTabs() {
    ext.tabs.onActivated.addListener(whenReady(() => updateCurrentBookmarkAndIcon()))
    ext.tabs.onUpdated.addListener(whenReady((tabId, changeInfo) => {
        // full page loads AND URL or title changes (SPA navigation)
        if (changeInfo.status !== 'complete' && !changeInfo.url && !changeInfo.title) return
        ext.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs.length && tabs[0].id === tabId) updateCurrentBookmarkAndIcon()
        })
    }))
}

export async function updateIcon(tabId: number, tracking: PageTracking): Promise<void> {
    await setDynamicIcon(tracking, tabId);
    await ext.action.setTitle({ title: ICON_TITLES[tracking.state], tabId });
}
