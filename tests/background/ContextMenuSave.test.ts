// A click on "Save to Hermidata", through the real service and library code. Only the browser, storage and network are fakes.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Hermidata, Settings } from '../../scripts/shared/types';

const fake = vi.hoisted(() => ({
    click: undefined as unknown as (info: { menuItemId: string; linkUrl?: string }) => Promise<void>,
    library: {} as Record<string, Hermidata>,
    settings: {} as unknown,
    notices: [] as string[],
    saveTargets: vi.fn(),
}));

vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({
    browserApi: {},
    ext: {
        contextMenus: { onClicked: { addListener: (listener: typeof fake.click) => { fake.click = listener; } }, removeAll: vi.fn(async () => {}), create: vi.fn() },
        storage: { onChanged: { addListener: vi.fn() } },
        runtime: { getURL: (path: string) => path },
    },
}));
vi.mock('../../scripts/background/ready', () => ({ ready: Promise.resolve(), whenReady: (fn: unknown) => fn }));
vi.mock('../../scripts/background/notify', () => ({ showNotice: vi.fn(async (message: string) => { fake.notices.push(message); }) }));
vi.mock('../../scripts/background/rssCache', () => ({ saveNovelDirect: fake.saveTargets }));
vi.mock('../../scripts/popup/frontend/confirm', () => ({ customConfirm: vi.fn(async () => false) }));
vi.mock('../../scripts/shared/db/Storage', () => ({
    getSettings: vi.fn(async () => fake.settings),
    getAllHermidata: vi.fn(async () => structuredClone(fake.library)),
    getHermidataViaKey: vi.fn(async (key: string) => fake.library[key] ? structuredClone(fake.library[key]) : null),
    saveHermidata: vi.fn(async (key: string, entry: Hermidata) => {
        fake.library[key] = structuredClone({ ...entry, id: key });
        PastHermidata.invalidateCache(); // as the real one does
    }),
}));

import { initContextMenus } from '../../scripts/background/contextMenus';
import { PastHermidata } from '../../scripts/popup/core/Past';
import { defaultSettings } from '../../scripts/shared/constants/settings';
import { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';

const pages: Record<string, string> = {};
const items = () => Object.values(fake.library).map(item => new HermidataModel(item));

/** Right-clicks a link to a page with this title, and waits for the message that ends every save */
async function saveLink(url: string, pageTitle: string): Promise<string> {
    const before = fake.notices.length;
    pages[url] = pageTitle;
    void fake.click({ menuItemId: 'Hermidata', linkUrl: url });
    await vi.waitFor(() => expect(fake.notices).toHaveLength(before + 1));
    return fake.notices.at(-1)!;
}

beforeEach(() => {
    fake.library = {};
    fake.notices = [];
    fake.saveTargets.mockReset().mockResolvedValue(true);
    const settings = structuredClone(defaultSettings) as Settings;
    settings.DefaultBookmarkSettings.DefaultChoiceText_Menu = { novelType: 'Novel', readStatus: 'Planned', novelStatus: 'Hiatus', tags: ['Later'], notes: 'from a link' };
    fake.settings = settings;
    PastHermidata.invalidateCache();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    // the page the menu was opened on is scrolled; the linked page was never opened
    vi.stubGlobal('chrome', { tabs: { query: async () => [{ id: 1 }] }, scripting: { executeScript: async () => [{ result: 900 }] } });
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
        const response = new Response(`<title>${pages[url]}</title>`, { status: pages[url] ? 200 : 404, headers: { 'content-type': 'text/html' } });
        Object.defineProperty(response, 'url', { value: url });
        return response;
    }));
    initContextMenus();
});

