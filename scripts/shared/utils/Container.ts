// Firefox ( and Zen ) container tabs. Tabs only carry a `cookieStoreId` with the `cookies` permission.
//
// A container has its own IndexedDB and localStorage, apart from the background's. An extension page running in one
// would save entries, covers and encryption keys where nothing else reads them, so no page of ours stays in one.

import { ext } from "./BrowserCompat";
import { logConsoleError } from "./ErrorMessage";

export const DEFAULT_COOKIE_STORE = 'firefox-default';
const CONTAINER_PREFIX = 'firefox-container-';
/** In the url of a page that was opened again, so a browser that puts it back in a container cannot loop */
const LEFT_MARKER = 'leftContainer';

/** The container of a tab, undefined outside one ( normal and private windows, Chrome ) */
export function containerOf(tab: chrome.tabs.Tab | browser.tabs.Tab): string | undefined {
    const store = (tab as browser.tabs.Tab).cookieStoreId;
    return store?.startsWith(CONTAINER_PREFIX) ? store : undefined;
}

/**
 * Opens this page again outside its container and closes this tab. Call before the page reads or writes anything.
 * @returns true when this page is being replaced, so it must not start
 */
export async function leaveContainer(): Promise<boolean> {
    try {
        const tab = await ext.tabs?.getCurrent?.(); // undefined in the popup, which is not a tab
        if (!tab?.id || !containerOf(tab)) return false;

        const url = new URL(window.location.href);
        if (url.searchParams.has(LEFT_MARKER)) {
            showContainerWarning();
            return false;
        }
        url.searchParams.set(LEFT_MARKER, '1');

        const firefoxTabs = ext.tabs as unknown as typeof browser.tabs;
        await firefoxTabs.create({ url: url.href, cookieStoreId: DEFAULT_COOKIE_STORE, windowId: tab.windowId, index: tab.index + 1 });
        await firefoxTabs.remove(tab.id);
        return true;
    } catch (error) {
        logConsoleError('[Container] Could not open the page outside its container:', error);
        showContainerWarning();
        return false;
    }
}

function showContainerWarning(): void {
    const warning = document.createElement('p');
    warning.className = 'container-warning';
    warning.setAttribute('role', 'alert');
    warning.textContent = 'This tab is in a container, so some changes made here may not be saved. Open this page in a tab without a container.';
    document.body.prepend(warning);
}
