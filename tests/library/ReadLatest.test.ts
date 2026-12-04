// Overview "Read latest" opens the marker in use, not the newest RSS release.

import { beforeEach, describe, expect, it, vi } from 'vitest';

const createTab = vi.hoisted(() => vi.fn());
vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({ browserApi: undefined, ext: { tabs: { create: createTab } } }));

import { Detail } from '../../scripts/library/build/detail';
import { makeDefaultBookmark } from '../../scripts/shared/constants';
import { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';
import type { Feed, Settings } from '../../scripts/shared/types';

/** Two markers: the second one was used last. The feed has a newer release than both. */
function itemWithTwoMarkers(): HermidataModel {
    const item = HermidataModel.from('Manga', 'Viewing', 'Ongoing');
    item.SetUrl('https://example.com/solo/chapter-3');
    const second = { ...makeDefaultBookmark('Viewing', 10), id: 'reread', url: 'https://other.com/solo/chapter-10' };
    item.AddBookmark(second);

    const used = item.Copy();
    used.chapter = { ...structuredClone(item.chapter), bookmarkInUse: 'reread' };
    item.UpdateBookmark(used, 10);

    item.rss = [{ latestItem: { link: 'https://feed.example/solo/chapter-99', pubDate: '2026-01-01' } } as unknown as Feed];
    return item;
}

function clickReadLatest(item: HermidataModel) {
    let click: () => void = () => {};
    const button = { addEventListener: (_type: string, listener: () => void) => { click = listener; } };
    vi.stubGlobal('document', { getElementById: () => button, querySelector: () => null });
    vi.stubGlobal('navigator', { userAgent: 'Chrome', language: 'en-GB' });
    const page = new Detail({}, {} as Settings, item);
    Reflect.get(page, 'populateReadLatestChapterButton').call(page);
    click();
}

beforeEach(() => createTab.mockClear());

describe('Read latest', () => {
    it('opens the marker used last, not the RSS link', () => {
        clickReadLatest(itemWithTwoMarkers());

        expect(createTab).toHaveBeenCalledExactlyOnceWith({ url: 'https://other.com/solo/chapter-10' });
    });
});
