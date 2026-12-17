import { beforeEach, describe, expect, it, vi } from 'vitest';

const browser = vi.hoisted(() => ({
    menu: [] as string[],
    onSettingsChanged: undefined as undefined | ((changes: Record<string, unknown>) => void),
    allowContextMenu: true,
}));

vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({
    ext: {
        contextMenus: {
            onClicked: { addListener: vi.fn() },
            removeAll: vi.fn(async () => { browser.menu = []; }),
            create: vi.fn(({ id }: { id: string }) => {
                if (browser.menu.includes(id)) throw new Error(`duplicate id ${id}`);
                browser.menu.push(id);
            }),
        },
        storage: { onChanged: { addListener: (listener: typeof browser.onSettingsChanged) => { browser.onSettingsChanged = listener; } } },
    },
}));
vi.mock('../../scripts/shared/db/Storage', () => ({
    getSettings: vi.fn(async () => ({ ExtensionBehaviour: { AllowContextMenu: browser.allowContextMenu } })),
}));
vi.mock('../../scripts/background/ready', () => ({ ready: Promise.resolve(), whenReady: (fn: unknown) => fn }));
vi.mock('../../scripts/background/rssCache', () => ({ saveNovelDirect: vi.fn() }));

import { ext } from '../../scripts/shared/utils/BrowserCompat';
import { initContextMenus } from '../../scripts/background/contextMenus';

const settingsSaved = () => browser.onSettingsChanged!({ Settings: { newValue: {} } });
const menuSettles = (expected: string[]) => vi.waitFor(() => expect(browser.menu).toEqual(expected));

beforeEach(() => {
    browser.menu = [];
    browser.allowContextMenu = true;
    vi.mocked(ext.contextMenus.create).mockClear();
});

describe('the "Save to Hermidata" context menu', () => {
    it('is created at startup when the setting is on, not only on install', async () => {
        initContextMenus();
        await menuSettles(['Hermidata']);
    });

    it('is only offered on links to web pages', async () => {
        initContextMenus();
        await menuSettles(['Hermidata']);
        expect(ext.contextMenus.create).toHaveBeenCalledWith(expect.objectContaining({ contexts: ['link'], targetUrlPatterns: ['*://*/*'] }));
    });

    it('is removed when the setting is turned off, and comes back when it is turned on', async () => {
        initContextMenus();
        await menuSettles(['Hermidata']);

        browser.allowContextMenu = false;
        settingsSaved();
        await menuSettles([]);

        browser.allowContextMenu = true;
        settingsSaved();
        await menuSettles(['Hermidata']);
    });

    it('never creates a duplicate on quick repeated changes', async () => {
        initContextMenus();
        settingsSaved();
        settingsSaved();
        await vi.waitFor(() => expect(ext.contextMenus.create).toHaveBeenCalledTimes(3));
        expect(browser.menu).toEqual(['Hermidata']);
    });

    it('ignores storage changes that are not the settings', async () => {
        initContextMenus();
        await menuSettles(['Hermidata']);
        browser.allowContextMenu = false;
        browser.onSettingsChanged!({ googleAccessToken: { newValue: 'x' } });
        await new Promise(resolve => setTimeout(resolve, 10));
        expect(browser.menu).toEqual(['Hermidata']);
    });
});
