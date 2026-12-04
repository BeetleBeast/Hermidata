import type { BookmarkFolderNode } from "../../shared/types/settings";

/**
 * The folder tree of "Import from browser bookmarks": open folders, filter them by name and pick one.
 * Every row is plain buttons ( open, pick ), so the keyboard works without any handling of its own.
 * Opening and picking change the buttons in place: redrawing would lose the keyboard focus.
 */
export class BookmarkFolderPicker {
    private readonly tree: HTMLElement;
    private readonly filter: HTMLInputElement;
    private readonly selectedLabel: HTMLElement;

    private folders: BookmarkFolderNode[] = [];
    private readonly openIds = new Set<string>();
    /** The picked folder, after the folders it is in */
    private selected: BookmarkFolderNode[] = [];
    private selectedButton: HTMLButtonElement | null = null;

    constructor(tree: HTMLElement, filter: HTMLInputElement, selectedLabel: HTMLElement) {
        this.tree = tree;
        this.filter = filter;
        this.selectedLabel = selectedLabel;
        this.filter.addEventListener('input', () => this.render());
    }

    public get selectedId(): string | null {
        return this.selected.at(-1)?.id ?? null;
    }

    /** Shows the folders; open folders and the selection are kept, as far as their folders still exist */
    public show(folders: BookmarkFolderNode[]): void {
        this.folders = folders;
        this.selected = this.selectedId ? this.findTrail(folders, this.selectedId) : [];
        this.showSelected();
        this.render();
    }

    /** The folder with this id, after the folders it is in; empty when it is not there */
    private findTrail(folders: BookmarkFolderNode[], id: string): BookmarkFolderNode[] {
        for (const folder of folders) {
            if (folder.id === id) return [folder];
            const below = this.findTrail(folder.children, id);
            if (below.length) return [folder, ...below];
        }
        return [];
    }

    private matches(folder: BookmarkFolderNode, query: string): boolean {
        return folder.title.toLowerCase().includes(query);
    }

    /** Whether the folder, or any folder in it, matches the filter */
    private holdsMatch(folder: BookmarkFolderNode, query: string): boolean {
        return this.matches(folder, query) || folder.children.some(child => this.holdsMatch(child, query));
    }

    private render(): void {
        const query = this.filter.value.trim().toLowerCase();
        this.selectedButton = null;
        const list = this.buildList(this.folders, [], query);
        if (list.children.length) this.tree.replaceChildren(list);
        else this.tree.textContent = query ? 'No folder matches.' : 'No bookmark folders found.';
    }

    private buildList(folders: BookmarkFolderNode[], above: BookmarkFolderNode[], query: string): HTMLUListElement {
        const list = document.createElement('ul');
        for (const folder of folders) {
            if (!query || this.holdsMatch(folder, query)) list.append(this.buildItem(folder, [...above, folder], query));
        }
        return list;
    }

    private buildItem(folder: BookmarkFolderNode, trail: BookmarkFolderNode[], query: string): HTMLLIElement {
        const item = document.createElement('li');
        const row = document.createElement('div');
        row.className = 'bookmark-folder-row';
        item.append(row);

        const name = this.buildName(folder, trail);
        if (!folder.children.length) {
            const spacer = document.createElement('span');
            spacer.className = 'bookmark-folder-spacer';
            row.append(spacer, name);
            return item;
        }

        // a folder that matches itself can be browsed in full; else only the way to the matches is shown, opened
        const leadsToMatch = !!query && folder.children.some(child => this.holdsMatch(child, query));
        const childList = this.buildList(folder.children, trail, this.matches(folder, query) ? '' : query);
        childList.hidden = !(leadsToMatch || this.openIds.has(folder.id));

        row.append(this.buildToggle(folder, childList), name);
        item.append(childList);
        return item;
    }

    private buildToggle(folder: BookmarkFolderNode, childList: HTMLUListElement): HTMLButtonElement {
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'bookmark-folder-toggle';
        toggle.textContent = '▸';
        toggle.setAttribute('aria-label', `Folders in ${folder.title}`);
        toggle.setAttribute('aria-expanded', String(!childList.hidden));
        toggle.addEventListener('click', () => {
            childList.hidden = !childList.hidden;
            if (childList.hidden) this.openIds.delete(folder.id);
            else this.openIds.add(folder.id);
            toggle.setAttribute('aria-expanded', String(!childList.hidden));
        });
        return toggle;
    }

    private buildName(folder: BookmarkFolderNode, trail: BookmarkFolderNode[]): HTMLButtonElement {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'bookmark-folder-name';
        const title = document.createElement('span');
        title.textContent = folder.title;
        button.append(title);
        if (folder.count) {
            const count = document.createElement('span');
            count.className = 'bookmark-folder-count';
            count.textContent = String(folder.count);
            button.append(count);
        }

        const isSelected = folder.id === this.selectedId;
        button.setAttribute('aria-pressed', String(isSelected));
        if (isSelected) this.selectedButton = button;

        button.addEventListener('click', () => {
            this.selectedButton?.setAttribute('aria-pressed', 'false');
            button.setAttribute('aria-pressed', 'true');
            this.selectedButton = button;
            this.selected = trail;
            this.showSelected();
        });
        return button;
    }

    private showSelected(): void {
        this.selectedLabel.textContent = this.selected.length
            ? `Selected: ${this.selected.map(folder => folder.title).join(' › ')}`
            : 'No folder selected.';
    }
}
