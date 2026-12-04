// Folder Mapping aliases: removing one has to be saved, and a name equal to the original is not an alias.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_READ_STATUSES, defaultSettings } from '../../scripts/shared/constants';
import type { FolderMapping as FolderMappingType, Settings } from '../../scripts/shared/types';

const store = vi.hoisted(() => ({ settings: undefined as unknown }));

vi.mock('../../scripts/shared/db/Storage', async (importOriginal) => ({
    ...await importOriginal<typeof import('../../scripts/shared/db/Storage')>(),
    dbAccess: class {
        getSettings = async () => structuredClone(store.settings);
        setSettings = async (settings: unknown) => { store.settings = structuredClone(settings); };
    },
}));

import { FolderMapping } from '../../scripts/settings/build/FolderMapping';

type FakeElement = {
    style: { display: string; color: string };
    dataset: Record<string, string>;
    children: FakeElement[];
    listeners: Record<string, () => unknown>;
    value: string;
    textContent: string;
};

class FakeHTMLElement {}

function fakeElement(): FakeElement {
    const children: FakeElement[] = [];
    const listeners: Record<string, () => unknown> = {};
    return Object.setPrototypeOf({
        style: { display: '', color: '' },
        dataset: {} as Record<string, string>,
        children,
        listeners,
        value: '',
        textContent: '',
        className: '',
        set innerHTML(_value: string) { children.length = 0; },
        append(...nodes: FakeElement[]) { children.push(...nodes); },
        appendChild(node: FakeElement) { children.push(node); return node; },
        addEventListener(type: string, listener: () => unknown) { listeners[type] = listener; },
        setAttribute() {},
        remove() {},
    }, FakeHTMLElement.prototype);
}

let elements: Record<string, FakeElement>;
const element = (selector: string) => elements[selector] ??= fakeElement();

const mapping = () => (store.settings as Settings).FolderMapping;
const options = (selector: string) => element(selector).children.map(option => option.value);
const rowNames = (selector: string) => element(selector).children.map(row => row.dataset.OriginalName);

function setMapping(partial: Partial<FolderMappingType>) {
    const settings = structuredClone(defaultSettings);
    settings.FolderMapping = { ...settings.FolderMapping, ...partial };
    store.settings = settings;
}

/** What the page shows for the stored settings */
async function openSection() {
    const section = new FolderMapping();
    await Reflect.get(section, 'refresh').call(section);
    return section;
}

async function clickRemove(list: string, name: string) {
    const row = element(list).children.find(child => child.dataset.OriginalName === name)!;
    const removeButton = row.children.find(child => child.textContent === 'Remove')!;
    await removeButton.listeners.click();
}

beforeEach(() => {
    elements = {};
    vi.stubGlobal('document', { querySelector: element, createElement: () => fakeElement() });
    vi.stubGlobal('HTMLElement', FakeHTMLElement);
    setMapping({});
});

describe('removing an alias', () => {
    it('saves the removal of a read status alias', async () => {
        setMapping({ statusFolders: { Finished: 'Done' } });
        await openSection();

        await clickRemove('#activeReadStatuses', 'Finished');

        expect(mapping().statusFolders).toEqual({});
        expect(rowNames('#activeReadStatuses')).toEqual([]);
        expect(options('#addReadStatusAliasToSelect')).toContain('Finished');
    });

    it('saves the removal of a novel type alias and leaves the others', async () => {
        setMapping({ typeAliases: { Manga: 'Comics', Novel: 'Books' } });
        await openSection();

        await clickRemove('#activeTypeAliases', 'Manga');

        expect(mapping().typeAliases).toEqual({ Novel: 'Books' });
        expect(rowNames('#activeTypeAliases')).toEqual(['Novel']);
    });
});

describe('a folder name equal to the original', () => {
    const identity = Object.fromEntries(DEFAULT_READ_STATUSES.map(status => [status, status]));

    it('is not shipped as a default', () => {
        expect(defaultSettings.FolderMapping.statusFolders).toEqual({});
    });

    it('stored by an older version is not listed as active, and the status can be given an alias', async () => {
        setMapping({ statusFolders: { ...identity, Dropped: 'Abandoned' } });

        await openSection();

        expect(rowNames('#activeReadStatuses')).toEqual(['Dropped']);
        expect(options('#addReadStatusAliasToSelect')).toEqual(DEFAULT_READ_STATUSES.filter(s => s !== 'Dropped'));
    });

    it('typed as an alias removes the alias instead of storing it', async () => {
        setMapping({ typeAliases: { Manga: 'Comics' }, statusFolders: { Finished: 'Done' } });
        const section = await openSection();
        const add = Reflect.get(section, 'addNewAliasToFolderMapping').bind(section);

        await add('Manga', 'Manga', true);
        await add('Finished', 'Finished', false);

        expect(mapping().typeAliases).toEqual({});
        expect(mapping().statusFolders).toEqual({});
    });
});

describe('the alias cards', () => {
    it('show again once there is something to list', async () => {
        setMapping({});
        const section = await openSection();
        expect(element('.FolderMapping_ActiveAliases').style.display).toBe('none');

        await Reflect.get(section, 'addNewAliasToFolderMapping').call(section, 'Finished', 'Done', false);

        expect(element('.FolderMapping_ActiveAliases').style.display).toBe('');
        expect(element('#activeAliasesHeader-ReadStatus').style.display).toBe('');
        expect(element('#activeReadStatuses').style.display).toBe('');
        expect(element('#activeAliasesHeader-NovelType').style.display).toBe('none');
    });

    it('offer a status again after its alias is removed', async () => {
        setMapping({ statusFolders: Object.fromEntries(DEFAULT_READ_STATUSES.map(status => [status, `my ${status}`])) });
        await openSection();
        expect(element('#AddAliasToReadStatusContainer').style.display).toBe('none');

        await clickRemove('#activeReadStatuses', 'Finished');

        expect(element('#AddAliasToReadStatusContainer').style.display).toBe('');
    });
});

describe('resolveFolder', () => {
    const base: FolderMappingType = { root: 'Hermidata', statusFolders: {}, typeAliases: {}, defaultPath: 'Unsorted' };

    it('uses the status name when the status has no alias', () => {
        expect(FolderMapping.resolveFolder('Manga', 'Finished', base)).toBe('Hermidata/Manga/Finished');
    });

    it('uses the alias when there is one', () => {
        expect(FolderMapping.resolveFolder('Manga', 'Finished', { ...base, statusFolders: { Finished: 'Done' } })).toBe('Hermidata/Manga/Done');
    });

    it('files an item without a status under the unsorted folder', () => {
        expect(FolderMapping.resolveFolder('Manga', '', base)).toBe('Hermidata/Unsorted');
    });
});
