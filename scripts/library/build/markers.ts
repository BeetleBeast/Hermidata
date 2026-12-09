import type { Bookmark, CommitChange, Hermidata, MarkerSortKey, Settings, SortDirection } from "../../shared/types";
import type { HermidataModel } from "../../shared/utils/HermidataSelector";
import { LibraryBuilder } from "../build";

/** The colour a new marker gets ( see makeDefaultBookmark ) */
const DEFAULT_MARKER_COLOUR = '#5979d6';

/**
 * The markers card: each marker is a row that opens its chapter. The pencil on a row opens an editor right under it,
 * whose fields save as soon as they change. Search and sort only change what is shown.
 */
export class MarkerList extends LibraryBuilder {

    private readonly list = document.querySelector<HTMLUListElement>('#hermidata-markers-list');
    private readonly count = document.querySelector<HTMLElement>('#hermidata-markers-count');
    private readonly search = document.querySelector<HTMLInputElement>('#search-marker');
    private readonly sortButtons: Record<MarkerSortKey, HTMLButtonElement | null> = {
        chapter: document.querySelector<HTMLButtonElement>('#hermidata-markers-utility-sort-chapter'),
        date: document.querySelector<HTMLButtonElement>('#hermidata-markers-utility-sort-date'),
        lastUsed: document.querySelector<HTMLButtonElement>('#hermidata-markers-utility-sort-used'),
    };

    private sortKey: MarkerSortKey = 'chapter';
    private sortDirection: SortDirection = 'asc';

    /** The marker whose editor is open, kept across re-renders */
    private editingId: string | null = null;

    /** What the list was last drawn from */
    private drawn = '';

    private readonly hermidata: HermidataModel;
    private readonly commit: CommitChange;

    constructor(AllHermidata: Record<string, Hermidata>, settings: Settings, hermidata: HermidataModel, commit: CommitChange) {
        super(AllHermidata, settings);
        this.hermidata = hermidata;
        this.commit = commit;
    }

    public build(): void {
        this.search?.addEventListener('input', () => this.render());
        for (const key of Object.keys(this.sortButtons) as MarkerSortKey[]) {
            this.sortButtons[key]?.addEventListener('click', () => this.setSort(key));
        }
        this.render();
    }

    public reload(): void {
        window.location.reload();
    }

    /** Draws again only when the markers changed, so focus is not lost for nothing */
    public showStored(): void {
        if (this.signature() !== this.drawn) this.render();
    }

    private signature(): string {
        return JSON.stringify([this.hermidata.getAllBookmarks(), this.settings.ContentTypesAndStatuses.STATUS_OPTIONS]);
    }

    public render(): void {
        this.drawn = this.signature();
        if (!this.list) return;
        const markers = this.hermidata.getAllBookmarks();
        if (this.count) this.count.textContent = markers.length ? String(markers.length) : '';

        const query = this.search?.value.trim().toLocaleLowerCase() ?? '';
        const shown = markers
            .filter(marker => !query || String(marker.current).includes(query) || marker.label.toLocaleLowerCase().includes(query))
            .sort((a, b) => this.compare(a, b));

        if (shown.length === 0) {
            const empty = document.createElement('li');
            empty.className = 'ov-empty';
            empty.textContent = query ? `No markers match "${query}"` : 'No markers yet. Save a chapter from the popup to add one.';
            this.list.replaceChildren(empty);
            return;
        }
        this.list.replaceChildren(...shown.map(marker => this.buildMarker(marker)));
    }

    private setSort(key: MarkerSortKey): void {
        // the active button flips the direction, the other one switches what is sorted on
        if (key === this.sortKey) this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
        this.sortKey = key;

        for (const [buttonKey, button] of Object.entries(this.sortButtons)) {
            if (!button) continue;
            const active = buttonKey === key;
            button.setAttribute('aria-pressed', String(active));
            button.dataset.sort = this.sortDirection;
            const arrow = button.querySelector('.ov-sort-dir');
            if (arrow) arrow.textContent = this.sortDirection === 'asc' ? '↓' : '↑';
            if (active) button.setAttribute('aria-label', `${button.textContent?.replace(/[↑↓]/g, '').trim()}, ${this.sortDirection === 'asc' ? 'ascending' : 'descending'}`);
            else button.removeAttribute('aria-label');
        }
        this.render();
    }