describe('saving a link that is not in the library', () => {
    it('adds it with the context menu defaults', async () => {
        const notice = await saveLink('https://novels.com/solo-leveling/chapter-12', 'Solo Leveling Chapter 12');

        expect(notice).toBe('Added "Solo Leveling" at chapter 12.');
        expect(items()).toHaveLength(1);
        const [item] = items();
        expect(item).toMatchObject({ title: 'Solo Leveling', novelType: 'Novel', source: 'novels.com' });
        expect(item.meta).toMatchObject({ novelStatus: 'Hiatus', tags: ['Later'], notes: 'from a link' });
        expect(item.getBookmark()).toMatchObject({ current: 12, readStatus: 'Planned', url: 'https://novels.com/solo-leveling/chapter-12' });
    });

    it('does not take over the scroll position of the page the link is on', async () => {
        await saveLink('https://novels.com/solo-leveling/chapter-12', 'Solo Leveling Chapter 12');
        expect(items()[0].GetScrollPosition()).toBe(0);
    });

    it('adds a series page without a chapter at chapter 0', async () => {
        expect(await saveLink('https://novels.com/solo-leveling', 'Solo Leveling')).toBe('Added "Solo Leveling".');
        expect(items()[0].GetChapter()).toBe(0);
    });

    it('sends the stored item, with its id, to the save targets', async () => {
        await saveLink('https://novels.com/solo-leveling/chapter-12', 'Solo Leveling Chapter 12');
        expect(fake.saveTargets).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({ id: items()[0].id, title: 'Solo Leveling' }),
            { allowedSendBookmark: true, allowedSendSHeet: false },
        );
    });

    it('keeps every one of several quick saves', async () => {
        const titles = ['Solo Leveling', 'Tower of God', 'Omniscient Reader', 'Overlord'];
        for (const title of titles) {
            const url = `https://novels.com/${title.toLowerCase().replaceAll(' ', '-')}/chapter-1`;
            pages[url] = `${title} Chapter 1`;
            void fake.click({ menuItemId: 'Hermidata', linkUrl: url });
        }
        await vi.waitFor(() => expect(fake.notices).toHaveLength(4));
        expect(items().map(item => item.title).sort()).toEqual([...titles].sort());
        expect(fake.saveTargets).toHaveBeenCalledTimes(4);
    });
});

describe('saving a link of an item in the library', () => {
    beforeEach(async () => {
        await saveLink('https://novels.com/solo-leveling/chapter-12', 'Solo Leveling Chapter 12');
        const [item] = items();
        item.SetReadStatus('Viewing');
        item.meta.tags = ['Favourite'];
        item.meta.notes = 'my own note';
        fake.library[item.id] = structuredClone(item.toJSON());
        PastHermidata.invalidateCache();
        fake.saveTargets.mockClear();
    });

    it('moves it to a later chapter and keeps its own status, tags and notes', async () => {
        const notice = await saveLink('https://novels.com/solo-leveling/chapter-13', 'Solo Leveling Chapter 13');

        expect(notice).toBe('Saved "Solo Leveling" at chapter 13.');
        expect(items()).toHaveLength(1);
        const [item] = items();
        expect(item.getBookmark()).toMatchObject({ current: 13, readStatus: 'Viewing', url: 'https://novels.com/solo-leveling/chapter-13' });
        expect(item.meta).toMatchObject({ tags: ['Favourite'], notes: 'my own note' });
    });

    it.each([
        ['an earlier chapter', 'https://novels.com/solo-leveling/chapter-3', 'Solo Leveling Chapter 3'],
        ['its series page', 'https://novels.com/solo-leveling', 'Solo Leveling'],
    ])('changes nothing for %s', async (_name, url, title) => {
        const before = structuredClone(fake.library);

        expect(await saveLink(url, title)).toBe('"Solo Leveling" is already saved at chapter 12, so nothing was changed.');
        expect(fake.library).toEqual(before);
        expect(fake.saveTargets).not.toHaveBeenCalled();
    });

    it('does not guess when only the title matches', async () => {
        const before = structuredClone(fake.library);

        expect(await saveLink('https://elsewhere.com/read/solo-leveling-40', 'Solo Leveling')).toMatch(/^Not sure this link is "Solo Leveling"/);
        expect(fake.library).toEqual(before);
    });
});

describe('a save that goes wrong', () => {
    it('says so when the page cannot be loaded, and stores nothing', async () => {
        expect(await saveLink('https://novels.com/gone/chapter-1', '')).toMatch(/could not be loaded/);
        expect(items()).toEqual([]);
        expect(fake.saveTargets).not.toHaveBeenCalled();
    });

    it('says which save target failed', async () => {
        fake.saveTargets.mockResolvedValue({ success: false, errors: ['Sheet sync failed: offline'] });
        expect(await saveLink('https://novels.com/solo-leveling/chapter-12', 'Solo Leveling Chapter 12')).toBe('Saved the progress, but: Sheet sync failed: offline');
        expect(items()).toHaveLength(1);
    });

    it('does not hold up the next save', async () => {
        await saveLink('https://novels.com/gone/chapter-1', '');
        expect(await saveLink('https://novels.com/solo-leveling/chapter-12', 'Solo Leveling Chapter 12')).toMatch(/^Added/);
    });

    it('does nothing when the menu was switched off meanwhile', async () => {
        (fake.settings as Settings).ExtensionBehaviour.AllowContextMenu = false;
        await fake.click({ menuItemId: 'Hermidata', linkUrl: 'https://novels.com/solo-leveling/chapter-12' });
        expect(fetch).not.toHaveBeenCalled();
    });
});
