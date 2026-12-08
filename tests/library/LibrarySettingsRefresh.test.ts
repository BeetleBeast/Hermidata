// A settings change made elsewhere reaches every part of the open Library page.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultSettings } from '../../scripts/shared/constants';
import type { Settings } from '../../scripts/shared/types';
import { FakeIntersectionObserver, silenceConsole } from '../bench/fixtures';

const store = vi.hoisted(() => ({ settings: undefined as unknown, watched: [] as string[] }));

vi.mock('../../scripts/shared/db/Storage', async (importOriginal) => ({
    ...await importOriginal<typeof import('../../scripts/shared/db/Storage')>(),
    dbAccess: class {
        getAllHermidata = async () => ({});
        getSettings = async () => store.settings;
    },
}));
vi.mock('../../scripts/shared/db/changes', async (importOriginal) => ({
    ...await importOriginal<typeof import('../../scripts/shared/db/changes')>(),
    onDataChanged: (_refresh: unknown, { stores }: { stores: string[] }) => { store.watched = stores; return () => {}; },
}));

import { Controller } from '../../scripts/library/controller';

silenceConsole();

const BUILDERS = ['feed', 'filter', 'filterLogic', 'merger', 'bulkOpen'] as const;

/** The real builders keep their data; only their drawing is replaced */
function openLibrary() {
    const page = new Controller({}, structuredClone(defaultSettings));
    for (const name of BUILDERS) {
        Object.assign(Reflect.get(page, name), {
            build: vi.fn(), reload: vi.fn(), forgetCovers: vi.fn(), restoreViewMode: vi.fn(),
        });
    }
    return page;
}

beforeEach(() => {
    store.settings = structuredClone(defaultSettings);
    store.watched = [];
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
    vi.stubGlobal('window', { scrollY: 0, scrollTo: vi.fn() });
    vi.stubGlobal('document', { querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, addEventListener: () => {} });
});

describe('the Library page', () => {
    it('listens for settings changes', async () => {
        const page = openLibrary();
        Object.assign(page, { setEventListener: vi.fn() });

        await page.init();

        expect(store.watched).toContain('settings');
    });

    it('hands the stored settings to every part before drawing again', async () => {
        const page = openLibrary();
        const changed = structuredClone(defaultSettings) as Settings;
        changed.ContentTypesAndStatuses.TYPE_OPTIONS = ['Comic' as never];
        store.settings = changed;

        await Reflect.get(page, 'reload').call(page);

        for (const name of BUILDERS) expect(Reflect.get(Reflect.get(page, name), 'settings')).toBe(changed);
    });
});
