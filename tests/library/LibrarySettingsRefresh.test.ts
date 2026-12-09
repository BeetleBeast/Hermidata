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


describe('reloading the Library', () => {
    it('never rebuilds twice at once', async () => {
        const page = openLibrary();
        let running = 0;
        let most = 0;
        Reflect.get(page, 'filterLogic').reload = vi.fn(async () => {
            most = Math.max(most, ++running);
            await new Promise(resolve => setTimeout(resolve, 20));
            running--;
        });
        const reload = Reflect.get(page, 'reload') as () => Promise<void>;

        await Promise.all([reload.call(page), reload.call(page), reload.call(page)]);

        expect(Reflect.get(page, 'filterLogic').reload).toHaveBeenCalledTimes(3);
        expect(most).toBe(1);
    });

    it('still reloads after one that failed', async () => {
        const page = openLibrary();
        Reflect.get(page, 'filterLogic').reload = vi.fn().mockRejectedValueOnce(new Error('render failed')).mockResolvedValue(undefined);
        const reload = Reflect.get(page, 'reload') as () => Promise<void>;

        await expect(reload.call(page)).rejects.toThrow('render failed');
        await expect(reload.call(page)).resolves.toBeUndefined();
    });
});

describe('the Library waits', () => {
    class FakeElement {
        private readonly selector: string;
        private readonly inFilters: boolean;
        constructor(selector: string, inFilters: boolean) {
            this.selector = selector;
            this.inFilters = inFilters;
        }
        matches(selector: string) { return selector.includes(this.selector); }
        closest() { return this.inFilters ? {} : null; }
    }
    function busyWith(focused: FakeElement | null, hasFocus = true) {
        vi.stubGlobal('HTMLElement', FakeElement);
        vi.stubGlobal('document', {
            activeElement: focused, hasFocus: () => hasFocus,
            documentElement: { classList: { contains: () => false } },
            querySelector: () => null,
        });
        const page = openLibrary();
        return (Reflect.get(page, 'isBusy') as () => boolean).call(page);
    }

    it('while a filter field or slider has the focus', () => {
        expect(busyWith(new FakeElement('input:not', true))).toBe(true);
    });

    it('not for a field outside the filters, or once the window lost focus', () => {
        expect(busyWith(new FakeElement('input:not', false))).toBe(false);
        expect(busyWith(new FakeElement('input:not', true), false)).toBe(false);
        expect(busyWith(null)).toBe(false);
    });
});
