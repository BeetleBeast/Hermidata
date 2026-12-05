// The library's status sections ( the novel's and the reader's ) and the Release Date options, as setFilter builds
// them and FilterLogic matches them. The test environment has no DOM, so the built nodes come from a small fake.

import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import type { Hermidata, Settings } from '../../scripts/shared/types';

class FakeNode {
    readonly children: FakeNode[] = [];
    readonly dataset: Record<string, string> = {};
    readonly classList = { add: () => {} };
    id = '';
    textContent = '';
    append(...nodes: FakeNode[]) { this.children.push(...nodes); }
    appendChild(node: FakeNode) { this.children.push(node); }
}

vi.stubGlobal('document', {
    querySelector: () => null,   // the tag search mode radios: none, so 'any'
    createElement: () => new FakeNode(),
});

vi.mock('../../scripts/rss/build', () => ({
    RssBuild: class {},
}));

import { FilterLogic, type Filters } from '../../scripts/library/build/filterLogic';
import { filter } from '../../scripts/library/build/setFilter';
import { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';
import { defaultSettings } from '../../scripts/shared/constants/settings';

/** The private parts the tests drive */
type Logic = {
    setData(items: Record<string, Hermidata>): void;
    applyIndividualFilterToEntries(entry: HTMLDivElement, filters: Filters): void;
};
type Builder = {
    settings: Settings;
    setData(items: Record<string, Hermidata>): void;
    buildNovelStatusCheckbox(): FakeNode;
    buildReadingStatusCheckbox(): FakeNode;
    generateDateFilterSection(): string[];
};

function makeItem(id: string, readStatus: string, novelStatus: string, originalRelease?: string): Hermidata {
    const item = HermidataModel.from('Manga', readStatus, novelStatus);
    item.id = id;
    item.title = id;
    item.source = 'site.com';
    item.meta.altSources = [];
    item.meta.tags = [];
    if (originalRelease) item.meta.originalRelease = originalRelease;
    return item.toJSON();
}

function makeLogic(...items: Hermidata[]): Logic {
    const logic = Object.assign(Object.create(FilterLogic.prototype), { maxYearBuckets: 15 }) as Logic;
    logic.setData(Object.fromEntries(items.map(item => [item.id, item])));
    return logic;
}

function makeBuilder(...items: Hermidata[]): Builder {
    const builder = Object.assign(Object.create(filter.prototype), { maxYearBuckets: 15, settings: structuredClone(defaultSettings) }) as Builder;
    builder.setData(Object.fromEntries(items.map(item => [item.id, item])));
    return builder;
}

function isShown(logic: Logic, id: string, include: Record<string, string[]>, exclude: Record<string, string[]> = {}): boolean {
    const entry = { dataset: { id } as DOMStringMap, style: {} as CSSStyleDeclaration } as HTMLDivElement;
    logic.applyIndividualFilterToEntries(entry, { include, exclude, sort: 'Alphabetical' });
    return entry.style.display === '';
}

/** The checkboxes of a built section: [ list item [ checkbox, label ] ] */
function checkboxes(section: FakeNode): FakeNode[] {
    return section.children.map(listItem => listItem.children[0]);
}

describe('the Reading Status filter', () => {
    const reading = makeItem('reading', 'Viewing', 'Ongoing');
    const done = makeItem('done', 'Finished', 'Completed');

    it('matches the reading status of the marker in use', () => {
        const logic = makeLogic(reading, done);
        expect(isShown(logic, 'reading', { 'Reading Status': ['Viewing'] })).toBe(true);
        expect(isShown(logic, 'done', { 'Reading Status': ['Viewing'] })).toBe(false);
        expect(isShown(logic, 'done', {}, { 'Reading Status': ['Finished'] })).toBe(false);
    });

    it('does not match on the novel status, and the Novel Status filter does not match on it', () => {
        const logic = makeLogic(reading);
        expect(isShown(logic, 'reading', { 'Reading Status': ['Ongoing'] })).toBe(false);
        expect(isShown(logic, 'reading', { 'Novel Status': ['Viewing'] })).toBe(false);
        expect(isShown(logic, 'reading', { 'Novel Status': ['Ongoing'], 'Reading Status': ['Viewing'] })).toBe(true);
    });

    it('is built from the reading statuses, and each option filters its own section', () => {
        const builder = makeBuilder(reading, done);
        const options = checkboxes(builder.buildReadingStatusCheckbox());

        expect(options.map(cb => cb.dataset.value)).toEqual(defaultSettings.ContentTypesAndStatuses.STATUS_OPTIONS);
        expect(new Set(options.map(cb => cb.dataset.filterType))).toEqual(new Set(['Reading Status']));

        // the option a user clicks is what the filter matches
        const viewing = options.find(cb => cb.dataset.value === 'Viewing')!;
        const logic = makeLogic(reading, done);
        expect(isShown(logic, 'reading', { [viewing.dataset.filterType]: [viewing.dataset.value] })).toBe(true);
        expect(isShown(logic, 'done', { [viewing.dataset.filterType]: [viewing.dataset.value] })).toBe(false);
    });

    it('keeps the Novel Status section on the novel statuses, with ids that do not clash with the reading ones', () => {
        const builder = makeBuilder(reading);
        const novel = builder.buildNovelStatusCheckbox();
        const read = builder.buildReadingStatusCheckbox();

        expect(checkboxes(novel).map(cb => cb.dataset.value)).toEqual(defaultSettings.ContentTypesAndStatuses.NOVEL_STATUS_OPTIONS);
        expect(new Set(checkboxes(novel).map(cb => cb.dataset.filterType))).toEqual(new Set(['Novel Status']));

        const ids = [...novel.children, ...read.children].flatMap(listItem => [listItem.id, ...listItem.children.map(child => child.id)]);
        expect(new Set(ids).size).toBe(ids.length);
    });
});

describe('the Release Date options', () => {
    const released = (years: number[], unknown = false) => [
        ...years.map(year => makeItem(`y${year}`, 'Viewing', 'Ongoing', `${year}-06-01T00:00:00.000Z`)),
        ...(unknown ? [makeItem('unknown', 'Viewing', 'Ongoing')] : []),
    ];

    it('lists single years newest first, including years before 2021', () => {
        const builder = makeBuilder(...released([2012, 2024, 2015, 2019, 2022]));
        expect(builder.generateDateFilterSection()).toEqual(['2024', '2022', '2019', '2015', '2012']);
    });

    it('lists decades as "1990s" newest first once there are too many years, and the decade filter matches', () => {
        const years = [1975, 1992, 1998, ...Array.from({ length: 14 }, (_, i) => 2006 + i)];
        const items = released(years);
        expect(makeBuilder(...items).generateDateFilterSection()).toEqual(['2010s', '2000s', '1990s', '1970s']);

        const logic = makeLogic(...items);
        expect(isShown(logic, 'y1992', { 'Release Date': ['1990s'] })).toBe(true);
        expect(isShown(logic, 'y1975', { 'Release Date': ['1990s'] })).toBe(false);
    });
});

describe('the chapter completion box', () => {
    const html = readFileSync(new URL('../../pages/Library.html', import.meta.url), 'utf8');
    const label = html.match(/<h4 id="ChapterCompletion-filter-label">([^<]*)<\/h4>/)?.[1] ?? '';
    const input = html.match(/<input id="ChapterCompletion-filter"[^>]*>/)?.[0] ?? '';
    const percentField = html.match(/<div class="percent-field">([\s\S]*?)<\/div>/)?.[1] ?? '';

    it('has a short label, so it is not cut off', () => {
        expect(label).toBe('chapters read');
    });

    it('says it is a percentage, as the filter compares one', () => {
        expect(input).toMatch(/title="[^"]*percent[^"]*"/);
        expect(percentField).toContain('id="ChapterCompletion-filter"');
        expect(percentField).toMatch(/<span[^>]*>%<\/span>/);
    });

    it('takes 0 to 100 in whole steps', () => {
        expect(input).toContain('min="0"');
        expect(input).toContain('max="100"');
        expect(input).toContain('step="1"');
    });
});

describe('the status filter sections', () => {
    const html = readFileSync(new URL('../../pages/Library.html', import.meta.url), 'utf8');

    it('are labelled apart, and each button names the section its options filter', () => {
        expect(html).toContain('<h4 id="NovelStatus-filter-label">Novel Status</h4>');
        expect(html).toContain('<h4 id="ReadingStatus-filter-label">Reading Status</h4>');
        expect(html).toMatch(/id="ReadingStatus-filter"[^>]*data-filter-type="Reading Status"[^>]*popovertarget="ReadingStatus-dialog"/);
        expect(html).toContain('<div id="ReadingStatus-dialog"');
    });
});
