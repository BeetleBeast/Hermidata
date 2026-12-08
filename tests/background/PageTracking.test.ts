import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';

const library = vi.hoisted(() => ({ items: {} as Record<string, unknown> }));
vi.mock('../../scripts/shared/db/Storage', () => ({ getAllHermidata: async () => library.items }));

import { getPageTracking } from '../../scripts/background/fuzzy';

const SAVED_URL = 'https://example.com/read/solo-leveling/chapter-5';

function track(title: string, chapter: number, colour: string, url: string): void {
    const model = HermidataModel.from('Manga', 'Viewing', 'Ongoing');
    model.title = title;
    model.SetUrl(url);
    model.SetChapter(chapter);
    model.getBookmark().color = colour;
    library.items[title] = model.toJSON();
}

function tab(url: string, title: string): chrome.tabs.Tab {
    return { url, title } as chrome.tabs.Tab;
}

describe('getPageTracking', () => {
    beforeEach(() => {
        library.items = {};
        track('Solo Leveling', 5, '#aa3366', SAVED_URL);
    });

    it('counts the saved address as the tracked chapter, without needing a browser bookmark', async () => {
        const tracking = await getPageTracking(tab(SAVED_URL, 'Reader'));

        expect(tracking).toEqual({ state: 'chapter', colour: '#aa3366' });
    });

    it('recognises another chapter of a tracked title', async () => {
        const tracking = await getPageTracking(tab('https://example.com/read/solo-leveling/chapter-6', 'Solo Leveling - Chapter 6'));

        expect(tracking).toEqual({ state: 'title', colour: '#aa3366' });
    });

    it('counts the same chapter on another address as the tracked chapter', async () => {
        const tracking = await getPageTracking(tab('https://other.example.org/solo-leveling/chapter-5', 'Solo Leveling - Chapter 5'));

        expect(tracking).toEqual({ state: 'chapter', colour: '#aa3366' });
    });

    it('leaves an unrelated page untracked', async () => {
        const tracking = await getPageTracking(tab('https://example.com/news', 'Weather forecast for the weekend'));

        expect(tracking).toEqual({ state: 'untracked' });
    });

    it('does not match titles on pages outside the web', async () => {
        const tracking = await getPageTracking(tab('chrome://newtab/', 'Solo Leveling'));

        expect(tracking).toEqual({ state: 'untracked' });
    });

    it('sees a title that was added after the page was first checked', async () => {
        const page = tab('https://example.com/read/omniscient-reader/chapter-2', 'Omniscient Reader - Chapter 2');
        await getPageTracking(page);
        track('Omniscient Reader', 1, '#228844', 'https://example.com/read/omniscient-reader/chapter-1');

        expect(await getPageTracking(page)).toEqual({ state: 'title', colour: '#228844' });
    });
});
