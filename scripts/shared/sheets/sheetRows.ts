import type { InputArraySheetType } from "../types";
import { SHEET_FIRST_DATA_ROW } from "./sheetConfig";

// Which sheet row a save goes to, and whether it changes anything. Pure: the Sheets calls are in background/sheets.ts.

/** Where each field is in a row ( A = 0 ) */
export const SHEET_COLUMN = { title: 0, type: 1, chapter: 2, url: 3, readStatus: 4, date: 5, tags: 6, notes: 7, id: 8 } as const;

/** The title of the id column ( I1 ) */
export const ID_COLUMN_TITLE = 'ID';

/** A row as Sheets returns it: empty cells at the end are left out, numbers stay numbers */
export type SheetRow = readonly (string | number | boolean | undefined)[];

export interface SheetWriteOptions {
    /** The item's id before this save changed it ( a type change re-keys the item ) */
    previousId?: string;
    /** The values are context menu defaults: the type and id say nothing about which item it is, and the row keeps its own */
    valuesAreDefault?: boolean;
}

export type SheetWriteDecision =
    | { action: 'append'; row: InputArraySheetType }
    | { action: 'replace'; rowIndex: number; row: InputArraySheetType }
    | { action: 'skip' };

/** What a sheet row holds in this column, as text */
export function cellText(row: SheetRow, column: number): string {
    return String(row[column] ?? '').trim();
}

const sameTitle = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * The index in `rows` of the row this entry belongs to, or -1. In this order:
 * 1. the row with the entry's id
 * 2. the row with the entry's previous id ( its type changed )
 * 3. a row without an id ( written before the id column ), with the same title and type
 *
 * A context menu save has no real id or type: it takes the first row with the same title, one of the same type first.
 */
export function findSheetRow(rows: readonly SheetRow[], entry: InputArraySheetType, options: SheetWriteOptions = {}): number {
    const withId = (id: string | undefined) => id ? rows.findIndex(row => cellText(row, SHEET_COLUMN.id) === id) : -1;
    const title = entry[SHEET_COLUMN.title];
    const type = entry[SHEET_COLUMN.type];

    const byId = withId(entry[SHEET_COLUMN.id]);
    if (byId !== -1) return byId;
    if (options.previousId !== entry[SHEET_COLUMN.id]) {
        const byPreviousId = withId(options.previousId);
        if (byPreviousId !== -1) return byPreviousId;
    }

    const sameTitled = rows.flatMap((row, index) => sameTitle(cellText(row, SHEET_COLUMN.title), title) ? [index] : []);
    const ofSameType = (index: number) => cellText(rows[index], SHEET_COLUMN.type) === type;

    if (options.valuesAreDefault) return sameTitled.find(ofSameType) ?? sameTitled[0] ?? -1;
    // a row that has an id belongs to that item, even with this title ( a separate item, or the Novel of this Manga )
    return sameTitled.find(index => ofSameType(index) && !cellText(rows[index], SHEET_COLUMN.id)) ?? -1;
}

/** The fields a context menu save leaves as the row has them: its defaults are not picked for this item */
const KEPT_ON_DEFAULT_SAVE = [SHEET_COLUMN.type, SHEET_COLUMN.readStatus, SHEET_COLUMN.tags, SHEET_COLUMN.notes] as const;

function keepRowValues(entry: InputArraySheetType, existing: SheetRow): InputArraySheetType {
    const row = [...entry] as InputArraySheetType;
    for (const column of KEPT_ON_DEFAULT_SAVE) {
        if (cellText(existing, column)) (row as unknown[])[column] = existing[column];
    }
    row[SHEET_COLUMN.id] = cellText(existing, SHEET_COLUMN.id);
    return row;
}

/** Append the entry, overwrite its row when any cell differs ( a later date too ), or skip when the row already holds it */
export function decideSheetWrite(rows: readonly SheetRow[], entry: InputArraySheetType, options: SheetWriteOptions = {}): SheetWriteDecision {
    const index = findSheetRow(rows, entry, options);
    if (index === -1) return { action: 'append', row: entry };

    const existing = rows[index];
    const row = options.valuesAreDefault ? keepRowValues(entry, existing) : entry;
    const changed = row.some((value, column) => String(value ?? '').trim() !== cellText(existing, column));

    return changed ? { action: 'replace', rowIndex: index + SHEET_FIRST_DATA_ROW, row } : { action: 'skip' };
}
