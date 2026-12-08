// The Overview page stays on the stored item: a change made elsewhere shows up, and a save here builds on it instead of
// writing the page's older copy back.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EditDetail } from '../../scripts/library/build/edit';
import { MarkerList } from '../../scripts/library/build/markers';
import { RelatedWorks } from '../../scripts/library/build/relations';
import { defaultSettings } from '../../scripts/shared/constants';
import { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';
import { generateHermidataHash } from '../../scripts/shared/utils/StringOutput';
import type { Hermidata, Settings } from '../../scripts/shared/types';

const db = vi.hoisted(() => ({
    items: {} as Record<string, unknown>,
    settings: undefined as unknown,
    redirects: {} as Record<string, string>,
    saves: 0,
}));

vi.mock('../../scripts/shared/db/Storage', () => ({
    getAllTags: () => new Map(),
    getHermidataViaKey: async (id: string) => structuredClone(db.items[id]) ?? null,
    resolveIdRedirect: async (id: string) => db.redirects[id] ?? null,
    dbAccess: class {
        getAllHermidata = async () => structuredClone(db.items);
        getSettings = async () => structuredClone(db.settings);
        saveHermidata = async (key: string, entry: unknown) => { db.saves++; db.items[key] = structuredClone(entry); };
        moveHermidata = async (oldKey: string, newKey: string, entry: unknown) => { db.saves++; delete db.items[oldKey]; db.items[newKey] = structuredClone(entry); };
    },
}));

vi.mock('../../scripts/shared/utils/ErrorMessage', async importOriginal => ({
    ...(await importOriginal<typeof import('../../scripts/shared/utils/ErrorMessage')>()),
    ErrorMessage: class { sendMessage = vi.fn(); },
}));

function createItem(): HermidataModel {
    const item = HermidataModel.from('Manga', 'Viewing', 'Ongoing');
    item.title = 'Series';
    item.SetUrl('https://example.com/series/chapter-12');
    item.id = generateHermidataHash(item.title, item.novelType, item.GetUrl());
    return item;
}

const replaceState = vi.fn();

function openPage() {
    const model = createItem();
    db.items = { [model.id]: structuredClone(model.toJSON()) };
    db.settings = structuredClone(defaultSettings);
    const all: Record<string, Hermidata> = structuredClone(db.items) as Record<string, Hermidata>;
    const settings: Settings = structuredClone(defaultSettings);
    const page = new EditDetail(all, settings, model);
    const render = vi.fn();
    Reflect.set(page, 'render', render); // nothing to draw without a page
    return { page, model, all, settings, render, id: model.id };
}

/** A save from the popup, the background, sync or another tab */
function changeElsewhere(id: string, change: (item: Hermidata) => void): void {
    const item = structuredClone(db.items[id]) as Hermidata;
    change(item);
    db.items[id] = item;
}
const stored = (id: string) => db.items[id] as Hermidata;

beforeEach(() => {
    db.redirects = {};
    db.saves = 0;
    replaceState.mockClear();
    vi.stubGlobal('document', { querySelector: () => null, addEventListener: vi.fn(), title: '' });
    vi.stubGlobal('history', { replaceState });
    vi.stubGlobal('window', { setTimeout: vi.fn(), clearTimeout: vi.fn() });
});

describe('a save on the Overview page', () => {
    it('keeps what was changed elsewhere since the page read the item', async () => {
        const { page, model, id } = openPage();
        changeElsewhere(id, item => { item.meta.starRating = 8; });

        await page.commit('Author updated', () => { model.meta.author = 'Someone'; });

        expect(stored(id).meta.author).toBe('Someone');
        expect(stored(id).meta.starRating).toBe(8);
        expect(model.meta.starRating).toBe(8);
    });

    it('does not bring back an item deleted elsewhere', async () => {
        const { page, model, id } = openPage();
        delete db.items[id];

        const saved = await page.commit('Author updated', () => { model.meta.author = 'Someone'; });

        expect(saved).toBe(false);
        expect(db.items).toEqual({});
    });

    it('changes the marker as it is now, not the copy the open editor was built from', async () => {
        const { page, model, all, settings, id } = openPage();
        const markers = new MarkerList(all, settings, model, page.commit);
        const markerId = model.chapter.bookmarkInUse;
        changeElsewhere(id, item => { item.chapter.bookmarks[markerId].current = 99; });
        await page.showStored();

        await Reflect.apply(Reflect.get(markers, 'save'), markers, ['Marker label updated', markerId, (marker: { label: string }) => { marker.label = 'Mine'; }]);
        await page.showStored(); // waits for the save

        expect(stored(id).chapter.bookmarks[markerId]).toMatchObject({ label: 'Mine', current: 99 });
    });
});

describe('the Overview page when the item changes elsewhere', () => {
    it('takes the stored item into the model every card shares, and redraws', async () => {
        const { page, model, all, render, id } = openPage();
        changeElsewhere(id, item => { item.meta.notes = 'from elsewhere'; });

        expect(await page.showStored()).toBe(true);

        expect(model.meta.notes).toBe('from elsewhere');
        expect(all[id].meta.notes).toBe('from elsewhere');
        expect(render).toHaveBeenCalled();
    });

    it('redraws nothing after its own save, so focus stays where it is', async () => {
        const { page, model, render } = openPage();
        await page.commit('Author updated', () => { model.meta.author = 'Someone'; });

        await page.showStored();

        expect(render).not.toHaveBeenCalled();
    });

    it('keeps a title that is typed but not saved yet', async () => {
        const { page, id } = openPage();
        const title = { value: 'half typed' };
        Reflect.set(page, 'title', title);
        changeElsewhere(id, item => { item.meta.notes = 'from elsewhere'; });

        await page.showStored();

        expect(title.value).toBe('half typed');
    });

    it('drops the undo of an older change, which would also undo the one made elsewhere', async () => {
        const { page, model, id } = openPage();
        Reflect.set(page, 'undoSnapshot', structuredClone(model.toJSON()));
        changeElsewhere(id, item => { item.meta.starRating = 8; });

        await page.showStored();

        expect(Reflect.get(page, 'undoSnapshot')).toBeNull();
    });

    it('follows the item to its new id', async () => {
        const { page, model, all, id } = openPage();
        db.items['new-id'] = { ...stored(id), id: 'new-id', title: 'Renamed' };
        delete db.items[id];
        db.redirects[id] = 'new-id';

        await page.showStored();

        expect(model.id).toBe('new-id');
        expect(Object.keys(all)).toEqual(['new-id']);
        expect(replaceState).toHaveBeenCalledWith(null, '', '#/id/new-id');
    });

    it('says when the item is gone', async () => {
        const { page, id } = openPage();
        delete db.items[id];

        expect(await page.showStored()).toBe(false);
    });

    it('updates the shared list and settings in place', async () => {
        const { page, all, settings, id } = openPage();
        db.items.other = { ...stored(id), id: 'other', title: 'Other' };
        (db.settings as Settings).ContentTypesAndStatuses.STATUS_OPTIONS = ['Elsewhere' as never];

        await page.showStored();

        expect(all.other.title).toBe('Other');
        expect(settings.ContentTypesAndStatuses.STATUS_OPTIONS).toEqual(['Elsewhere']);
    });
});

describe('the cards on the Overview page', () => {
    const fakeList = () => ({ replaceChildren: vi.fn() });

    it('redraw the markers only when they changed', () => {
        const { page, model, all, settings } = openPage();
        const markers = new MarkerList(all, settings, model, page.commit);
        const render = vi.spyOn(markers, 'render');

        Reflect.set(markers, 'drawn', Reflect.apply(Reflect.get(markers, 'signature'), markers, []));
        markers.showStored();
        expect(render).not.toHaveBeenCalled();

        model.chapter.bookmarks[model.chapter.bookmarkInUse].current = 50;
        markers.showStored();
        expect(render).toHaveBeenCalledTimes(1);
    });

    it('redraw the related titles only when they changed', () => {
        const { page, model, all, settings } = openPage();
        const related = new RelatedWorks(all, settings, model, page.commit);
        const list = fakeList();
        Reflect.set(related, 'list', list);
        vi.stubGlobal('document', { createElement: () => ({}) });

        related.render();
        related.showStored();

        expect(list.replaceChildren).toHaveBeenCalledTimes(1);
    });
});
