// Which sheet row a save goes to: by id first, so same-titled items ( a Novel and its Manga, a separate item ) keep their own rows.

import { describe, expect, it } from 'vitest';
import { decideSheetWrite, findIdColumn, findSheetRow } from '../../scripts/shared/sheets/sheetRows';
import type { InputArraySheetType, SheetRow } from '../../scripts/shared/types';

const row = (changes: Partial<Record<number, string | number>> = {}): InputArraySheetType => {
    const base: InputArraySheetType = ['Solo Leveling', 'Manga', 5, 'https://x/ch-5', 'Viewing', '01/12/2026', 'action', 'note', 'manga-id'];
    for (const [column, value] of Object.entries(changes)) (base as unknown[])[Number(column)] = value;
    return base;
};
const TITLE = 0, TYPE = 1, CHAPTER = 2, STATUS = 4, DATE = 5, TAGS = 6, ID = 8;
/** The id column when it is column I */
const I = 8;
const HEADER = ['Title', 'Type', 'Chapter', 'URL', 'Status', 'Date', 'Tags', 'Notes'];

describe('findIdColumn', () => {
    it('is the column titled Hermidata ID, wherever it is from I on', () => {
        expect(findIdColumn([...HEADER, 'Hermidata ID'], [])).toEqual({ column: 8, isNew: false });
        expect(findIdColumn([...HEADER, 'Rating', '', 'hermidata id '], [])).toEqual({ column: 10, isNew: false });
    });

    it('takes column I in a sheet without one', () => {
        expect(findIdColumn(HEADER, [row().slice(0, 8)])).toEqual({ column: 8, isNew: true });
        expect(findIdColumn([], [])).toEqual({ column: 8, isNew: true });
    });

    it('leaves a column of the user\'s own alone, titled or not', () => {
        expect(findIdColumn([...HEADER, 'Rating'], [])).toEqual({ column: 9, isNew: true });
        expect(findIdColumn(HEADER, [[...row().slice(0, 8), '', 'my note']])).toEqual({ column: 8, isNew: true });
        expect(findIdColumn(HEADER, [[...row().slice(0, 8), 4]])).toEqual({ column: 9, isNew: true });
    });

    it('does not take a column of the user\'s own titled just "ID"', () => {
        expect(findIdColumn([...HEADER, 'ID'], [[...row().slice(0, 8), 1]])).toEqual({ column: 9, isNew: true });
    });
});

describe('findSheetRow', () => {
    it('finds the row with the same id', () => {
        const rows = [row({ [ID]: 'other' }), row()];
        expect(findSheetRow(rows, row(), I)).toEqual({ index: 1, by: 'id' });
    });

    it('reads the id from the id column, wherever it is', () => {
        const rows: SheetRow[] = [[...row().slice(0, 8), '', '', 'other'], [...row().slice(0, 8), 4, '', 'manga-id']];
        expect(findSheetRow(rows, row(), 10)).toEqual({ index: 1, by: 'id' });
    });

    it('leaves the Novel of the same title alone when saving the Manga', () => {
        const rows = [row({ [TYPE]: 'Novel', [ID]: 'novel-id' })];
        expect(findSheetRow(rows, row(), I)).toBeNull();
    });

    it('leaves a separate item of the same title and type alone', () => {
        const rows = [row({ [ID]: 'separate-id' })];
        expect(findSheetRow(rows, row(), I)).toBeNull();
    });

    it('finds the row under the previous id after a type change', () => {
        const rows = [row({ [TYPE]: 'Novel', [ID]: 'novel-id' })];
        expect(findSheetRow(rows, row(), I, { previousId: 'novel-id' })).toEqual({ index: 0, by: 'previousId' });
    });

    it('takes an old row without an id when the title and type match', () => {
        const rows: SheetRow[] = [row({ [TYPE]: 'Novel' }).slice(0, 8), row().slice(0, 8)];
        expect(findSheetRow(rows, row(), I)).toEqual({ index: 1, by: 'title' });
    });

    it('matches the title and type of an old row case-insensitively', () => {
        const rows: SheetRow[] = [row({ [TITLE]: 'SOLO LEVELING ', [TYPE]: 'manga' }).slice(0, 8)];
        expect(findSheetRow(rows, row(), I)).toEqual({ index: 0, by: 'title' });
    });

    it('takes a same-titled row of the same type first on a context menu save, whatever its id', () => {
        const rows = [row({ [TYPE]: 'Novel', [ID]: 'novel-id' }), row()];
        expect(findSheetRow(rows, row({ [ID]: '' }), I, { valuesAreDefault: true })).toEqual({ index: 1, by: 'title' });
    });

    it('falls back to any same-titled row on a context menu save', () => {
        const rows = [row({ [TYPE]: 'Novel', [ID]: 'novel-id' })];
        expect(findSheetRow(rows, row({ [ID]: '' }), I, { valuesAreDefault: true })).toEqual({ index: 0, by: 'title' });
    });
});