    private compare(a: Bookmark, b: Bookmark): number {
        const difference = this.sortKey === 'chapter' ? a.current - b.current : this.sortTime(a) - this.sortTime(b);
        return this.sortDirection === 'asc' ? difference : -difference;
    }

    /** The time a marker is sorted on for the date sorts; a marker saved before lastUsedAt existed falls back to its edit time */
    private sortTime(marker: Bookmark): number {
        const time = this.sortKey === 'lastUsed' ? marker.lastUsedAt ?? marker.updatedAt : marker.updatedAt;
        return new Date(time ?? marker.createdAt).getTime();
    }

    private buildMarker(marker: Bookmark): HTMLLIElement {
        const item = document.createElement('li');
        item.className = 'ov-marker';
        item.dataset.id = marker.id;
        item.style.setProperty('--marker-color', marker.color);

        const isEditing = this.editingId === marker.id;
        item.append(this.buildRow(marker, isEditing));
        if (marker.note && !isEditing) item.append(this.span('ov-marker-note', marker.note));
        if (isEditing) item.append(this.buildEditor(marker));
        return item;
    }

    private buildRow(marker: Bookmark, isEditing: boolean): HTMLDivElement {
        const row = document.createElement('div');
        row.className = 'ov-marker-row';

        const open = document.createElement('button');
        open.type = 'button';
        open.className = 'ov-marker-open';
        open.setAttribute('aria-label', `Open marker ${marker.label}, chapter ${marker.current}`);
        open.addEventListener('click', () => this.hermidata.jumpToUrl(marker.url));
        open.append(
            this.span('ov-marker-swatch', ''),
            this.span('ov-marker-chapter', `Ch. ${marker.current}`),
            this.span('ov-marker-label', marker.label),
            this.span('ov-marker-status', marker.readStatus),
            this.span('ov-marker-time', this.getTimeAgo(marker.updatedAt ?? marker.createdAt)),
        );

        const edit = document.createElement('button');
        edit.type = 'button';
        edit.className = 'ov-icon-btn ov-marker-edit';
        edit.setAttribute('aria-label', `Edit marker ${marker.label}`);
        edit.setAttribute('aria-expanded', String(isEditing));
        edit.innerHTML = '<svg class="ov-icon" aria-hidden="true"><use href="#i-edit"/></svg>';
        edit.addEventListener('click', () => this.toggleEditor(marker.id));

        row.append(open, edit);
        return row;
    }

    private toggleEditor(markerId: string): void {
        this.editingId = this.editingId === markerId ? null : markerId;
        this.render();
        const selector = this.editingId ? '.ov-marker-editor input' : '.ov-marker-edit';
        this.list?.querySelector<HTMLElement>(`[data-id="${CSS.escape(markerId)}"] ${selector}`)?.focus();
    }

