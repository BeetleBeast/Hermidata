import { afterEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ prompt: vi.fn() }));

vi.mock('../../scripts/rss/build', () => ({
    RssBuild: class {
        GetHashItem(el: { dataset: Record<string, string> }) { return el.dataset.hashKey; }
    },
}));
vi.mock('../../scripts/rss/load', () => ({ clearNotifications: vi.fn(), getHermidataWithRssFromBackground: vi.fn(async () => ({})) }));
vi.mock('../../scripts/rss/build/feed', () => ({ refreshNotificationSection: vi.fn() }));
vi.mock('../../scripts/shared/utils/Accessibility', () => ({ makeButtonLike: vi.fn() }));
vi.mock('../../scripts/shared/utils/Selection', () => ({ getElement: vi.fn(() => ({})) }));
vi.mock('../../scripts/popup/frontend/confirm', () => ({ customConfirm: vi.fn(), customPrompt: page.prompt }));
vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({ ext: { runtime: { sendMessage: vi.fn(), getURL: (path: string) => path } } }));

import { EventListener } from '../../scripts/rss/build/EventListener';
import { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';
import type { Hermidata } from '../../scripts/shared/types';

/** An entry of the "All" list when it has a hash key, otherwise an element outside the lists */
function createItem(fields: Record<string, string>) {
    return {
        dataset: { isNotificationItem: 'false', ...fields } as Record<string, string>,
        parentElement: fields.hashKey ? { id: 'All-RSS-entries' } : null,
        addEventListener: vi.fn(),
        querySelector: () => null,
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
