import type { AnyNovelType, Hermidata, SheetLinkPlan, SheetRow, SheetUnlinkedRow } from "../types";
import { HermidataModel } from "../utils/HermidataSelector";
import { generateHermidataHash, normalizeTag } from "../utils/StringOutput";
import { SHEET_FIRST_DATA_ROW } from "./sheetConfig";
import { SheetRows } from "./sheetRows";

/**
 * Linking every sheet row to its library item at once ( Settings → "Link sheet rows" ), and adding rows that match no
 * item back to the library. Pure: the Sheets calls are in background/sheets.ts.
 */
export class SheetLinks {
    /** The row number in the sheet of a data row */
    private static rowNumber(index: number): number {
        return index + SHEET_FIRST_DATA_ROW;
    }

    /** The titles a row can match an item by: its title and its alt titles */
    private static titlesOf(item: Hermidata): string[] {
        return [item.title, ...(item.meta.altTitles ?? [])];
    }

    private static urlsOf(item: Hermidata): string[] {
        return Object.values(item.chapter.bookmarks).map(bookmark => bookmark.url);
    }

    private static unlinkedRow(row: SheetRow, index: number, slashDayFirst: boolean): SheetUnlinkedRow {
        const chapter = Number(row[SheetRows.COLUMN.chapter]);
        return {
            rowIndex: this.rowNumber(index),
            title: SheetRows.cellText(row, SheetRows.COLUMN.title),
            type: SheetRows.cellText(row, SheetRows.COLUMN.type),
            chapter: Number.isFinite(chapter) ? chapter : 0,
            url: SheetRows.cellText(row, SheetRows.COLUMN.url),
            readStatus: SheetRows.cellText(row, SheetRows.COLUMN.readStatus),
            date: this.parseDate(SheetRows.cellText(row, SheetRows.COLUMN.date), slashDayFirst) ?? '',
            tags: SheetRows.cellText(row, SheetRows.COLUMN.tags),
            notes: SheetRows.cellText(row, SheetRows.COLUMN.notes),
        };
    }

    /**
     * Which library item each sheet row belongs to, for the rows that hold no item's id ( written before the id column,
     * or holding the id of a deleted item ). A row matches an item by title or alt title; in order:
     * 1. rows holding an item's id keep it ( a second row with the same id is a duplicate )
     * 2. the item of the same type; several of them are told apart by the row's URL, else the row is ambiguous
     * 3. an item of another type ( a row left from before a type change ), when it is the only one with that title
     * An item goes to one row only: the first, in sheet order; a later row that matches only taken items is a duplicate.
     * Empty rows ( no title ) are skipped.
     */
    public static plan(rows: readonly SheetRow[], idColumn: number, items: readonly Hermidata[]): SheetLinkPlan {
        const plan: SheetLinkPlan = { links: [], alreadyLinked: 0, unlinked: [], ambiguous: [], duplicates: [] };
        const ids = new Set(items.map(item => item.id));
        const taken = new Set<string>();
        const open = new Set<number>();

        rows.forEach((row, index) => {
            if (!SheetRows.cellText(row, SheetRows.COLUMN.title)) return;
            const id = SheetRows.cellText(row, idColumn);
            if (!ids.has(id)) open.add(index);
            else if (taken.has(id)) plan.duplicates.push(this.rowNumber(index));
            else { taken.add(id); plan.alreadyLinked++; }
        });

        for (const sameTypeOnly of [true, false]) {
            for (const index of open) {
                const row = rows[index];
                const matches = items.filter(item => this.titlesOf(item).some(title => SheetRows.sameText(title, SheetRows.cellText(row, SheetRows.COLUMN.title)))
                    && (!sameTypeOnly || SheetRows.sameText(item.novelType, SheetRows.cellText(row, SheetRows.COLUMN.type))));
                if (matches.length === 0) continue;

                open.delete(index);
                const free = matches.filter(item => !taken.has(item.id));
                if (free.length === 0) { plan.duplicates.push(this.rowNumber(index)); continue; }

                const byUrl = free.filter(item => this.urlsOf(item).includes(SheetRows.cellText(row, SheetRows.COLUMN.url)));
                const item = free.length === 1 ? free[0] : byUrl.length === 1 ? byUrl[0] : undefined;
                if (!item) { plan.ambiguous.push(this.rowNumber(index)); continue; }

                taken.add(item.id);
                plan.links.push({ rowIndex: this.rowNumber(index), id: item.id });
            }
        }

        const slashDayFirst = this.slashDatesDayFirst(rows) ?? this.localeDayFirst();
        plan.unlinked = [...open].map(index => this.unlinkedRow(rows[index], index, slashDayFirst));
        plan.duplicates.sort((a, b) => a - b);
        return plan;
    }

