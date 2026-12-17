export type SheetProblem = 'auth' | 'no-access' | 'not-found' | 'no-tab' | 'server' | 'network';

/** The answer to "can Hermidata write to this spreadsheet and tab?". */
export type SheetCheck =
    | { ok: true; title: string }
    | { ok: false; problem: SheetProblem; message: string };

/** A row as Sheets returns it: empty cells at the end are left out, numbers stay numbers */
export type SheetRow = readonly (string | number | boolean | undefined)[];

/** A row to write, from column A: a null cell is left as it is ( a column of the user's own before the id column ) */
export type SheetValues = (string | number | null)[];

/** The column that holds the item ids ( A = 0 ), and whether this save takes it ( gives it its title and hides it ) */
export type SheetIdColumn = { column: number; isNew: boolean };

/** The row an entry belongs to ( its index in the data rows ), and how it was found */
export type SheetRowMatch = { index: number; by: 'id' | 'previousId' | 'title' };

export interface SheetWriteOptions {
    /** The item's id before this save changed it ( a type change re-keys the item ) */
    previousId?: string;
    /** The values are context menu defaults: the type and id say nothing about which item it is, and the row keeps its own */
    valuesAreDefault?: boolean;
}

export type SheetWriteDecision =
    | { action: 'append'; row: SheetValues }
    | { action: 'replace'; rowIndex: number; row: SheetValues }
    | { action: 'skip' }
    /** The row under the item's id holds another item: the id column no longer lines up with the rows */
    | { action: 'outOfLine'; rowIndex: number; rowTitle: string };

/** A sheet row that no library item matches ( deleted, or lost ), with what is needed to add it back. rowIndex is the sheet row number */
export type SheetUnlinkedRow = {
    rowIndex: number;
    title: string;
    type: string;
    chapter: number;
    url: string;
    readStatus: string;
    /** The row's date as ISO ( read by SheetLinks.parseDate ), or '' when its cell holds no date that could be read */
    date: string;
    tags: string;
    notes: string;
};

/** An id to write into the id column of a sheet row ( its row number ) */
export type SheetIdLink = { rowIndex: number; id: string };

/** What linking the sheet rows to the library does. Row numbers are sheet row numbers */
export type SheetLinkPlan = {
    /** Rows that get an item's id */
    links: SheetIdLink[];
    /** Rows that already hold the id of a library item */
    alreadyLinked: number;
    /** Rows no library item matches */
    unlinked: SheetUnlinkedRow[];
    /** Rows that more than one item matches ( same title and type ): left as they are */
    ambiguous: number[];
    /** Second rows of an item that another row already has: left as they are */
    duplicates: number[];
};

/** The answer to "link the sheet rows", for the settings page; `restored` is set after adding rows back to the library */
export type SheetLinkReport =
    | ({ ok: true; restored?: number } & Omit<SheetLinkPlan, 'links'> & { linked: number })
    | { ok: false; message: string };
