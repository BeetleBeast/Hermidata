import { afterEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ prompt: vi.fn(), openMenu: vi.fn(), showError: vi.fn() }));

vi.mock('../../scripts/rss/build', () => ({
    RssBuild: class {
        GetHashItem(el: { dataset: Record<string, string> }) { return el.dataset.hashKey; }
    },
}));
vi.mock('../../scripts/rss/load', () => ({ clearNotifications: vi.fn(), getHermidataWithRssFromBackground: vi.fn(async () => ({})) }));
vi.mock('../../scripts/rss/build/feed', () => ({ refreshNotificationSection: vi.fn() }));
vi.mock('../../scripts/shared/utils/Accessibility', () => ({ makeButtonLike: vi.fn() }));
vi.mock('../../scripts/shared/utils/Selection', () => ({ getElement: vi.fn(() => ({ dataset: {} })) }));
vi.mock('../../scripts/popup/frontend/confirm', () => ({ customConfirm: vi.fn(), customPrompt: page.prompt }));
vi.mock('../../scripts/rss/build/ContextMenu', async (original) => ({ ...await original<object>(), openContextMenu: page.openMenu }));
vi.mock('../../scripts/shared/utils/ErrorMessage', async (original) => ({
    ...await original<object>(),
    ErrorMessage: class {
        private readonly message: string;
        constructor(message: string) { this.message = message; }
        sendMessage() { page.showError(this.message); }
    },
}));
vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({ ext: { runtime: { sendMessage: vi.fn(), getURL: (path: string) => path } } }));