describe('decideSheetWrite', () => {
    it('appends when no row matches', () => {
        expect(decideSheetWrite([], row(), I)).toEqual({ action: 'append', row: row() });
    });

    it('skips when the row already holds the entry', () => {
        expect(decideSheetWrite([row()], row(), I)).toEqual({ action: 'skip' });
    });

    it('overwrites the row on a later day with the same chapter', () => {
        const decision = decideSheetWrite([row()], row({ [DATE]: '15/12/2026' }), I);
        expect(decision).toEqual({ action: 'replace', rowIndex: 2, row: row({ [DATE]: '15/12/2026' }) });
    });

    it('overwrites the row when only the type changed', () => {
        expect(decideSheetWrite([row({ [TYPE]: 'Novel' })], row(), I)).toMatchObject({ action: 'replace' });
    });

    it('overwrites the row when only the tags changed', () => {
        expect(decideSheetWrite([row()], row({ [TAGS]: 'action, fantasy' }), I)).toMatchObject({ action: 'replace' });
    });

    it('fills in the id of an old row', () => {
        const decision = decideSheetWrite([row().slice(0, 8)], row(), I);
        expect(decision).toMatchObject({ action: 'replace', rowIndex: 2, row: row() });
    });

    it('writes the new id into the row found under the previous id', () => {
        const decision = decideSheetWrite([row({ [TYPE]: 'Novel', [ID]: 'novel-id' })], row(), I, { previousId: 'novel-id' });
        expect(decision).toMatchObject({ action: 'replace', row: row() });
    });

    it('points at the sheet row number, below the title row', () => {
        const rows = [row({ [ID]: 'a' }), row({ [ID]: 'b' }), row({ [CHAPTER]: 4 })];
        expect(decideSheetWrite(rows, row(), I)).toMatchObject({ action: 'replace', rowIndex: 4 });
    });

    describe('with the id column after a column of the user\'s own', () => {
        const ID_COLUMN = 10;
        const userRow: SheetRow = [...row({ [CHAPTER]: 4 }).slice(0, 8), 'my rating', 'my note', 'manga-id'];

        it('writes nulls between H and the id column, so the user\'s cells stay as they are', () => {
            expect(decideSheetWrite([userRow], row(), ID_COLUMN)).toEqual({
                action: 'replace', rowIndex: 2, row: [...row().slice(0, 8), null, null, 'manga-id'],
            });
        });

        it('appends the same way', () => {
            expect(decideSheetWrite([], row(), ID_COLUMN)).toEqual({ action: 'append', row: [...row().slice(0, 8), null, null, 'manga-id'] });
        });

        it('compares the id in the id column, not the user\'s cells', () => {
            expect(decideSheetWrite([[...row().slice(0, 8), 'my rating', 'my note', 'manga-id']], row(), ID_COLUMN)).toEqual({ action: 'skip' });
        });
    });

    describe('a row under the item\'s id that holds another item', () => {
        it('is not written when the item is on another row: the ids no longer line up with the rows', () => {
            // A to H sorted without the id column: the Solo Leveling id sits next to Omniscient Reader
            const rows = [row({ [TITLE]: 'Omniscient Reader' }), row({ [ID]: 'reader-id' })];
            expect(decideSheetWrite(rows, row(), I)).toEqual({ action: 'outOfLine', rowIndex: 2, rowTitle: 'Omniscient Reader' });
        });

        it('is not written when the item of this type is on another row', () => {
            const rows = [row({ [TYPE]: 'Novel' }), row({ [ID]: 'novel-id' })];
            expect(decideSheetWrite(rows, row(), I)).toMatchObject({ action: 'outOfLine', rowIndex: 2 });
        });

        it('is not written after a type change either', () => {
            const rows = [row({ [TITLE]: 'Omniscient Reader', [TYPE]: 'Novel', [ID]: 'novel-id' }), row({ [TYPE]: 'Novel', [ID]: 'reader-id' })];
            expect(decideSheetWrite(rows, row(), I, { previousId: 'novel-id' })).toMatchObject({ action: 'outOfLine', rowIndex: 2 });
        });

        it('is the item renamed when no other row has its title, and is overwritten', () => {
            const rows = [row({ [TITLE]: 'Solo Levelling' }), row({ [TITLE]: 'Omniscient Reader', [ID]: 'reader-id' })];
            expect(decideSheetWrite(rows, row(), I)).toEqual({ action: 'replace', rowIndex: 2, row: row() });
        });
    });

    describe('a context menu save', () => {
        const defaults = row({ [TYPE]: 'Novel', [STATUS]: 'Planned', [TAGS]: '', [ID]: '' });

        it('keeps the row type, read status, tags, notes and id', () => {
            const decision = decideSheetWrite([row({ [CHAPTER]: 4 })], [...defaults] as InputArraySheetType, I, { valuesAreDefault: true });
            expect(decision).toEqual({ action: 'replace', rowIndex: 2, row: row() });
        });

        it('keeps the id from the id column, wherever it is', () => {
            const existing: SheetRow = [...row({ [CHAPTER]: 4 }).slice(0, 8), 'my rating', 'manga-id'];
            const decision = decideSheetWrite([existing], [...defaults] as InputArraySheetType, 9, { valuesAreDefault: true });
            expect(decision).toEqual({ action: 'replace', rowIndex: 2, row: [...row().slice(0, 8), null, 'manga-id'] });
        });

        it('changes nothing when only its defaults differ', () => {
            expect(decideSheetWrite([row()], defaults, I, { valuesAreDefault: true })).toEqual({ action: 'skip' });
        });
    });
});
