import type { InputArraySheetType, SheetIdColumn, SheetRow, SheetRowMatch, SheetValues, SheetWriteDecision, SheetWriteOptions } from "../types";
import { SHEET_FIRST_DATA_ROW } from "./sheetConfig";

/** Which sheet row a save goes to, and whether it changes anything. Pure: the Sheets calls are in background/sheets.ts. */
export class SheetRows {
    /**
     * Where each field is in an entry ( A = 0 ). The first eight are the columns A to H; the id goes in the column
     * titled ID_COLUMN_TITLE, which is I or the first free column after it.
     */
    public static readonly COLUMN = { title: 0, type: 1, chapter: 2, url: 3, readStatus: 4, date: 5, tags: 6, notes: 7, id: 8 } as const;

    /** The title of the id column, in row 1. Distinct, so a column of the user's own ( e.g. "ID" ) is never taken for it */
    public static readonly ID_COLUMN_TITLE = 'Hermidata ID';

    /** What a sheet row holds in this column, as text */
    public static cellText(row: SheetRow, column: number): string {
        return String(row[column] ?? '').trim();
    }

    /** Whether two cells hold the same text, ignoring case and surrounding spaces */
    public static sameText(a: string, b: string): boolean {
        return a.trim().toLowerCase() === b.trim().toLowerCase();
    }

    /**
     * The column with the item ids: the one titled ID_COLUMN_TITLE, at I or after it. Without one, the first column from I on
     * that holds nothing at all, so a column the user filled stays theirs.
     */
    public static findIdColumn(header: SheetRow, rows: readonly SheetRow[]): SheetIdColumn {
        const titled = header.findIndex((_, column) => column >= this.COLUMN.id && this.sameText(this.cellText(header, column), this.ID_COLUMN_TITLE));
        if (titled !== -1) return { column: titled, isNew: false };

        let column = this.COLUMN.id;
        while (this.cellText(header, column) || rows.some(row => this.cellText(row, column))) column++;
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
    public static findRow(rows: readonly SheetRow[], entry: InputArraySheetType, idColumn: number, options: SheetWriteOptions = {}): SheetRowMatch | null {
        const withId = (id: string | undefined, by: SheetRowMatch['by']): SheetRowMatch | null => {
            const index = id ? rows.findIndex(row => this.cellText(row, idColumn) === id) : -1;
            return index === -1 ? null : { index, by };
        };
        const byId = withId(entry[this.COLUMN.id], 'id') ?? withId(options.previousId, 'previousId');
        if (byId) return byId;

        const title = entry[this.COLUMN.title];
        const type = entry[this.COLUMN.type];
        const sameTitled = rows.flatMap((row, index) => this.sameText(this.cellText(row, this.COLUMN.title), title) ? [index] : []);
        const ofSameType = (index: number) => this.sameText(this.cellText(rows[index], this.COLUMN.type), type);

        // a row that has an id belongs to that item, even with this title ( a separate item, or the Novel of this Manga )
        const index = options.valuesAreDefault
            ? sameTitled.find(ofSameType) ?? sameTitled[0]
            : sameTitled.find(index => ofSameType(index) && !this.cellText(rows[index], idColumn));
        return index === undefined ? null : { index, by: 'title' };
    }

    /**
     * Whether the row found by id holds another item: not the entry's title ( and, found by its current id, its type ), while
     * another row has them. The ids then no longer line up with the rows, e.g. after sorting A to H without the id column.
     * A row with only another title is the item renamed, in Hermidata or in the sheet, and stays its row.
     */
    private static isOutOfLine(rows: readonly SheetRow[], entry: InputArraySheetType, match: SheetRowMatch): boolean {
        if (match.by === 'title') return false;
        const holdsEntry = (row: SheetRow) => this.sameText(this.cellText(row, this.COLUMN.title), entry[this.COLUMN.title])
            // a type change gave the item its new id, so the row under the previous id has the old type
            && (match.by === 'previousId' || this.sameText(this.cellText(row, this.COLUMN.type), entry[this.COLUMN.type]));

        return !holdsEntry(rows[match.index]) && rows.some((row, index) => index !== match.index && holdsEntry(row));
    }

    /** Where an entry field is in the sheet */
    private static sheetColumnOf(field: number, idColumn: number): number {
        return field === this.COLUMN.id ? idColumn : field;
    }

    /** The entry as a row from column A to the id column; the cells in between are null, which Sheets leaves as they are */
    private static toSheetValues(entry: InputArraySheetType, idColumn: number): SheetValues {
        const gap: null[] = Array(idColumn - this.COLUMN.id).fill(null);
        return [...entry.slice(0, this.COLUMN.id), ...gap, entry[this.COLUMN.id]];
    }

    /** The fields a context menu save leaves as the row has them: its defaults are not picked for this item */
    private static readonly KEPT_ON_DEFAULT_SAVE = [this.COLUMN.type, this.COLUMN.readStatus, this.COLUMN.tags, this.COLUMN.notes] as const;

    private static keepRowValues(entry: InputArraySheetType, existing: SheetRow, idColumn: number): InputArraySheetType {
        const row = [...entry] as InputArraySheetType;
        for (const column of this.KEPT_ON_DEFAULT_SAVE) {
            if (this.cellText(existing, column)) (row as unknown[])[column] = existing[column];
        }
        row[this.COLUMN.id] = this.cellText(existing, idColumn);
        return row;
    }

    /**
     * Append the entry, overwrite its row when any cell differs ( a later date too ), or skip when the row already holds it.
     * A row found by id that holds another item is not written: see isOutOfLine.
     */
    public static decideWrite(rows: readonly SheetRow[], entry: InputArraySheetType, idColumn: number, options: SheetWriteOptions = {}): SheetWriteDecision {
        const match = this.findRow(rows, entry, idColumn, options);
        if (!match) return { action: 'append', row: this.toSheetValues(entry, idColumn) };

        const existing = rows[match.index];
        const rowIndex = match.index + SHEET_FIRST_DATA_ROW;
        if (this.isOutOfLine(rows, entry, match)) return { action: 'outOfLine', rowIndex, rowTitle: this.cellText(existing, this.COLUMN.title) };

        const row = options.valuesAreDefault ? this.keepRowValues(entry, existing, idColumn) : entry;
        const changed = row.some((value, field) => String(value ?? '').trim() !== this.cellText(existing, this.sheetColumnOf(field, idColumn)));

        return changed ? { action: 'replace', rowIndex, row: this.toSheetValues(row, idColumn) } : { action: 'skip' };
    }
}
