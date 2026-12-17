// Linking every sheet row to its library item at once, and adding rows that match no item back to the library.

import { describe, expect, it } from 'vitest';
import { SheetLinks } from '../../scripts/shared/sheets/sheetLink';
import type { Hermidata, SheetRow, SheetUnlinkedRow } from '../../scripts/shared/types';
import { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';
import { generateHermidataHash, normalizeTag } from '../../scripts/shared/utils/StringOutput';

/** The id column is I */
const I = 8;

function item(id: string, title: string, novelType = 'Manga', extra: { altTitles?: string[]; url?: string } = {}): Hermidata {
    const model = new HermidataModel(HermidataModel.from(novelType, 'Viewing', 'Ongoing'));
    model.id = id;
    model.title = title;
    model.meta.altTitles = extra.altTitles ?? [];
    if (extra.url) model.SetUrl(extra.url);
    return model.toJSON();
}
const row = (title: string, type = 'Manga', id = '', url = 'https://x/ch-1'): SheetRow =>
    [title, type, 1, url, 'Viewing', '01/12/2026', '', '', id];

describe('SheetLinks.plan', () => {
    it('keeps rows that hold the id of a library item', () => {
        const plan = SheetLinks.plan([row('Solo Leveling', 'Manga', 'solo')], I, [item('solo', 'Solo Leveling')]);
        expect(plan).toEqual({ links: [], alreadyLinked: 1, unlinked: [], ambiguous: [], duplicates: [] });
    });

    it('gives a row without an id the id of the item with its title and type, by sheet row number', () => {
        const rows = [row('Other', 'Novel', 'other'), row('solo leveling ', 'manga')];
        const plan = SheetLinks.plan(rows, I, [item('other', 'Other', 'Novel'), item('solo', 'Solo Leveling')]);
        expect(plan.links).toEqual([{ rowIndex: 3, id: 'solo' }]);
        expect(plan.alreadyLinked).toBe(1);
    });

    it('matches by alt title', () => {
        const plan = SheetLinks.plan([row('Na Honjaman Level Up')], I, [item('solo', 'Solo Leveling', 'Manga', { altTitles: ['Na Honjaman Level Up'] })]);
        expect(plan.links).toEqual([{ rowIndex: 2, id: 'solo' }]);
    });

    it('matches a row again when it holds the id of a deleted item', () => {
        const plan = SheetLinks.plan([row('Solo Leveling', 'Manga', 'deleted-id')], I, [item('solo', 'Solo Leveling')]);
        expect(plan.links).toEqual([{ rowIndex: 2, id: 'solo' }]);
    });

    it('reads the id from the id column, wherever it is', () => {
        const rows: SheetRow[] = [[...row('Solo Leveling').slice(0, 8), 'my rating', 'solo']];
        expect(SheetLinks.plan(rows, 9, [item('solo', 'Solo Leveling')]).alreadyLinked).toBe(1);
    });

    it('lists the rows no item matches, with what is needed to add them back', () => {
        const rows: SheetRow[] = [['Lost', 'Novel', 12, 'https://x/lost-12', 'Finished', '30/11/2026', 'action, drama', 'a note', 'deleted-id']];
        expect(SheetLinks.plan(rows, I, []).unlinked).toEqual([{
            rowIndex: 2, title: 'Lost', type: 'Novel', chapter: 12, url: 'https://x/lost-12', readStatus: 'Finished',
            date: new Date(2026, 10, 30).toISOString(), tags: 'action, drama', notes: 'a note',
        }]);
    });

    it('reads a slash date that could be either way round in the order the other dates of the sheet show', () => {
        const dated = (title: string, date: string): SheetRow => [title, 'Novel', 1, 'https://x/1', 'Viewing', date, '', ''];
        const dayFirst = SheetLinks.plan([dated('A', '30/11/2026'), dated('B', '05/11/2026'), dated('C', '2026-07-27T13:57:08.466Z')], I, []);
        expect(dayFirst.unlinked.map(row => row.date)).toEqual([
            new Date(2026, 10, 30).toISOString(), new Date(2026, 10, 5).toISOString(), '2026-07-27T13:57:08.466Z',
        ]);
        const monthFirst = SheetLinks.plan([dated('A', '11/30/2026'), dated('B', '05/11/2026')], I, []);
        expect(monthFirst.unlinked[1].date).toBe(new Date(2026, 4, 11).toISOString());
    });

    it('leaves the date empty when the cell holds no date', () => {
        const rows: SheetRow[] = [['Lost', 'Novel', 1, 'https://x/1', 'Viewing', 'someday', '', '']];
        expect(SheetLinks.plan(rows, I, []).unlinked[0].date).toBe('');
    });

    it('skips empty rows', () => {
        expect(SheetLinks.plan([[], ['', '', '', '', '', '', '', '', '']], I, [])).toEqual({ links: [], alreadyLinked: 0, unlinked: [], ambiguous: [], duplicates: [] });
    });

    it('links a row of another type ( left from a type change ) to the only item with that title', () => {
        const plan = SheetLinks.plan([row('Solo Leveling', 'Novel')], I, [item('solo', 'Solo Leveling', 'Manga')]);
        expect(plan.links).toEqual([{ rowIndex: 2, id: 'solo' }]);
    });

    it('gives an item to the row of its own type first, even when a row of another type comes before it', () => {
        const plan = SheetLinks.plan([row('Solo Leveling', 'Novel'), row('Solo Leveling', 'Manga')], I, [item('solo', 'Solo Leveling', 'Manga')]);
        expect(plan.links).toEqual([{ rowIndex: 3, id: 'solo' }]);
        expect(plan.duplicates).toEqual([2]);
    });

    it('reports a second row of an item as a duplicate, whether it has the id or not', () => {
        const rows = [row('Solo Leveling', 'Manga', 'solo'), row('Solo Leveling', 'Manga', 'solo'), row('Solo Leveling')];
        const plan = SheetLinks.plan(rows, I, [item('solo', 'Solo Leveling')]);
        expect(plan.links).toEqual([]);
        expect(plan.duplicates).toEqual([3, 4]);
    });

    it('tells same-titled items of the same type apart by the row URL', () => {
        const items = [item('a', 'Solo Leveling', 'Manga', { url: 'https://a/ch-1' }), item('b', 'Solo Leveling', 'Manga', { url: 'https://b/ch-1' })];
        const plan = SheetLinks.plan([row('Solo Leveling', 'Manga', '', 'https://b/ch-1')], I, items);
        expect(plan.links).toEqual([{ rowIndex: 2, id: 'b' }]);
    });

    it('leaves a row alone when several items fit it and the URL does not tell them apart', () => {
        const plan = SheetLinks.plan([row('Solo Leveling')], I, [item('a', 'Solo Leveling'), item('b', 'Solo Leveling')]);
        expect(plan.links).toEqual([]);
        expect(plan.ambiguous).toEqual([2]);
    });

    it('lets the second of two same-titled rows take the second item', () => {
        const items = [item('a', 'Solo Leveling', 'Manga', { url: 'https://a/ch-1' }), item('b', 'Solo Leveling', 'Manga', { url: 'https://b/ch-1' })];
        const rows = [row('Solo Leveling', 'Manga', 'a'), row('Solo Leveling', 'Manga', '', 'https://elsewhere')];
        expect(SheetLinks.plan(rows, I, items).links).toEqual([{ rowIndex: 3, id: 'b' }]);
    });
});

describe('SheetLinks.parseDate', () => {
    /** Local midnight, as the sheet's day is the user's day */
    const day = (year: number, month: number, date: number) => new Date(year, month - 1, date).toISOString();

    it('reads slashes by the part above 12, else in the order it is given', () => {
        expect(SheetLinks.parseDate('30/11/2026', false)).toBe(day(2026, 11, 30));
        expect(SheetLinks.parseDate('11/30/2026', true)).toBe(day(2026, 11, 30));
        expect(SheetLinks.parseDate('05/11/2026', true)).toBe(day(2026, 11, 5));
        expect(SheetLinks.parseDate('05/11/2026', false)).toBe(day(2026, 5, 11));
    });

    it('reads an ISO day or time', () => {
        expect(SheetLinks.parseDate('2026-12-05')).toBe(day(2026, 12, 5));
        expect(SheetLinks.parseDate('2026-07-27T13:57:08.466Z')).toBe('2026-07-27T13:57:08.466Z');
    });

    it('reads day-month-year with dashes or dots, also when the day is 12 or less', () => {
        expect(SheetLinks.parseDate('15-12-2026', false)).toBe(day(2026, 12, 15));
        expect(SheetLinks.parseDate('05-12-2026', false)).toBe(day(2026, 12, 5));
        expect(SheetLinks.parseDate('5-1-2026', false)).toBe(day(2026, 1, 5));
        expect(SheetLinks.parseDate('05.12.2026', false)).toBe(day(2026, 12, 5));
    });

    it('reads a date typed in Sheets, which comes back as its serial day', () => {
        expect(SheetLinks.parseDate('46006')).toBe(day(2025, 12, 15));
        expect(SheetLinks.parseDate('46006.5')).toBe(day(2025, 12, 15));
    });

    it('is null for a cell that holds no real date', () => {
        for (const text of ['', 'yesterday', '31-02-2026', '2026-13-01', '15-12-26', '0']) expect(SheetLinks.parseDate(text)).toBeNull();
    });
});

describe('SheetLinks.slashDatesDayFirst', () => {
    const dates = (...values: string[]): SheetRow[] => values.map(date => ['T', 'Novel', 1, '', '', date]);

    it('is told by a slash date with a part above 12', () => {
        expect(SheetLinks.slashDatesDayFirst(dates('05/11/2026', '30/11/2026'))).toBe(true);
        expect(SheetLinks.slashDatesDayFirst(dates('05/11/2026', '11/30/2026'))).toBe(false);
    });

    it('is undefined when no date tells, or the sheet has both orders', () => {
        expect(SheetLinks.slashDatesDayFirst(dates('05/11/2026', '2026-07-27T13:57:08.466Z', '30-11-2026'))).toBeUndefined();
        expect(SheetLinks.slashDatesDayFirst(dates('30/11/2026', '11/30/2026'))).toBeUndefined();
    });
});

describe('SheetLinks.itemFromRow', () => {
    const lost: SheetUnlinkedRow = {
        rowIndex: 7, title: 'Lost Novel', type: 'Novel', chapter: 12, url: 'https://www.example.com/lost/12',
        readStatus: 'Finished', date: new Date(2026, 11, 5).toISOString(), tags: 'Action, drama, action', notes: 'a note',
    };

    it('is the item a save of that row would make, under the same id', () => {
        const restored = new HermidataModel(SheetLinks.itemFromRow(lost));
        expect(restored.id).toBe(generateHermidataHash('Lost Novel', 'Novel', lost.url, false));
        expect(restored.title).toBe('Lost Novel');
        expect(restored.novelType).toBe('Novel');
        expect(restored.GetChapter()).toBe(12);
        expect(restored.chapter.latest).toBe(12);
        expect(restored.GetUrl()).toBe(lost.url);
        expect(restored.GetReadStatus()).toBe('Finished');
        expect(restored.source).toBe('example.com');
        expect(restored.meta.tags).toEqual([...new Set(['Action', 'drama', 'action'].map(normalizeTag))]);
        expect(restored.meta.notes).toBe('a note');
        expect(restored.import).toBe('Sheet');
    });

    it('takes the row date as its added date and its marker dates, with the chapter in its history', () => {
        const restored = SheetLinks.itemFromRow(lost);
        const marker = restored.chapter.bookmarks[restored.chapter.bookmarkInUse];
        const date = new Date(2026, 11, 5).toISOString();
        expect(restored.meta.added).toBe(date);
        expect([marker.createdAt, marker.updatedAt, marker.lastUsedAt]).toEqual([date, date, date]);
        expect(marker.history).toEqual([{ chapter: 12, at: date }]);
    });

    it('keeps today as its dates when the row date cannot be read', () => {
        const before = Date.now();
        const restored = SheetLinks.itemFromRow({ ...lost, date: '' });
        expect(new Date(restored.meta.added).getTime()).toBeGreaterThanOrEqual(before - 1000);
        expect(restored.chapter.bookmarks[restored.chapter.bookmarkInUse].history).toEqual([]);
    });

    it('takes a default type and status for empty cells, and no source for a cell that is not a URL', () => {
        const restored = SheetLinks.itemFromRow({ ...lost, type: '', readStatus: '', url: 'not a url', tags: '' });
        expect(restored.novelType).toBe('Manga');
        expect(restored.source).toBe('');
        expect(restored.meta.tags).toEqual([]);
    });
});
