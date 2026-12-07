import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const tabs = vi.hoisted(() => ({ getCurrent: vi.fn(), query: vi.fn(), create: vi.fn(), remove: vi.fn() }));
vi.mock('../../scripts/shared/utils/BrowserCompat', () => {
    const api = { tabs, runtime: { getURL: (path: string) => `moz-extension://id/${path}` } };
    return { ext: api, browserApi: api };
});
vi.mock('../../scripts/shared/utils/ErrorMessage', () => ({ logConsoleError: vi.fn() }));

import { leaveContainer } from '../../scripts/shared/utils/Container';
import { openLink } from '../../scripts/shared/utils/StringOutput';

const PAGE = 'moz-extension://id/dist/pages/Overview.html#/id/7';
const prepend = vi.fn();

const inTab = (cookieStoreId: string) => ({ id: 3, index: 1, windowId: 9, cookieStoreId });

function showPage(href: string): void {
    vi.stubGlobal('window', { location: { href } });
    vi.stubGlobal('document', { body: { prepend }, createElement: () => ({ setAttribute: vi.fn() }) });
}

beforeEach(() => {
    vi.clearAllMocks();
    tabs.create.mockResolvedValue({ id: 4 });
    tabs.remove.mockResolvedValue(undefined);
});
afterEach(() => vi.unstubAllGlobals());

describe('leaveContainer', () => {
    it('opens a page that is in a container again outside it, in the same place, and closes the old tab', async () => {
        showPage(PAGE);
        tabs.getCurrent.mockResolvedValue(inTab('firefox-container-2'));

        await expect(leaveContainer()).resolves.toBe(true);

        expect(tabs.create).toHaveBeenCalledWith({
            url: 'moz-extension://id/dist/pages/Overview.html?leftContainer=1#/id/7',
            cookieStoreId: 'firefox-default', windowId: 9, index: 2,
        });
        expect(tabs.remove).toHaveBeenCalledWith(3);
    });

    it.each(['firefox-default', 'firefox-private', undefined])('leaves a page alone outside a container ( %s )', async (store) => {
        showPage(PAGE);
        tabs.getCurrent.mockResolvedValue({ id: 3, index: 1, cookieStoreId: store });

        await expect(leaveContainer()).resolves.toBe(false);

        expect(tabs.create).not.toHaveBeenCalled();
        expect(prepend).not.toHaveBeenCalled();
    });

    it('leaves the popup alone, which is not a tab', async () => {
        showPage(PAGE);
        tabs.getCurrent.mockResolvedValue(undefined);

        await expect(leaveContainer()).resolves.toBe(false);
        expect(tabs.create).not.toHaveBeenCalled();
    });

    it('warns instead of trying again when the browser put the new tab in a container too', async () => {
        showPage('moz-extension://id/dist/pages/Library.html?leftContainer=1');
        tabs.getCurrent.mockResolvedValue(inTab('firefox-container-2'));

        await expect(leaveContainer()).resolves.toBe(false);

        expect(tabs.create).not.toHaveBeenCalled();
        expect(prepend).toHaveBeenCalledOnce();
    });

    it('warns and lets the page start when the new tab cannot be opened', async () => {
        showPage(PAGE);
        tabs.getCurrent.mockResolvedValue(inTab('firefox-container-2'));
        tabs.create.mockRejectedValue(new Error('No permission'));

        await expect(leaveContainer()).resolves.toBe(false);

        expect(tabs.remove).not.toHaveBeenCalled();
        expect(prepend).toHaveBeenCalledOnce();
    });
});

describe('openLink in a new Firefox tab', () => {
    beforeEach(() => {
        vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 Firefox/150.0' });
        tabs.create.mockResolvedValue(undefined); // no tab to restore a scroll position in
    });

    it.each([
        ['an extension page', 'Library.html', 'firefox-container-2', 'firefox-default'],
        ['a web page', 'https://example.com/ch-1', 'firefox-container-2', 'firefox-container-2'],
    ])('from a container tab opens %s in the right place', async (_name, path, from, to) => {
        tabs.query.mockResolvedValue([inTab(from)]);

        await openLink(path, 'newTab');

        expect(tabs.create).toHaveBeenCalledWith(expect.objectContaining({ cookieStoreId: to }));
    });

    // forcing the default store here would override the container a Zen workspace gives its new tabs
    it('outside a container leaves the choice to the browser', async () => {
        tabs.query.mockResolvedValue([inTab('firefox-default')]);

        await openLink('https://example.com/ch-1', 'newTab');

        expect(tabs.create).toHaveBeenCalledWith({ url: 'https://example.com/ch-1' });
    });
});