    private buildEditor(marker: Bookmark): HTMLElement {
        const editor = document.createElement('div');
        editor.className = 'ov-marker-editor';
        editor.setAttribute('role', 'group');
        editor.setAttribute('aria-label', `Edit marker ${marker.label}`);

        const chapter = this.input('number', String(marker.current));
        chapter.min = '0';
        chapter.step = 'any';
        this.onCommit(chapter, () => {
            const value = Number(chapter.value);
            if (chapter.value === '' || !Number.isFinite(value) || value < 0) { chapter.value = String(marker.current); return; }
            this.save('Marker chapter updated', marker.id, current => { current.current = value; });
        });

        const label = this.input('text', marker.label);
        this.onCommit(label, () => {
            const value = label.value.trim();
            if (!value) { label.value = marker.label; return; }
            this.save('Marker label updated', marker.id, current => { current.label = value; });
        });

        const status = document.createElement('select');
        const statuses = this.settings.ContentTypesAndStatuses.STATUS_OPTIONS;
        for (const option of statuses.includes(marker.readStatus) ? statuses : [marker.readStatus, ...statuses]) status.add(new Option(option, option));
        status.value = marker.readStatus;
        status.addEventListener('change', () => this.save('Marker status updated', marker.id, current => { current.readStatus = status.value; }));

        const colour = this.input('color', this.toHex(marker.color));
        colour.addEventListener('change', () => this.save('Marker colour updated', marker.id, current => { current.color = colour.value; }));

        const note = this.input('text', marker.note ?? '');
        note.placeholder = 'Add a note';
        this.onCommit(note, () => {
            const value = note.value.trim();
            this.save('Marker note updated', marker.id, current => { current.note = value || undefined; });
        });

        const done = document.createElement('button');
        done.type = 'button';
        done.className = 'ov-btn ov-btn-small';
        done.textContent = 'Done';
        done.addEventListener('click', () => this.toggleEditor(marker.id));

        editor.append(
            this.field('Chapter', chapter, 'ov-field-chapter'),
            this.field('Label', label, 'ov-field-label'),
            this.field('Status', status, 'ov-field-status'),
            this.field('Colour', colour, 'ov-field-colour'),
            this.field('Note', note, 'ov-field-note'),
            done,
        );
        editor.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') { event.preventDefault(); this.toggleEditor(marker.id); }
        });
        return editor;
    }

    /**
     * Re-render after the change so the row text follows, but keep the editor open.
     * The marker is looked up when the change is applied: the item may have been replaced since the editor was built
     */
    private save(message: string, markerId: string, change: (marker: Bookmark) => void): void {
        void this.commit(message, () => {
            const marker = this.hermidata.chapter.bookmarks[markerId];
            if (!marker) throw new Error('This marker no longer exists');
            change(marker);
        }).then(() => this.refreshRow());
    }

    /** Update the open row's summary without rebuilding the editor ( so focus stays where it is ) */
    private refreshRow(): void {
        if (!this.editingId || !this.list) return;
        const item = this.list.querySelector<HTMLElement>(`[data-id="${CSS.escape(this.editingId)}"]`);
        const marker = this.hermidata.chapter.bookmarks[this.editingId];
        if (!item || !marker) return;
        item.querySelector('.ov-marker-row')?.replaceWith(this.buildRow(marker, true));
        item.style.setProperty('--marker-color', marker.color);
    }

    private onCommit(input: HTMLInputElement, handler: () => void): void {
        input.addEventListener('change', handler);
        input.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') { event.preventDefault(); input.blur(); }
        });
    }

    private field(labelText: string, control: HTMLElement, className: string): HTMLLabelElement {
        const label = document.createElement('label');
        label.className = `ov-marker-field ${className}`;
        label.append(this.span('ov-marker-field-label', labelText), control);
        return label;
    }

    private input(type: string, value: string): HTMLInputElement {
        const input = document.createElement('input');
        input.type = type;
        input.value = value;
        input.autocomplete = 'off';
        return input;
    }

    private span(className: string, text: string): HTMLSpanElement {
        const span = document.createElement('span');
        span.className = className;
        span.textContent = text;
        return span;
    }

    /**
     * `<input type="color">` only takes #rrggbb, while a marker can hold any css colour ( rgb(), hsl(), a name,
     * a colour with transparency, oklch() ... ). The browser paints the colour onto one pixel and that pixel is read back,
     * so every colour it understands converts; one it does not understand gives the default marker colour, never black.
     */
    private toHex(colour: string | undefined): string {
        const value = colour?.trim() ?? '';
        if (/^#[0-9a-f]{6}$/i.test(value)) return value.toLowerCase();

        const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        if (!context) return DEFAULT_MARKER_COLOUR;
        // an unknown colour leaves fillStyle as it was, so two different starting colours show whether it was taken
        const parsed = [DEFAULT_MARKER_COLOUR, '#ffffff'].map(start => {
            context.fillStyle = start;
            context.fillStyle = value;
            return String(context.fillStyle);
        });
        if (parsed[0] !== parsed[1]) return DEFAULT_MARKER_COLOUR;

        context.clearRect(0, 0, 1, 1);
        context.fillRect(0, 0, 1, 1);
        const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
        if (alpha === 0) return DEFAULT_MARKER_COLOUR;
        return '#' + [red, green, blue].map(channel => channel.toString(16).padStart(2, '0')).join('');
    }
}
