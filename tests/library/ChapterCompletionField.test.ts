// "Minimum % of chapters read": a field that only takes a percentage and filters together with the other searches.

import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../scripts/rss/build', () => ({ RssBuild: class {} }));

import { FilterLogic } from '../../scripts/library/build/filterLogic';

type Logic = {
    applyChapterCompletionFilter(): void;
    allowOnlyDigits(event: InputEvent): void;
    filterInputValues(): void;
};

function type(value: string): { value: string; filtered: ReturnType<typeof vi.fn> } {
    const field = { value };
    const filtered = vi.fn();
    const logic = Object.assign(Object.create(FilterLogic.prototype), { ChapterCompletionFilter: field, filterInputValues: filtered }) as Logic;
    logic.applyChapterCompletionFilter();
    return { value: field.value, filtered };
}

function isBlocked(data: string | null): boolean {
    const preventDefault = vi.fn();
    (Object.create(FilterLogic.prototype) as Logic).allowOnlyDigits({ data, preventDefault } as unknown as InputEvent);
    return preventDefault.mock.calls.length > 0;
}

describe('the chapter completion field', () => {
    it.each([['', ''], ['0', '0'], ['75', '75'], ['100', '100'], ['101', '100'], ['750', '100']])('turns %j into %j', (typed, expected) => {
        expect(type(typed).value).toBe(expected);
    });

    it('filters along with the title and author searches instead of replacing them', () => {
        expect(type('50').filtered).toHaveBeenCalledOnce();
    });

    it.each(['e', '-', '+', '.', ',', '1e5'])('does not take %j', text => {
        expect(isBlocked(text)).toBe(true);
    });

    it.each(['7', '100', null])('takes %j ( digits, or a deletion )', text => {
        expect(isBlocked(text)).toBe(false);
    });

    it('shows the unit next to the number', () => {
        const html = readFileSync(new URL('../../pages/Library.html', import.meta.url), 'utf8');
        expect(html).toMatch(/id="ChapterCompletion-filter"[^>]*>\s*<span aria-hidden="true">%<\/span>/);
    });
});