import { EventListener } from '../../scripts/rss/build/EventListener';
import { runAction } from '../../scripts/rss/build/ContextMenu';
import { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';
import type { Hermidata, MenuOption, MenuOptions } from '../../scripts/shared/types';

/** An entry of the "All" list when it has a hash key, otherwise an element outside the lists */
function createItem(fields: Record<string, string>) {
    return {
        dataset: { isNotificationItem: 'false', ...fields } as Record<string, string>,
        parentElement: fields.hashKey ? { id: 'All-RSS-entries' } : null,
        addEventListener: vi.fn(),
        querySelector: (_selector: string): unknown => null,
        onclick: null as unknown,
    };
}

function createStored(id: string, title: string): Hermidata {
    const hermidata = HermidataModel.from('Manga', 'Viewing', 'Ongoing');
    hermidata.id = id;
    hermidata.title = title;
    hermidata.SetUrl(`https://manga.com/${id}/chapter-1`);
    return hermidata.toJSON();
}

type Internals = {
    AllHermidata: Record<string, Hermidata>;
    db: { moveHermidata: ReturnType<typeof vi.fn> };
    reloadContent: ReturnType<typeof vi.fn>;
    attachEventListeners: () => Promise<void>;
    RenameItem: (target: unknown) => Promise<void>;
    rightMouseClickOnItem: (event: unknown, isNotificationItem: boolean, isRSSItem: boolean) => Promise<void>;
};

function listener(items: Record<string, Hermidata>): Internals {
    return Object.assign(Object.create(EventListener.prototype) as Internals, {
        AllHermidata: items,
        db: { moveHermidata: vi.fn() },
        reloadContent: vi.fn(),
    });
}

afterEach(() => vi.unstubAllGlobals());

describe('EventListener.attachEventListeners', () => {
    it('keeps going past an element that is not an item, or has no data', async () => {
        const notAnItem = createItem({});
        const missingData = createItem({ hashKey: 'gone' });
        const item = createItem({ hashKey: 'solo' });
        vi.stubGlobal('document', {
            querySelectorAll: (selector: string) => selector.includes('"false"') ? [notAnItem, missingData, item] : [],
        });

        await listener({ solo: createStored('solo', 'Solo Leveling') }).attachEventListeners();

        expect(missingData.addEventListener).not.toHaveBeenCalled();
        expect(item.addEventListener).toHaveBeenCalledWith('contextmenu', expect.any(Function));
        expect(item.onclick).toEqual(expect.any(Function));
    });
});

describe('EventListener.RenameItem', () => {
    it('moves the item element to the new key', async () => {
        page.prompt.mockResolvedValueOnce('Only I Level Up');
        const item = createItem({ hashKey: 'solo' });
        const rss = listener({ solo: createStored('solo', 'Solo Leveling') });

        await rss.RenameItem(item);

        const [, newKey] = rss.db.moveHermidata.mock.calls[0] as [string, string];
        expect(newKey).not.toBe('solo');
        expect(item.dataset.hashKey).toBe(newKey);
        expect(rss.AllHermidata[newKey]?.title).toBe('Only I Level Up');
    });
});

describe('the alt titles after a rename', () => {
    /** Renames "Solo Leveling", which has `altTitles`, and returns the alt titles that were saved */
    async function rename(newTitle: string, altTitles: string[]): Promise<string[]> {
        page.prompt.mockResolvedValueOnce(newTitle);
        const stored = createStored('solo', 'Solo Leveling');
        stored.meta.altTitles = altTitles;
        const rss = listener({ solo: stored });

        await rss.RenameItem(createItem({ hashKey: 'solo' }));

        return (rss.db.moveHermidata.mock.calls[0] as [string, string, Hermidata])[2].meta.altTitles;
    }

    it('include the old title when the new one needs no trimming', async () => {
        expect(await rename('Only I Level Up', [])).toEqual(['Solo Leveling', 'Only I Level Up']);
    });

    it('include the old title when the new one is trimmed', async () => {
        expect(await rename(' Only I Level Up ', [])).toEqual(['Solo Leveling', 'Only I Level Up']);
    });

    it('do not repeat a title that was already one', async () => {
        expect(await rename('Only I Level Up', ['Only I Level Up', 'Solo Leveling'])).toEqual(['Only I Level Up', 'Solo Leveling']);
    });
});

describe('the menu of an item', () => {
    /** The options the menu is opened with for "Solo Leveling", as an item of the "All" list or as a notification */
    async function menuOptions(isNotification = false): Promise<MenuOptions[]> {
        page.openMenu.mockReset();
        const item = createItem({ hashKey: 'solo', searchable: 'true', isNotificationItem: String(isNotification) });
        if (isNotification) item.parentElement = { id: 'RSS-Notification' };
        item.querySelector = () => ({ textContent: ' Solo Leveling ' });
        await listener({ solo: createStored('solo', 'Solo Leveling') }).rightMouseClickOnItem({ preventDefault: vi.fn(), target: item }, isNotification, true);
        return page.openMenu.mock.calls[0][0] as MenuOptions[];
    }

    /** Every action in the menu, those in submenus included */
    function actionsOf(options: MenuOptions[]): MenuOption[] {
        return options.flatMap(option => option === 'separator' ? [] : 'options' in option ? actionsOf(option.options) : [option]);
    }

    it.each([['saved item', false], ['notification', true]])('has sentence case labels for a %s', async (_kind, isNotification) => {
        const labels = (await menuOptions(isNotification)).flatMap(option => option === 'separator' ? [] : [option.label]);

        expect(labels).toEqual(isNotification
            ? ['Copy title', 'Open latest marker', 'Choose marker', 'Open overview page', 'Clear notification', 'Unsubscribe']
            : ['Copy title', 'Open latest marker', 'Choose marker', 'Open overview page', 'Pick element(s) to add as alt title', 'Add alt title', 'Rename', 'Unsubscribe', 'Delete']);
    });

    it('says what failed for every action', async () => {
        page.showError.mockReset();
        for (const option of actionsOf(await menuOptions())) {
            await runAction({ ...option, action: () => Promise.reject(new Error('failed')) });
        }
        const marker = Object.values(createStored('solo', 'Solo Leveling').chapter.bookmarks)[0].label;

        expect(page.showError.mock.calls.flat()).toEqual([
            'Could not copy title.',
            'Could not open latest marker in this tab.',
            'Could not open latest marker in new tab.',
            'Could not open latest marker in new window.',
            `Could not open marker "${marker}" in this tab.`,
            `Could not open marker "${marker}" in new tab.`,
            `Could not open marker "${marker}" in new window.`,
            'Could not open overview page in this tab.',
            'Could not open overview page in new tab.',
            'Could not open overview page in new window.',
            'Could not pick element(s) to add as alt title.',
            'Could not add alt title.',
            'Could not rename.',
            'Could not unsubscribe.',
            'Could not delete.',
        ]);
    });

    it('copies the title, and shows an error when the browser refuses', async () => {
        page.showError.mockReset();
        const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('not allowed'));
        vi.stubGlobal('navigator', { clipboard: { writeText } });
        const copy = actionsOf(await menuOptions()).find(option => option.label === 'Copy title')!;

        await runAction(copy);
        expect(writeText).toHaveBeenCalledWith('Solo Leveling');
        expect(page.showError).not.toHaveBeenCalled();

        await runAction(copy);
        expect(page.showError).toHaveBeenCalledWith('Could not copy title.');
    });
});
