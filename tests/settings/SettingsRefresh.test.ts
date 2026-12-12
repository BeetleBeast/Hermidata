// A change made elsewhere shows on the open Settings page: nothing is written, nothing is bound twice, and unsaved
// typing stays.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultSettings } from '../../scripts/shared/constants';
import type { Settings } from '../../scripts/shared/types';

const store = vi.hoisted(() => ({
    settings: undefined as unknown,
    hermidata: {} as Record<string, unknown>,
    writes: 0,
}));

vi.mock('../../scripts/shared/db/Storage', async (importOriginal) => ({
    ...await importOriginal<typeof import('../../scripts/shared/db/Storage')>(),
    dbAccess: class {
        getSettings = async () => structuredClone(store.settings);
        setSettings = async (settings: unknown) => { store.writes++; store.settings = structuredClone(settings); };
        getAllHermidata = async () => structuredClone(store.hermidata);
        saveAllHermidata = async () => { store.writes++; };
    },
}));

vi.mock('../../scripts/shared/utils/BrowserCompat', async (importOriginal) => ({
    ...await importOriginal<typeof import('../../scripts/shared/utils/BrowserCompat')>(),
    ext: { runtime: { sendMessage: (_message: unknown, reply?: (response: unknown) => void) => reply?.({ success: true }) } },
}));

import { Account_Connection } from '../../scripts/settings/build/Account_Connection';
import { BookmarkTitleFormat } from '../../scripts/settings/build/BookmarkTitleFormat';
import { ContentTypesAndStatuses } from '../../scripts/settings/build/ContentTypesAndStatuses';
import { DefaultBookmarkInputs } from '../../scripts/settings/build/DefaultBookmarkInputs';
import { ExtensionBehavior } from '../../scripts/settings/build/ExtensionBehavior';
import { FolderMapping } from '../../scripts/settings/build/FolderMapping';
import { TagManagement } from '../../scripts/settings/build/TagManagement';
import { BuildController } from '../../scripts/settings/controller';

class FakeElement {
    style = { display: '', color: '' };
    dataset: Record<string, string> = {};
    children: FakeElement[] = [];
    childNodes: FakeElement[] = [];
    listeners: Record<string, ((event?: unknown) => unknown)[]> = {};
    classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
    value = '';
    textContent = '';
    className = '';
    type = '';
    id = '';
    text = '';
    checked = false;
    disabled = false;
    hidden = false;
    selectedIndex = 0;
    set innerHTML(_value: string) { this.children = []; this.value = ''; }
    get options() { return this.children; }
    add(option: FakeElement) { this.children.push(option); }
    append(...nodes: FakeElement[]) { this.children.push(...nodes); }
    appendChild(node: FakeElement) { this.children.push(node); return node; }
    replaceChildren(...nodes: FakeElement[]) { this.children = nodes; this.value = ''; }
    addEventListener(type: string, listener: (event?: unknown) => unknown) { (this.listeners[type] ??= []).push(listener); }
    setAttribute() {}
    removeAttribute() {}
    querySelector() { return null; }
    querySelectorAll() { return []; }
    remove() {}
}

let elements: Record<string, FakeElement>;
const element = (selector: string) => elements[selector] ??= new FakeElement();

const settings = () => store.settings as Settings;
const values = (selector: string) => element(selector).children.map(child => child.value);
/** The names in a list of name rows ( each row holds its input first ) */
const rowValues = (selector: string) => element(selector).children.map(row => row.children[0].value);

beforeEach(() => {
    elements = {};
    store.settings = structuredClone(defaultSettings);
    store.hermidata = {};
    store.writes = 0;
    vi.stubGlobal('document', Object.assign(new EventTarget(), {
        querySelector: (selector: string) => element(selector),
        querySelectorAll: () => [],
        createElement: () => new FakeElement(),
    }));
    vi.stubGlobal('HTMLElement', FakeElement);
});

