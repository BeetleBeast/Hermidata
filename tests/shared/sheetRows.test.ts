// Which sheet row a save goes to: by id first, so same-titled items ( a Novel and its Manga, a separate item ) keep their own rows.

import { describe, expect, it } from 'vitest';
import { decideSheetWrite, findSheetRow, type SheetRow } from '../../scripts/shared/sheets/sheetRows';
import type { InputArraySheetType } from '../../scripts/shared/types';

const row = (changes: Partial<Record<number, string | number>> = {}): InputArraySheetType => {
    const base: InputArraySheetType = ['Solo Leveling', 'Manga', 5, 'https://x/ch-5', 'Viewing', '01/12/2026', 'action', 'note', 'manga-id'];
    for (const [column, value] of Object.entries(changes)) (base as unknown[])[Number(column)] = value;
    return base;
};
const TYPE = 1, CHAPTER = 2, STATUS = 4, DATE = 5, TAGS = 6, ID = 8;

describe('findSheetRow', () => {
    it('finds the row with the same id', () => {
        const rows = [row({ [ID]: 'other' }), row()];
        expect(findSheetRow(rows, row())).toBe(1);
    });

    it('leaves the Novel of the same title alone when saving the Manga', () => {
        const rows = [row({ [TYPE]: 'Novel', [ID]: 'novel-id' })];
        expect(findSheetRow(rows, row())).toBe(-1);
    });

    it('leaves a separate item of the same title and type alone', () => {
        const rows = [row({ [ID]: 'separate-id' })];
        expect(findSheetRow(rows, row())).toBe(-1);
    });

    it('finds the row under the previous id after a type change', () => {
        const rows = [row({ [TYPE]: 'Novel', [ID]: 'novel-id' })];
        expect(findSheetRow(rows, row(), { previousId: 'novel-id' })).toBe(0);
    });

    it('takes an old row without an id when the title and type match', () => {
        const rows: SheetRow[] = [row({ [TYPE]: 'Novel' }).slice(0, 8), row().slice(0, 8)];
        expect(findSheetRow(rows, row())).toBe(1);
    });

    it('matches the title case-insensitively', () => {
        const rows: SheetRow[] = [row().slice(0, 8).map((cell, column) => column === 0 ? 'SOLO LEVELING ' : cell)];
        expect(findSheetRow(rows, row())).toBe(0);
    });

    it('takes a same-titled row of the same type first on a context menu save, whatever its id', () => {
        const rows = [row({ [TYPE]: 'Novel', [ID]: 'novel-id' }), row()];
        expect(findSheetRow(rows, row({ [ID]: '' }), { valuesAreDefault: true })).toBe(1);
    });

    it('falls back to any same-titled row on a context menu save', () => {
        const rows = [row({ [TYPE]: 'Novel', [ID]: 'novel-id' })];
        expect(findSheetRow(rows, row({ [ID]: '' }), { valuesAreDefault: true })).toBe(0);
    });
});

describe('decideSheetWrite', () => {
    it('appends when no row matches', () => {
        expect(decideSheetWrite([], row())).toEqual({ action: 'append', row: row() });
    });

    it('skips when the row already holds the entry', () => {
        expect(decideSheetWrite([row()], row())).toEqual({ action: 'skip' });
    });

    it('overwrites the row on a later day with the same chapter', () => {
        const decision = decideSheetWrite([row()], row({ [DATE]: '15/12/2026' }));
        expect(decision).toEqual({ action: 'replace', rowIndex: 2, row: row({ [DATE]: '15/12/2026' }) });
    });

    it('overwrites the row when only the type changed', () => {
        expect(decideSheetWrite([row({ [TYPE]: 'Novel' })], row())).toMatchObject({ action: 'replace' });
    });

    it('overwrites the row when only the tags changed', () => {
        expect(decideSheetWrite([row()], row({ [TAGS]: 'action, fantasy' }))).toMatchObject({ action: 'replace' });
    });

    it('fills in the id of an old row', () => {
        const decision = decideSheetWrite([row().slice(0, 8)], row());
        expect(decision).toMatchObject({ action: 'replace', rowIndex: 2, row: row() });
    });

    it('writes the new id into the row found under the previous id', () => {
        const decision = decideSheetWrite([row({ [TYPE]: 'Novel', [ID]: 'novel-id' })], row(), { previousId: 'novel-id' });
        expect(decision).toMatchObject({ action: 'replace', row: row() });
    });

    it('points at the sheet row number, below the title row', () => {
        const rows = [row({ [ID]: 'a' }), row({ [ID]: 'b' }), row({ [CHAPTER]: 4 })];
        expect(decideSheetWrite(rows, row())).toMatchObject({ action: 'replace', rowIndex: 4 });
    });

    describe('a context menu save', () => {
        const defaults = row({ [TYPE]: 'Novel', [STATUS]: 'Planned', [TAGS]: '', [ID]: '' });

        it('keeps the row type, read status, tags, notes and id', () => {
            const decision = decideSheetWrite([row({ [CHAPTER]: 4 })], [...defaults] as InputArraySheetType, { valuesAreDefault: true });
            expect(decision).toEqual({ action: 'replace', rowIndex: 2, row: row() });
        });

        it('changes nothing when only its defaults differ', () => {
            expect(decideSheetWrite([row()], defaults, { valuesAreDefault: true })).toEqual({ action: 'skip' });
        });
    });
});
