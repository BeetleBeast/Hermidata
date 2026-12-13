import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FilterLogic, type Filters } from '../../scripts/library/build/filterLogic';
import { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';
import type { Hermidata } from '../../scripts/shared/types';

vi.stubGlobal('document', { querySelector: () => null }); // the tag search mode radios: none, so 'any'

vi.mock('../../scripts/rss/build', () => ({
    RssBuild: class {},
}));

/** The private parts the tests drive, as the filter checkboxes and inputs call them */
type Logic = {
    setData(items: Record<string, Hermidata>): void;
    applyIndividualFilterToEntries(entry: HTMLDivElement, filters: Filters): void;
    getQueryItem(item: HermidataModel, query: string, queryType: 'chapter'): boolean;
    getTimeAgo(date: string): string;
};

function makeItem(id: string, edit: (item: HermidataModel) => void = () => {}): Hermidata {
    const item = HermidataModel.from('Manga', 'Viewing', 'Ongoing');
    item.id = id;
    item.title = id;
    item.source = 'site.com';
    item.meta.altSources = [];
    item.meta.tags = [];
    edit(item);
    return item.toJSON();
}

function makeLogic(...items: Hermidata[]): Logic {
    const logic = Object.assign(Object.create(FilterLogic.prototype), { maxYearBuckets: 15 }) as Logic;
    logic.setData(Object.fromEntries(items.map(item => [item.id, item])));
    return logic;
}

function isShown(logic: Logic, id: string, include: Record<string, string[]>, exclude: Record<string, string[]> = {}): boolean {
    const entry = { dataset: { id } as DOMStringMap, style: {} as CSSStyleDeclaration } as HTMLDivElement;
    logic.applyIndividualFilterToEntries(entry, { include, exclude, sort: 'Alphabetical' });
    return entry.style.display === '';
}

describe('library filters match each value in its own section only', () => {
    const tagged = makeItem('tagged', item => { item.meta.tags = ['site.com-fans']; item.source = 'other.com'; });
    const onSite = makeItem('onSite', item => { item.meta.tags = ['Ongoing']; });

    it('a tag named like a site does not pass the Site filter', () => {
        const logic = makeLogic(makeItem('tag', item => { item.meta.tags = ['site.com']; item.source = 'other.com'; }));
        expect(isShown(logic, 'tag', { Site: ['site.com'] })).toBe(false);
    });

    it('a tag named like a novel status does not pass the Novel Status filter', () => {
        const finished = makeItem('finished', item => { item.meta.novelStatus = 'Completed'; item.meta.tags = ['Ongoing']; });
        const logic = makeLogic(finished);
        expect(isShown(logic, 'finished', { 'Novel Status': ['Ongoing'] })).toBe(false);
        expect(isShown(logic, 'finished', { 'Novel Status': ['Completed'] })).toBe(true);
        expect(isShown(logic, 'finished', { 'genres-themes': ['Ongoing'] })).toBe(true);
    });

    it('a reading status does not pass the Novel Status filter', () => {
        const logic = makeLogic(onSite); // reading 'Viewing', novel status 'Ongoing'
        expect(isShown(logic, 'onSite', { 'Novel Status': ['Viewing'] })).toBe(false);
    });

    it('excludes only on the section the value belongs to', () => {
        const logic = makeLogic(tagged);
        expect(isShown(logic, 'tagged', {}, { Site: ['site.com-fans'] })).toBe(true);
        expect(isShown(logic, 'tagged', {}, { 'genres-themes': ['site.com-fans'] })).toBe(false);
    });

    it('matches a site through an alt source, and an empty alt source list still counts the main source', () => {
        const alt = makeItem('alt', item => { item.meta.altSources = ['mirror.org']; });
        const logic = makeLogic(alt, onSite);
        expect(isShown(logic, 'alt', { Site: ['mirror.org'] })).toBe(true);
        expect(isShown(logic, 'onSite', { Site: ['site.com'] })).toBe(true);
    });

    it('matches the star rating range', () => {
        const rated = makeItem('rated', item => { item.meta.starRating = 8; });
        const logic = makeLogic(rated);
        expect(isShown(logic, 'rated', { starRating: ['7', '8', '9'] })).toBe(true);
        expect(isShown(logic, 'rated', { starRating: ['1', '2'] })).toBe(false);
    });
});

describe('the saved star rating filter', () => {
    /** The filter step a first build and a rebuild both run, with a new slider on the full range */
    async function openWith(include: Record<string, string[]>) {
        let range = { min: 0, max: 10 };
        const slider = { getValue: () => range, setValue: (min: number, max: number) => { range = { min, max }; } };
        const filters: Filters = { include, exclude: {}, sort: 'Alphabetical' };
        const logic = Object.assign(Object.create(FilterLogic.prototype), {
            filters,
            selectedRange: { min: 0, max: 10 },
            StarRatingRange: { range: slider },
            applyFiltersSortAndSearchToEntries: () => {},
        }) as { setStarRatingFilter(): Promise<void> };

        await logic.setStarRatingFilter();
        return { slider, filters };
    }

    it('is put back on the slider instead of being replaced by the full range', async () => {
        const { slider, filters } = await openWith({ starRating: ['7', '8', '9'] });
        expect(slider.getValue()).toEqual({ min: 7, max: 9 });
        expect(filters.include.starRating).toEqual(['7', '8', '9']);
    });

    it('leaves the slider on the full range when none is saved', async () => {
        const { slider, filters } = await openWith({});
        expect(slider.getValue()).toEqual({ min: 0, max: 10 });
        expect(filters.include.starRating).toHaveLength(11);
    });
});

describe('the Release Date filter', () => {
    it('matches on the release date its options are built from, not the date added', () => {
        const item = makeItem('released', entry => {
            entry.meta.originalRelease = '2015-03-01T00:00:00.000Z';
            entry.meta.added = '2024-03-01T00:00:00.000Z';
        });
        const logic = makeLogic(item);
        expect(isShown(logic, 'released', { 'Release Date': ['2015'] })).toBe(true);
        expect(isShown(logic, 'released', { 'Release Date': ['2024'] })).toBe(false);
    });

    it('matches decade options once there are too many years', () => {
        const items = Array.from({ length: 16 }, (_, i) => makeItem(`y${i}`, entry => {
            entry.meta.originalRelease = `${2000 + i}-06-01T00:00:00.000Z`;
        }));
        const logic = makeLogic(...items);
        expect(isShown(logic, 'y3', { 'Release Date': ['2000s'] })).toBe(true);
        expect(isShown(logic, 'y12', { 'Release Date': ['2010s'] })).toBe(true);
    });
});

describe('the chapter completion filter', () => {
    const progress = (read: number, latest: number) => new HermidataModel(makeItem(`read-${read}`, item => {
        item.SetChapter(read);
        item.chapter.latest = latest;
    }));

    it('compares the share of chapters read, in percent', () => {
        const logic = makeLogic();
        expect(logic.getQueryItem(progress(90, 100), '80', 'chapter')).toBe(true);
        expect(logic.getQueryItem(progress(10, 100), '80', 'chapter')).toBe(false);
    });
});

describe('getTimeAgo', () => {
    const now = new Date('2026-06-15T12:00:00Z');
    const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();
    const DAY = 24 * 60 * 60 * 1000;

    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(now);
    });
    afterEach(() => vi.useRealTimers());

    it.each([
        [3 * 60 * 60 * 1000, '3h ago'],
        [2 * DAY, '2d ago'],
        [15 * DAY, '2w ago'],
        [45 * DAY, '1 month ago'],
        [340 * DAY, '11 months ago'],
        [366 * DAY, '1y ago'],
        [6 * 365.25 * DAY, '6y ago'],
        [25 * 365.25 * DAY, '25y ago'],
    ])('%i ms ago → %s', (ms, expected) => {
        expect(makeLogic().getTimeAgo(ago(ms))).toBe(expected);
    });
});