    /** Day 0 of a Sheets date serial ( a date typed in Sheets, read back unformatted ) */
    private static readonly SHEETS_EPOCH = Date.UTC(1899, 11, 30);
    private static readonly DAY_MS = 86_400_000;

    /** A date written with slashes, either order: 30/11/2026 or 11/30/2026 */
    private static readonly SLASH_DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;

    /** Whether the browser's date format puts the day before the month ( 30/11/2026 rather than 11/30/2026 ) */
    private static localeDayFirst(): boolean {
        const order = new Intl.DateTimeFormat().formatToParts(new Date(2026, 10, 30)).map(part => part.type);
        return order.indexOf('day') < order.indexOf('month');
    }

    /**
     * Whether the slash dates in this sheet put the day first, told by one with a part above 12: 30/11/2026 is day first,
     * 11/30/2026 month first. Undefined when none tells, or when the sheet has both ( written from browsers with other formats ).
     */
    public static slashDatesDayFirst(rows: readonly SheetRow[]): boolean | undefined {
        let dayFirst = false;
        let monthFirst = false;
        for (const row of rows) {
            const parts = this.SLASH_DATE.exec(SheetRows.cellText(row, SheetRows.COLUMN.date));
            if (!parts) continue;
            if (Number(parts[1]) > 12) dayFirst = true;
            if (Number(parts[2]) > 12) monthFirst = true;
        }
        return dayFirst === monthFirst ? undefined : dayFirst;
    }

    /** Local midnight of that day as ISO, or null when it is not a real date ( 31-02-2026 ) */
    private static localDay(year: number, month: number, day: number): string | null {
        const date = new Date(year, month - 1, day);
        const real = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
        return real ? date.toISOString() : null;
    }

    /**
     * The date in a sheet's date cell as ISO, or null. The cell holds what the browser wrote over time:
     * - ISO, a day ( 2026-12-15 ) or a full time
     * - day-month-year with - or . ( 15-12-2026, 15.12.2026 )
     * - with / either order ( 30/11/2026, 11/30/2026 ): a part above 12 is the day, otherwise slashDayFirst decides
     *   ( the order the sheet's other dates show, see slashDatesDayFirst, else the browser's own )
     * - a number: a date typed in Sheets, as its serial day
     */
    public static parseDate(text: string, slashDayFirst: boolean = this.localeDayFirst()): string | null {
        const value = text.trim();

        if (/^\d+(\.\d+)?$/.test(value)) {
            const serial = Number(value);
            if (serial < 1) return null;
            const day = new Date(this.SHEETS_EPOCH + Math.floor(serial) * this.DAY_MS);
            return this.localDay(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate());
        }

        const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})([T ].+)?$/.exec(value);
        if (iso) {
            if (!iso[4]) return this.localDay(Number(iso[1]), Number(iso[2]), Number(iso[3]));
            const time = new Date(value);
            return Number.isNaN(time.getTime()) ? null : time.toISOString();
        }

        const parts = /^(\d{1,2})([-./])(\d{1,2})\2(\d{4})$/.exec(value);
        if (!parts) return null;
        const [first, separator, second, year] = [Number(parts[1]), parts[2], Number(parts[3]), Number(parts[4])];
        const dayFirst = first > 12 || (second <= 12 && (separator !== '/' || slashDayFirst));
        return dayFirst ? this.localDay(year, second, first) : this.localDay(year, first, second);
    }

    /**
     * A library item made from a sheet row: its title, type, chapter, URL, read status, tags and notes. Under the id a save
     * would give it. The row's date ( when it was last saved ) becomes the added date and the marker's dates; the item's
     * updated date is set when it is saved, so sync carries it to other devices.
     */
    public static itemFromRow(row: SheetUnlinkedRow): Hermidata {
        const type: AnyNovelType = row.type || 'Manga';
        const item = new HermidataModel(HermidataModel.from(type, row.readStatus || 'Viewing', 'Ongoing'));

        item.id = generateHermidataHash(row.title, type, row.url, false);
        item.title = row.title;
        item.import = 'Sheet';
        item.SetUrl(row.url);
        item.SetChapter(row.chapter);
        item.chapter.latest = row.chapter;
        try { item.SetSource(row.url); } catch { /* not a URL: the item has no source */ }
        item.meta.tags = [...new Set(row.tags.split(',').map(normalizeTag).filter(Boolean))];
        item.meta.notes = row.notes;

        const restored = item.toJSON();
        const time = Date.parse(row.date);
        if (!Number.isNaN(time)) {
            const date = new Date(time).toISOString();
            restored.meta.added = date;
            const marker = restored.chapter.bookmarks[restored.chapter.bookmarkInUse];
            marker.createdAt = marker.updatedAt = marker.lastUsedAt = date;
            if (row.chapter > 0) marker.history = [{ chapter: row.chapter, at: date }];
        }
        return restored;
    }
}
