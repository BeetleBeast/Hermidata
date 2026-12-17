// The right-click menu of the RSS view: what closes it, where the focus goes, its submenus and a failing action.
// The tests run in node, so the menu is built on a small fake DOM with a tree, bubbling events and a focused element.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({ ext: {} }));

import { openContextMenu } from '../../scripts/rss/build/ContextMenu';
import type { MenuOptions } from '../../scripts/shared/types';

/** Enough of an HTMLElement for the menu and the error dialog */
class FakeElement extends EventTarget {
    readonly tagName: string;
    parentElement: FakeElement | null = null;
    children: FakeElement[] = [];
    readonly dataset: Record<string, string> = {};
    readonly style: Record<string, string> = {};
    readonly offsetWidth = 100;
    id = '';
    className = '';
    open = false;
    private text = '';
    private readonly attributes = new Map<string, string>();

    constructor(tagName: string) { super(); this.tagName = tagName; }

    get textContent(): string { return this.text + this.children.map(child => child.textContent).join(''); }
    set textContent(value: string) { this.text = value; this.children = []; }
    get isConnected(): boolean { return this === page.body || (this.parentElement?.isConnected ?? false); }
    get classList() {
        const names = () => this.className.split(' ').filter(Boolean);
        const add = (...added: string[]) => { this.className = [...new Set([...names(), ...added])].join(' '); };
        const remove = (name: string) => { this.className = names().filter(n => n !== name).join(' '); };
        return { add, remove, contains: (name: string) => names().includes(name), toggle: (name: string, on: boolean) => on ? add(name) : remove(name) };
    }

    setAttribute(name: string, value: string) { this.attributes.set(name, value); }
    getAttribute(name: string) { return this.attributes.get(name) ?? null; }
    append(...nodes: FakeElement[]) { for (const node of nodes) { node.parentElement = this; this.children.push(node); } }
    appendChild(node: FakeElement) { this.append(node); }
    contains(node: FakeElement): boolean { return node === this || this.children.some(child => child.contains(node)); }
    remove() {
        if (this.contains(page.focused)) page.focused = page.body;
        if (this.parentElement) this.parentElement.children = this.parentElement.children.filter(child => child !== this);
        this.parentElement = null;
    }
    getBoundingClientRect() { return { top: 0, bottom: 20, left: 0, right: 100, width: 100, height: 20 }; }

    focus() { page.focused = this; }
    click() { this.dispatchEvent(new Event('click')); }
    showModal() { this.open = true; }
    close() { this.open = false; }

    /** Goes up to the document, as a bubbling event does, unless a listener stops it */
    override dispatchEvent(event: Event): boolean {
        super.dispatchEvent(event);
        if (event.cancelBubble) return !event.defaultPrevented;
        return (this.parentElement ?? page.document).dispatchEvent(event);
    }

