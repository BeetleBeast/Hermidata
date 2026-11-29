import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Hermidata } from '../../scripts/shared/types';

const sheet = vi.hoisted(() => ({ written: [] as number[], finishers: [] as (() => void)[] }));

vi.mock('../../scripts/background/sheets', () => ({
    writeToSheet: vi.fn((hermidata: { GetChapter: () => number }) => {
        sheet.written.push(hermidata.GetChapter());
        return new Promise<void>(resolve => sheet.finishers.push(resolve));
    }),
}));
vi.mock('../../scripts/background/bookmarks', () => ({ updateCurrentBookmarkAndIcon: vi.fn(), writeToBookmarks: vi.fn() }));
vi.mock('../../scripts/background/altTitles', () => ({ scheduleAltTitleLookup: vi.fn(), storedKeyOf: vi.fn() }));
// what rssCache imports and this test does not use
vi.mock('../../scripts/shared/db/Storage', () => ({}));
vi.mock('../../scripts/rss/load', () => ({}));
vi.mock('../../scripts/shared/db/db', () => ({}));
vi.mock('../../scripts/background/rssNotify', () => ({}));
vi.mock('../../scripts/background/feedFetch', () => ({}));
vi.mock('../../scripts/background/parseXML', () => ({}));

import { saveNovelDirect } from '../../scripts/background/rssCache';
import { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';

const args = { allowedSendSHeet: true, allowedSendBookmark: false };

function atChapter(chapter: number): Hermidata {
    const hermidata = HermidataModel.from('Novel', 'Viewing', 'Ongoing');
    hermidata.id = 'solo-leveling';
    hermidata.SetChapter(chapter);
    return hermidata.toJSON();
}

/** Lets the save that is writing finish, then waits for the next one to start ( if any ) */
async function finishWrite(): Promise<void> {
    sheet.finishers.shift()?.();
    await new Promise(resolve => setTimeout(resolve, 0));
}

beforeEach(() => {
    sheet.written = [];
    sheet.finishers = [];
});

describe('saveNovelDirect while a save of the same item runs', () => {
    it('saves the newest data after the running save instead of dropping it', async () => {
        const first = saveNovelDirect(atChapter(5), args);
        const second = saveNovelDirect(atChapter(6), args);
        const third = saveNovelDirect(atChapter(7), args);

        await finishWrite();
        await finishWrite();

        await expect(Promise.all([first, second, third])).resolves.toEqual([true, true, true]);
        expect(sheet.written).toEqual([5, 7]);
    });

    it('starts right away when no save of that item runs', async () => {
        const save = saveNovelDirect(atChapter(8), args);
        await finishWrite();

        await expect(save).resolves.toBe(true);
        expect(sheet.written).toEqual([8]);
    });
});