describe('Extension Behavior', () => {
    it('shows toggles and values changed elsewhere, without writing', async () => {
        const section = new ExtensionBehavior();
        settings().ExtensionBehaviour.AllowContextMenu = false;
        settings().ExtensionBehaviour.AutoSubscribe.Threshold = 0.95;
        element('#AllowContextMenu').checked = true;

        await section.showStored();

        expect(element('#AllowContextMenu').checked).toBe(false);
        expect(element('#autoSubscribeThreshold').value).toBe('0.95');
        expect(element('#autoSubscribeThresholdValue').textContent).toBe('0.95');
        expect(store.writes).toBe(0);
    });

    it('keeps a number that is still being typed', async () => {
        const section = new ExtensionBehavior();
        await section.showStored();
        element('#tombstoneTtlDays').value = '7';

        await section.showStored();

        expect(element('#tombstoneTtlDays').value).toBe('7');
    });
});

describe('the bookmark title format', () => {
    const open = (typed: string) => {
        const format = new BookmarkTitleFormat();
        const render = vi.fn();
        Object.assign(format, { saved: '{title}', readFormat: () => typed, render, refresh: vi.fn() });
        return { format, render };
    };

    it('shows a format saved elsewhere', async () => {
        const { format, render } = open('{title}');
        settings().ExtensionBehaviour.BookmarkTitleFormat = '{title} - {chapter}';

        await format.showStored();

        expect(render).toHaveBeenCalledWith('{title} - {chapter}');
    });

    it('keeps an unsaved edit', async () => {
        const { format, render } = open('{title} [{type}]');
        settings().ExtensionBehaviour.BookmarkTitleFormat = '{title} - {chapter}';

        await format.showStored();

        expect(render).not.toHaveBeenCalled();
    });

    it('does not redraw ( and move the caret ) when nothing changed', async () => {
        const { format, render } = open('{title}');
        settings().ExtensionBehaviour.BookmarkTitleFormat = '{title}';

        await format.showStored();

        expect(render).not.toHaveBeenCalled();
    });
});

describe('Account & Connection', () => {
    it('shows a spreadsheet saved elsewhere and keeps a tab name being typed', async () => {
        const section = new Account_Connection();
        await section.showStored();
        element('#spreadsheetTabName').value = 'half typed';
        settings().AccountAndConnections.spreadsheetUrl = 'https://docs.google.com/spreadsheets/d/abc/edit';
        settings().AccountAndConnections.sheetName = 'Elsewhere';

        await section.showStored();

        expect(element('#spreadsheetUrl').value).toBe('https://docs.google.com/spreadsheets/d/abc/edit');
        expect(element('#spreadsheetTabName').value).toBe('half typed');
        expect(store.writes).toBe(0);
    });
});

describe('Content Types & Statuses', () => {
    it('rebuilds the lists once each, without duplicates', async () => {
        const section = new ContentTypesAndStatuses();
        await section.showStored();
        settings().ContentTypesAndStatuses.TYPE_OPTIONS = ['Manga', 'Comic'] as never;

        await section.showStored();
        await section.showStored();

        expect(rowValues('#EditNovelType')).toEqual(['Manga', 'Comic']);
        expect(store.writes).toBe(0);
    });

    it('removing a name keeps a change saved elsewhere since the list was drawn', async () => {
        const section = new ContentTypesAndStatuses();
        await section.showStored();
        settings().ExtensionBehaviour.AllowContextMenu = false;
        const row = element('#EditNovelType').children[0];
        const removed = row.children[0].value;

        await row.children[1].listeners.click[0]();

        expect(settings().ContentTypesAndStatuses.TYPE_OPTIONS).not.toContain(removed);
        expect(settings().ExtensionBehaviour.AllowContextMenu).toBe(false);
    });
});

