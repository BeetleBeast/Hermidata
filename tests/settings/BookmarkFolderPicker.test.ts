import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BookmarkFolderPicker } from '../../scripts/settings/build/BookmarkFolderPicker';
import type { BookmarkFolderNode } from '../../scripts/shared/types/settings';

/** Just enough of an element for the picker ( node has no DOM ) */
class FakeElement {
    children: FakeElement[] = [];
    className = '';
    type = '';
    value = '';
    hidden = false;
    private text = '';
    private readonly attributes: Record<string, string> = {};
    private readonly listeners: Record<string, () => void> = {};
    readonly tag: string;
    constructor(tag: string) { this.tag = tag; }
    get textContent(): string { return this.text + this.children.map(child => child.textContent).join(''); }
    set textContent(value: string) { this.text = value; this.children = []; }
    append(...nodes: FakeElement[]) { this.children.push(...nodes); }
    replaceChildren(...nodes: FakeElement[]) { this.text = ''; this.children = nodes; }
    setAttribute(name: string, value: string) { this.attributes[name] = value; }
    getAttribute(name: string) { return this.attributes[name] ?? null; }
    addEventListener(type: string, listener: () => void) { this.listeners[type] = listener; }
    fire(type: string) { this.listeners[type]?.(); }
    all(): FakeElement[] { return this.children.flatMap(child => [child, ...child.all()]); }
}

const folder = (id: string, title: string, count: number, children: BookmarkFolderNode[] = []): BookmarkFolderNode => ({ id, title, count, children });
const folders = () => [
    folder('1', 'Bookmarks bar', 0, [folder('10', 'Reading', 0, [folder('11', 'Manga', 42), folder('12', 'Novels', 17)]), folder('13', 'Work', 3)]),
    folder('2', 'Other bookmarks', 5),
];

let tree: FakeElement;
let filter: FakeElement;
let label: FakeElement;
let picker: BookmarkFolderPicker;

beforeEach(() => {
    vi.stubGlobal('document', { createElement: (tag: string) => new FakeElement(tag) });
    tree = new FakeElement('div');
    filter = new FakeElement('input');
    label = new FakeElement('p');
    picker = new BookmarkFolderPicker(tree as unknown as HTMLElement, filter as unknown as HTMLInputElement, label as unknown as HTMLElement);
    picker.show(folders());
});

const withClass = (name: string) => tree.all().filter(element => element.className === name);
const nameButton = (title: string) => withClass('bookmark-folder-name').find(button => button.children[0].textContent === title)!;
const toggle = (title: string) => withClass('bookmark-folder-toggle').find(button => button.getAttribute('aria-label') === `Folders in ${title}`)!;

/** The folders on screen: the ones in lists that are not hidden */
function visible(element: FakeElement = tree): string[] {
    if (element.hidden) return [];
    if (element.className === 'bookmark-folder-name') return [element.children[0].textContent];
    return element.children.flatMap(child => visible(child));
}

describe('bookmark folder picker', () => {
    it('starts with the top folders, closed and nothing selected', () => {
        expect(visible()).toEqual(['Bookmarks bar', 'Other bookmarks']);
        expect(picker.selectedId).toBeNull();
        expect(label.textContent).toBe('No folder selected.');
    });

    it('opens and closes a folder', () => {
        toggle('Bookmarks bar').fire('click');
        expect(visible()).toEqual(['Bookmarks bar', 'Reading', 'Work', 'Other bookmarks']);
        expect(toggle('Bookmarks bar').getAttribute('aria-expanded')).toBe('true');

        toggle('Bookmarks bar').fire('click');
        expect(visible()).toEqual(['Bookmarks bar', 'Other bookmarks']);
    });

    it('selects one folder at a time and shows where it is', () => {
        nameButton('Other bookmarks').fire('click');
        nameButton('Manga').fire('click');

        expect(picker.selectedId).toBe('11');
        expect(label.textContent).toBe('Selected: Bookmarks bar › Reading › Manga');
        expect(nameButton('Manga').getAttribute('aria-pressed')).toBe('true');
        expect(nameButton('Other bookmarks').getAttribute('aria-pressed')).toBe('false');
    });

    it('shows how many bookmarks a folder holds itself, when it holds any', () => {
        expect(nameButton('Manga').textContent).toBe('Manga42');
        expect(nameButton('Reading').textContent).toBe('Reading');
    });

    it('filters by name, keeping the folders above a match open', () => {
        filter.value = 'novel';
        filter.fire('input');
        expect(visible()).toEqual(['Bookmarks bar', 'Reading', 'Novels']);

        filter.value = '';
        filter.fire('input');
        expect(visible()).toEqual(['Bookmarks bar', 'Other bookmarks']);
    });

    it('says when no folder matches', () => {
        filter.value = 'zzz';
        filter.fire('input');
        expect(tree.textContent).toBe('No folder matches.');
    });

    it('keeps the selection and open folders when the tree is read again', () => {
        toggle('Bookmarks bar').fire('click');
        nameButton('Work').fire('click');

        picker.show(folders());

        expect(picker.selectedId).toBe('13');
        expect(visible()).toContain('Work');
        expect(nameButton('Work').getAttribute('aria-pressed')).toBe('true');
    });

    it('drops a selection whose folder is gone', () => {
        nameButton('Work').fire('click');
        picker.show([folder('2', 'Other bookmarks', 5)]);

        expect(picker.selectedId).toBeNull();
        expect(label.textContent).toBe('No folder selected.');
    });
});
