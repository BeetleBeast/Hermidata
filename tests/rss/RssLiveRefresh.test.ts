// The popup's RSS view shows what was saved elsewhere: redrawn when it is on screen, rebuilt on open when not.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Hermidata } from '../../scripts/shared/types';

const page = vi.hoisted(() => ({
    stored: {} as Record<string, unknown>,
    cache: null as Record<string, unknown> | null,
    builder: {
        makeFeedItem: vi.fn(async () => ({ cloneNode: () => 'items', appendChild: () => {} })),
        makeItemHeader: vi.fn(async () => 'header'),
        makeSortSection: vi.fn(async () => {}),
        attachEventListeners: vi.fn(async () => {}),
        makeSubscribeBtn: vi.fn(async () => {}),
        forgetSettings: vi.fn(),
    },
}));

vi.mock('../../scripts/rss/controller', () => ({ BuildRSSController: class { constructor() { return page.builder; } } }));
vi.mock('../../scripts/rss/load', () => ({ getHermidataWithRssFromBackground: vi.fn(async () => ({})), RSS_CHANGED_EVENT: 'x' }));
vi.mock('../../scripts/rss/build/feed', () => ({ refreshNotificationSection: vi.fn() }));
vi.mock('../../scripts/popup/core/Past', () => ({
    PastHermidata: {
        invalidateCache: () => { page.cache = null; },
        getAllHermidata: async () => page.cache ??= structuredClone(page.stored),
    },
}));
vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({ ext: { runtime: { sendMessage: vi.fn(async () => {}) } } }));

const elements = new Map<string, ReturnType<typeof fakeElement>>();
function fakeElement() {
    const element = {
        style: {} as Record<string, string>,
        scrollTop: 0,
        value: '',
        appended: [] as unknown[],
        appendChild: (node: unknown) => void element.appended.push(node),
        replaceChildren: vi.fn(() => void (element.appended = [])),
        querySelectorAll: () => [],
        dispatchEvent: vi.fn(),
    };
    return element;
}
const element = (selector: string) => {
    if (!elements.has(selector)) elements.set(selector, fakeElement());
    return elements.get(selector)!;
};
vi.stubGlobal('DocumentFragment', class {});
vi.stubGlobal('document', {
    querySelector: element,
    addEventListener: () => {},
    createDocumentFragment: () => {
        const fragment = { nodes: [] as unknown[], appendChild: (node: unknown) => void fragment.nodes.push(node), cloneNode: () => 'items' };
        return fragment;
    },
});

import { RSS } from '../../scripts/rss/main';
import { ext } from '../../scripts/shared/utils/BrowserCompat';

const item = (id: string) => ({ id }) as unknown as Hermidata;

describe('RSS view live refresh', () => {
    let held: Record<string, Hermidata>;
    let view: RSS;

    beforeEach(() => {
        vi.clearAllMocks();
        elements.clear();
        page.cache = null;
        page.stored = { kept: item('kept'), added: item('added') };
        held = { kept: item('kept'), removed: item('removed') };
        view = new RSS({} as never, held);
    });

    it('updates the items every part of the view holds on to', async () => {
        await view.refresh();
        expect(Object.keys(held)).toEqual(['kept', 'added']);
    });

    it('reads the settings again, for the tag colours of the rows', async () => {
        await view.refresh();
        expect(page.builder.forgetSettings).toHaveBeenCalled();
    });

    it('has the background rebuild its feed data', async () => {
        await view.refresh();
        expect(ext.runtime.sendMessage).toHaveBeenCalledWith({ type: 'INVALIDATE_RSS' });
    });

    it('leaves a closed view alone', async () => {
        element('.HDRss').style.display = 'none';
        await view.refresh();
        expect(page.builder.attachEventListeners).not.toHaveBeenCalled();
        expect(element('#All-RSS-entries').replaceChildren).not.toHaveBeenCalled();
    });

    it('redraws an open view where it was scrolled to', async () => {
        element('.HDRss').style.display = 'block';
        element('.HDRss').scrollTop = 240;

        await view.refresh();

        expect(element('#All-RSS-entries').appended).toHaveLength(2);
        expect(page.builder.makeSortSection).toHaveBeenCalled();
        expect(page.builder.attachEventListeners).toHaveBeenCalled();
        expect(element('.HDRss').scrollTop).toBe(240);
    });
});
