// The reading list shows what was saved elsewhere without a reload, and not in the middle of what the user is doing.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Hermidata } from '../../scripts/shared/types';

vi.mock('../../scripts/reading-list/render', () => ({
    resetCovers: vi.fn(),
    buildUpNext: (entry: Hermidata) => entry.title,
    buildRow: (entry: Hermidata) => entry.title,
    buildAddRow: vi.fn(),
    buildGroupDivider: vi.fn(),
    buildPickCard: vi.fn(),
}));

import { ReadingListController } from '../../scripts/reading-list/controller';
import { resetCovers } from '../../scripts/reading-list/render';
import { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';
import type { dbAccess } from '../../scripts/shared/db/Storage';

/** Enough of an element for the controller: it keeps what was put in it and takes any listener */
function fakeElement() {
    const element = {
        children: [] as unknown[],
        childNodes: [],
        dataset: {},
        hidden: false,
        disabled: false,
        textContent: '',
        value: '',
        open: false,
        append: (...nodes: unknown[]) => void element.children.push(...nodes),
        replaceChildren: (...nodes: unknown[]) => void (element.children = nodes),
        addEventListener: () => {},
        querySelector: () => null,
        querySelectorAll: () => [],
        closest: (): unknown => fakeElement(),
        focus: vi.fn(),
    };
    return element;
}

const page = { elements: new Map<string, ReturnType<typeof fakeElement>>(), overlay: false, focused: true, active: null as unknown };
const element = (selector: string) => {
    if (!page.elements.has(selector)) page.elements.set(selector, fakeElement());
    return page.elements.get(selector)!;
};

vi.stubGlobal('Option', class {});
vi.stubGlobal('Node', { TEXT_NODE: 3 });
vi.stubGlobal('CSS', { escape: (text: string) => text });
vi.stubGlobal('document', {
    documentElement: { classList: { contains: () => false } },
    get activeElement() { return page.active; },
    hasFocus: () => page.focused,
    // no row menu is open; whether a dialog is, the test decides
    querySelector: (selector: string) => selector.startsWith('dialog[open]') ? (page.overlay ? {} : null)
        : selector === '.rl-menu[open]' ? null : element(selector),
    querySelectorAll: () => [],
    addEventListener: () => {},
});

function queued(title: string, queueIndex: number): Hermidata {
    const model = new HermidataModel(HermidataModel.from('Manga', 'Viewing', 'Ongoing'));
    model.id = title;
    model.title = title;
    model.SetReadingQueue({ readNext: false, priority: 3, queueIndex });
    return model.toJSON();
}

const stored: Record<string, Hermidata> = {};
const db = {
    getSettings: async () => ({ ExtensionBehaviour: { AutoReadingList: false } }),
    getAllHermidata: async () => structuredClone(stored),
    saveHermidata: vi.fn(),
} as unknown as dbAccess;

const otherPage = new BroadcastChannel('hermidata-changes');
const pause = () => new Promise(resolve => setTimeout(resolve, 900));
const shown = () => [...element('#up-next').children, ...element('#queue-list').children];

describe('reading list live refresh', () => {
    beforeEach(async () => {
        page.elements.clear();
        page.overlay = false;
        page.focused = true;
        page.active = null;
        for (const id of Object.keys(stored)) delete stored[id];
        stored.First = queued('First', 0);
        vi.mocked(resetCovers).mockClear();
        // a page of its own per test: an earlier one keeps drawing into the elements it was built with
        await new ReadingListController(db).init();
    });

    function addElsewhere() {
        stored.Second = queued('Second', 1);
        otherPage.postMessage('hermidata');
    }

    it('shows a title queued elsewhere', async () => {
        addElsewhere();
        await pause();
        expect(shown()).toEqual(['First', 'Second']);
    });

    it('keeps the loaded covers unless the stored images changed', async () => {
        vi.mocked(resetCovers).mockClear();
        addElsewhere();
        await pause();
        expect(resetCovers).not.toHaveBeenCalled();

        otherPage.postMessage('images');
        await pause();
        expect(resetCovers).toHaveBeenCalled();
    });

    it('waits while a dialog is open', async () => {
        page.overlay = true;
        addElsewhere();
        await pause();
        expect(shown()).toEqual(['First']);

        page.overlay = false;
        await pause();
        expect(shown()).toEqual(['First', 'Second']);
    });

    it('waits while a dropdown of the focused page is in use', async () => {
        page.active = { tagName: 'SELECT', dataset: {} };
        addElsewhere();
        await pause();
        expect(shown()).toEqual(['First']);

        page.focused = false;
        await pause();
        expect(shown()).toEqual(['First', 'Second']);
    });

    it('puts the keyboard focus back on the row it was on', async () => {
        page.active = { tagName: 'BUTTON', dataset: { handleFor: 'First' } };
        addElsewhere();
        await pause();
        expect(element('.rl-handle[data-handle-for="First"]').focus).toHaveBeenCalled();
    });
});
