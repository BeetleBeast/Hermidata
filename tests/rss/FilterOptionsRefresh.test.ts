// The RSS filter section is built once per popup. Types, tags and the other options that appear afterwards have to
// reach its menus without the popup being reopened.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultSettings } from '../../scripts/shared/constants';
import type { Hermidata, Settings } from '../../scripts/shared/types';

vi.mock('../../scripts/rss/build', () => ({ RssBuild: class {} }));

import { SortOption } from '../../scripts/rss/build/SortOption';

/** Enough of a DOM element to build the section, find parts of it by class and swap one out */
class FakeElement {
    className = '';
    textContent = '';
    id = '';
    type = '';
    placeholder = '';
    autocomplete = '';
    inert = false;
    disabled = false;
    filterItems?: string[];
    readonly dataset: Record<string, string> = {};
    readonly style = { setProperty() {} };
    readonly classList = { add: (...names: string[]) => { this.className = [this.className, ...names].join(' '); } };
    private children: FakeElement[] = [];
    private parent: FakeElement | null = null;

    append(...nodes: FakeElement[]) {
        for (const node of nodes) node.parent = this;
        this.children.push(...nodes);
    }
    appendChild(node: FakeElement) { this.append(node); return node; }
    replaceWith(node: FakeElement) {
        const siblings = this.parent!.children;
        siblings[siblings.indexOf(this)] = node;
        node.parent = this.parent;
    }
    querySelector(selector: string): FakeElement | null {
        for (const child of this.children) {
            if (child.className.split(' ').includes(selector.slice(1))) return child;
            const found = child.querySelector(selector);
            if (found) return found;
        }
        return null;
    }
    setAttribute() {}
    addEventListener() {}
    getBoundingClientRect() { return { width: 0 }; }
}

let page: FakeElement;
let settings: Settings;
let items: Record<string, Hermidata>;

const item = (...tags: string[]) => ({ meta: { tags, altSources: [], added: '2024-01-01T00:00:00.000Z' } }) as unknown as Hermidata;
const section = (className: string) => page.querySelector(`.${className}`)!;
const options = (className: string) => section(className).querySelector('.rss-filter-list')!.filterItems;

function openSection() {
    const sortOption: SortOption = Object.assign(Object.create(SortOption.prototype), {
        AllHermidata: items,
        db: { getSettings: async () => structuredClone(settings) },
        amountOfYearBuckets: 0,
        maxYearBuckets: 15,
    });
    return () => sortOption.makeSortOptions(page as unknown as HTMLElement);
}

beforeEach(() => {
    page = new FakeElement();
    settings = structuredClone(defaultSettings);
    settings.ContentTypesAndStatuses.TYPE_OPTIONS = ['Manga'] as never;
    items = { a: item('isekai') };
    vi.stubGlobal('MutationObserver', class { observe() {} });
    vi.stubGlobal('document', {
        createElement: () => new FakeElement(),
        querySelector: (selector: string) => page.querySelector(selector),
        addEventListener: () => {},
    });
});

describe('the RSS filter menus', () => {
    it('offer tags and types added since the section was built', async () => {
        const show = openSection();
        await show();
        items.b = item('romance');
        settings.ContentTypesAndStatuses.TYPE_OPTIONS = ['Manga', 'Comic'] as never;

        await show();

        expect(options('filter-tag')).toEqual(['isekai', 'romance']);
        expect(options('filter-type')).toEqual(['Manga', 'Comic']);
    });

    it('keep a menu whose options did not change', async () => {
        const show = openSection();
        await show();
        const tags = section('filter-tag');
        const types = section('filter-type');
        settings.ContentTypesAndStatuses.TYPE_OPTIONS = ['Manga', 'Comic'] as never;

        await show();

        expect(section('filter-tag')).toBe(tags);
        expect(section('filter-type')).not.toBe(types);
    });

    it('keep listing single years when built again for a long library', async () => {
        for (let year = 2000; year < 2016; year++) {
            items[year] = { meta: { tags: [], altSources: [], added: `${year}-06-01T00:00:00.000Z` } } as unknown as Hermidata;
        }
        const show = openSection();
        await show();
        const years = options('filter-date');

        await show();

        expect(options('filter-date')).toEqual(years);
    });
});