describe('Tag Management', () => {
    it('shows tags used elsewhere without binding the buttons again', async () => {
        const section = new TagManagement();
        await section.init();
        store.hermidata = { a: { meta: { tags: ['isekai'] } } };

        await section.showStored();
        await section.showStored();

        expect(values('#tagMergeSelect1')).toEqual(['isekai']);
        expect(element('#addTagBtn').listeners.click).toHaveLength(1);
    });

    it('forgets the colour of a tag removed elsewhere, so a later save does not bring it back', async () => {
        settings().TagManagement.tagColoring = { old: '#111111', kept: '#222222' };
        const section = new TagManagement();
        await section.init();
        settings().TagManagement.tagColoring = { kept: '#333333' };

        await section.showStored();
        await Reflect.get(section, 'saveAllTagColoring').call(section);

        expect(settings().TagManagement.tagColoring).toEqual({ kept: '#333333' });
    });

    it('keeps the two tags picked for a merge', async () => {
        store.hermidata = { a: { meta: { tags: ['one', 'two', 'three'] } } };
        const section = new TagManagement();
        await section.init();
        element('#tagMergeSelect1').value = 'three';
        element('#tagMergeSelect2').value = 'one';
        store.hermidata = { a: { meta: { tags: ['one', 'two', 'three', 'four'] } } };

        await section.showStored();

        expect(element('#tagMergeSelect1').value).toBe('three');
        expect(element('#tagMergeSelect2').value).toBe('one');
    });

    it('lists every tag once while few are in use, including one no item has', async () => {
        settings().TagManagement.tagColoring = { isekai: '#111111', unused: '#222222' };
        store.hermidata = { a: { meta: { tags: ['isekai', 'action'] } } };
        const section = new TagManagement();

        await section.showStored();

        expect(rowValues('#tagEditContainer')).toEqual(['isekai', 'unused', 'action']);
    });
});

describe('Default Bookmark Inputs', () => {
    it('offers a new type and keeps an unsaved choice', async () => {
        const section = new DefaultBookmarkInputs();
        await section.showStored();
        element('#Type').value = 'Novel';
        settings().ContentTypesAndStatuses.TYPE_OPTIONS = [...settings().ContentTypesAndStatuses.TYPE_OPTIONS, 'Comic' as never];
        settings().DefaultBookmarkSettings.DefaultChoice.notes = 'saved elsewhere';

        await section.showStored();

        expect(values('#Type')).toContain('Comic');
        expect(element('#Type').value).toBe('Novel');
        expect(element('#notes').value).toBe('saved elsewhere');
        expect(store.writes).toBe(0);
    });
});

describe('Folder Mapping', () => {
    it('shows a root and a rule saved elsewhere, and keeps a path being typed', async () => {
        const section = new FolderMapping();
        await section.showStored();
        element('#unsortedPath').value = 'half typed';
        settings().FolderMapping = {
            ...settings().FolderMapping,
            root: 'Elsewhere',
            defaultPath: 'Other',
            overrides: [{ type: 'Manga' as never, path: 'Comics/Japan' }],
        };

        await section.showStored();

        expect(element('#rootPath').value).toBe('Elsewhere');
        expect(element('#unsortedPath').value).toBe('half typed');
        expect(element('#activeCustomRulesContainer').style.display).toBe('');
        expect(store.writes).toBe(0);
    });
});

describe('the Settings page', () => {
    it('repaints only the sections that were opened', async () => {
        const controller = new BuildController();
        const behaviour = vi.spyOn(Reflect.get(controller, 'extensionBehavior'), 'showStored').mockResolvedValue(undefined);
        const tags = vi.spyOn(Reflect.get(controller, 'tagManagement'), 'showStored').mockResolvedValue(undefined);
        Reflect.get(controller, 'initializedSections').add('extension-behavior');

        await Reflect.get(controller, 'showStored').call(controller);

        expect(behaviour).toHaveBeenCalledTimes(1);
        expect(tags).not.toHaveBeenCalled();
    });
});
