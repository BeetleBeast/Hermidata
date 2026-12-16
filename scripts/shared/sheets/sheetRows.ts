import type { InputArraySheetType, SheetIdColumn, SheetRow, SheetRowMatch, SheetValues, SheetWriteDecision, SheetWriteOptions } from "../types";
import { SHEET_FIRST_DATA_ROW } from "./sheetConfig";

// Which sheet row a save goes to, and whether it changes anything. Pure: the Sheets calls are in background/sheets.ts.

/**
 * Where each field is in an entry ( A = 0 ). The first eight are the columns A to H; the id goes in the column
 * titled ID_COLUMN_TITLE, which is I or the first free column after it.
 */
export const SHEET_COLUMN = { title: 0, type: 1, chapter: 2, url: 3, readStatus: 4, date: 5, tags: 6, notes: 7, id: 8 } as const;

/** The title of the id column, in row 1. Distinct, so a column of the user's own ( e.g. "ID" ) is never taken for it */
export const ID_COLUMN_TITLE = 'Hermidata ID';

/** What a sheet row holds in this column, as text */
export function cellText(row: SheetRow, column: number): string {
    return String(row[column] ?? '').trim();
}

/** Whether two cells hold the same text, ignoring case and surrounding spaces */
export const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * The column with the item ids: the one titled ID_COLUMN_TITLE, at I or after it. Without one, the first column from I on
 * that holds nothing at all, so a column the user filled stays theirs.
 */
export function findIdColumn(header: SheetRow, rows: readonly SheetRow[]): SheetIdColumn {
    const titled = header.findIndex((_, column) => column >= SHEET_COLUMN.id && sameText(cellText(header, column), ID_COLUMN_TITLE));
    if (titled !== -1) return { column: titled, isNew: false };

    let column = SHEET_COLUMN.id;
    while (cellText(header, column) || rows.some(row => cellText(row, column))) column++;
    return { column, isNew: true };
}

/**
 * The row this entry belongs to, or null. In this order:
 * 1. the row with the entry's id
 * 2. the row with the entry's previous id ( its type changed )
 * 3. a row without an id ( written before the id column ), with the same title and type
 *
 * A context menu save has no real id or type: it takes the first row with the same title, one of the same type first.
 */
export function findSheetRow(rows: readonly SheetRow[], entry: InputArraySheetType, idColumn: number, options: SheetWriteOptions = {}): SheetRowMatch | null {
    const withId = (id: string | undefined, by: SheetRowMatch['by']): SheetRowMatch | null => {
        const index = id ? rows.findIndex(row => cellText(row, idColumn) === id) : -1;
        return index === -1 ? null : { index, by };
    };
    const byId = withId(entry[SHEET_COLUMN.id], 'id') ?? withId(options.previousId, 'previousId');
    if (byId) return byId;

    const title = entry[SHEET_COLUMN.title];
    const type = entry[SHEET_COLUMN.type];
    const sameTitled = rows.flatMap((row, index) => sameText(cellText(row, SHEET_COLUMN.title), title) ? [index] : []);
    const ofSameType = (index: number) => sameText(cellText(rows[index], SHEET_COLUMN.type), type);

    // a row that has an id belongs to that item, even with this title ( a separate item, or the Novel of this Manga )
    const index = options.valuesAreDefault
        ? sameTitled.find(ofSameType) ?? sameTitled[0]
        : sameTitled.find(index => ofSameType(index) && !cellText(rows[index], idColumn));
    return index === undefined ? null : { index, by: 'title' };
}

/**
 * Whether the row found by id holds another item: not the entry's title ( and, found by its current id, its type ), while
 * another row has them. The ids then no longer line up with the rows, e.g. after sorting A to H without the id column.
 * A row with only another title is the item renamed, in Hermidata or in the sheet, and stays its row.
 */
function isOutOfLine(rows: readonly SheetRow[], entry: InputArraySheetType, match: SheetRowMatch): boolean {
    if (match.by === 'title') return false;
    const holdsEntry = (row: SheetRow) => sameText(cellText(row, SHEET_COLUMN.title), entry[SHEET_COLUMN.title])
        // a type change gave the item its new id, so the row under the previous id has the old type
        && (match.by === 'previousId' || sameText(cellText(row, SHEET_COLUMN.type), entry[SHEET_COLUMN.type]));

    return !holdsEntry(rows[match.index]) && rows.some((row, index) => index !== match.index && holdsEntry(row));
}

/** Where an entry field is in the sheet */
const sheetColumnOf = (field: number, idColumn: number) => field === SHEET_COLUMN.id ? idColumn : field;

/** The entry as a row from column A to the id column; the cells in between are null, which Sheets leaves as they are */
function toSheetValues(entry: InputArraySheetType, idColumn: number): SheetValues {
    const gap: null[] = Array(idColumn - SHEET_COLUMN.id).fill(null);
    return [...entry.slice(0, SHEET_COLUMN.id), ...gap, entry[SHEET_COLUMN.id]];
}

/** The fields a context menu save leaves as the row has them: its defaults are not picked for this item */
const KEPT_ON_DEFAULT_SAVE = [SHEET_COLUMN.type, SHEET_COLUMN.readStatus, SHEET_COLUMN.tags, SHEET_COLUMN.notes] as const;

function keepRowValues(entry: InputArraySheetType, existing: SheetRow, idColumn: number): InputArraySheetType {
    const row = [...entry] as InputArraySheetType;
    for (const column of KEPT_ON_DEFAULT_SAVE) {
        if (cellText(existing, column)) (row as unknown[])[column] = existing[column];
    }
    row[SHEET_COLUMN.id] = cellText(existing, idColumn);
    return row;
}

/**
 * Append the entry, overwrite its row when any cell differs ( a later date too ), or skip when the row already holds it.
 * A row found by id that holds another item is not written: see isOutOfLine.
 */
export function decideSheetWrite(rows: readonly SheetRow[], entry: InputArraySheetType, idColumn: number, options: SheetWriteOptions = {}): SheetWriteDecision {
    const match = findSheetRow(rows, entry, idColumn, options);
    if (!match) return { action: 'append', row: toSheetValues(entry, idColumn) };

    const existing = rows[match.index];
    const rowIndex = match.index + SHEET_FIRST_DATA_ROW;
    if (isOutOfLine(rows, entry, match)) return { action: 'outOfLine', rowIndex, rowTitle: cellText(existing, SHEET_COLUMN.title) };

    const row = options.valuesAreDefault ? keepRowValues(entry, existing, idColumn) : entry;
    const changed = row.some((value, field) => String(value ?? '').trim() !== cellText(existing, sheetColumnOf(field, idColumn)));

    return changed ? { action: 'replace', rowIndex, row: toSheetValues(row, idColumn) } : { action: 'skip' };
}