    /** One compound selector: classes and attributes only, all that the menu uses */
    private matches(selector: string): boolean {
        if (!/^(\.[\w-]+|\[[\w-]+="[^"]*"\])+$/.test(selector)) throw new Error(`The fake DOM does not support "${selector}"`);
        return [...selector.matchAll(/\.([\w-]+)/g)].every(([, name]) => this.classList.contains(name))
            && [...selector.matchAll(/\[([\w-]+)="([^"]*)"\]/g)].every(([, name, value]) => this.getAttribute(name) === value);
    }
    querySelectorAll(selector: string): FakeElement[] {
        if (!selector.startsWith(':scope > ')) return this.children.flatMap(child => [...(child.matches(selector) ? [child] : []), ...child.querySelectorAll(selector)]);
        let found: FakeElement[] = [this];
        for (const step of selector.split(' > ').slice(1)) found = found.flatMap(el => el.children).filter(el => el.matches(step));
        return found;
    }
    querySelector(selector: string): FakeElement | null { return this.querySelectorAll(selector)[0] ?? null; }
}

const page = { body: null!, focused: null!, document: null! } as { body: FakeElement; focused: FakeElement; document: EventTarget };

/** The saved item that was focused when its menu was opened */
let item: FakeElement;

beforeEach(() => {
    page.body = new FakeElement('body');
    page.document = Object.defineProperties(new EventTarget(), {
        body: { value: page.body },
        activeElement: { get: () => page.focused },
        createElement: { value: (tag: string) => new FakeElement(tag) },
        querySelectorAll: { value: (selector: string) => page.body.querySelectorAll(selector) },
    });
    vi.stubGlobal('HTMLElement', FakeElement);
    vi.stubGlobal('document', page.document);
    vi.stubGlobal('window', { innerWidth: 800, innerHeight: 600 });

    item = new FakeElement('div');
    page.body.append(item);
    item.focus();
});

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

const open = (options: MenuOptions[]) => openContextMenu(options, { clientX: 10, clientY: 10 } as MouseEvent);
const menus = () => page.body.querySelectorAll('.custom-context-menu');

function menuItem(label: string): FakeElement {
    const found = page.body.querySelectorAll('[role="menuitem"]').find(el => el.textContent.replace(/[<>]$/, '') === label);
    if (!found) throw new Error(`No menu item "${label}"`);
    return found;
}

/** Presses a key on the focused element */
function press(key: string): void {
    page.focused.dispatchEvent(Object.assign(new Event('keydown', { cancelable: true }), { key }));
}

describe('openContextMenu', () => {
    it('runs the clicked action and closes', () => {
        const action = vi.fn();
        open([{ label: 'Rename', action }]);

        menuItem('Rename').click();

        expect(action).toHaveBeenCalledOnce();
        expect(menus()).toEqual([]);
        expect(page.focused).toBe(item);
    });

    it('runs the action the arrow keys moved to on Enter', () => {
        const first = vi.fn();
        const second = vi.fn();
        open([{ label: 'Copy title', action: first }, 'separator', { label: 'Rename', action: second }]);
        expect(page.focused).toBe(menuItem('Copy title'));

        press('ArrowDown');
        press('Enter');

        expect(first).not.toHaveBeenCalled();
        expect(second).toHaveBeenCalledOnce();
        expect(menus()).toEqual([]);
    });

    it('closes on Escape and gives the focus back', () => {
        const action = vi.fn();
        open([{ label: 'Rename', action }]);
        expect(page.focused).toBe(menuItem('Rename'));

        press('Escape');

        expect(menus()).toEqual([]);
        expect(page.focused).toBe(item);
        expect(action).not.toHaveBeenCalled();
    });

    it('closes on a click outside it', () => {
        open([{ label: 'Rename', action: vi.fn() }]);

        page.body.click();

        expect(menus()).toEqual([]);
    });

    it('replaces a menu that is still open', () => {
        open([{ label: 'Rename', action: vi.fn() }]);
        open([{ label: 'Delete', action: vi.fn() }]);

        expect(menus().map(menu => menu.textContent)).toEqual(['Delete']);
    });

    it('shows an error when the action fails', async () => {
        const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
        const failure = new Error('not allowed');
        open([{ label: 'Copy title', action: () => Promise.reject(failure) }]);

        menuItem('Copy title').click();

        await vi.waitFor(() => expect(page.body.querySelector('.error-message-dialog')?.open).toBe(true));
        expect(page.body.querySelector('.error-message-text')?.textContent).toBe('Could not copy title.');
        expect(logged.mock.lastCall).toContain(failure);
        expect(menus()).toEqual([]);
    });
});

describe('a submenu', () => {
    const inNewTab = vi.fn();

    beforeEach(() => {
        inNewTab.mockReset();
        open([
            { label: 'Open latest marker', options: [{ label: 'In new tab', action: inNewTab }] },
            { label: 'Open overview page', options: [{ label: 'In new window', action: vi.fn() }] },
        ]);
    });

    const isOpen = (label: string) => {
        const trigger = menuItem(label);
        const expanded = trigger.getAttribute('aria-expanded') === 'true';
        const shown = trigger.parentElement!.querySelector(':scope > .sub-menu-container')!.style.display === 'block';
        expect(shown).toBe(expanded); // what is announced is what is shown
        return shown;
    };

    it('opens on a click, which keeps the menu open', () => {
        expect(isOpen('Open latest marker')).toBe(false);

        menuItem('Open latest marker').click();

        expect(isOpen('Open latest marker')).toBe(true);
        expect(menus()).toHaveLength(1);
    });

    it('closes when another one opens', () => {
        menuItem('Open latest marker').click();
        menuItem('Open overview page').click();

        expect(isOpen('Open latest marker')).toBe(false);
        expect(isOpen('Open overview page')).toBe(true);
    });

    it.each(['Escape', 'ArrowLeft'])('opens with ArrowRight and closes on %s, back to its item', (key) => {
        press('ArrowRight');
        expect(isOpen('Open latest marker')).toBe(true);
        expect(page.focused).toBe(menuItem('In new tab'));

        press(key);

        expect(isOpen('Open latest marker')).toBe(false);
        expect(page.focused).toBe(menuItem('Open latest marker'));
        expect(menus()).toHaveLength(1);
    });

    it('closes a moment after the pointer left it, unless it comes back', () => {
        vi.useFakeTimers();
        const container = menuItem('Open latest marker').parentElement!;
        // these two do not bubble
        const pointer = (type: 'mouseenter' | 'mouseleave') => EventTarget.prototype.dispatchEvent.call(container, new Event(type));

        pointer('mouseenter');
        pointer('mouseleave');
        pointer('mouseenter');
        vi.runAllTimers();
        expect(isOpen('Open latest marker')).toBe(true);

        pointer('mouseleave');
        expect(isOpen('Open latest marker')).toBe(true);
        vi.runAllTimers();
        expect(isOpen('Open latest marker')).toBe(false);
    });

    it('closes the whole menu when one of its actions runs', () => {
        press('ArrowRight');
        press('Enter');

        expect(inNewTab).toHaveBeenCalledOnce();
        expect(menus()).toEqual([]);
        expect(page.focused).toBe(item);
    });
});
