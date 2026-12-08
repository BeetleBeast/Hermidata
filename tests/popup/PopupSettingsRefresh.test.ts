// A settings change that arrives while the popup is open: new options and tag colours, without touching what is picked.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { showOptions } from '../../scripts/popup/core/externalChange';
import { TagsSystem } from '../../scripts/popup/core/Tags';

type Option = { value: string; textContent: string };

function fakeSelect(values: string[], picked: string) {
    const select = {
        options: values.map(value => ({ value, textContent: value })),
        value: picked,
        replaceChildren: vi.fn((...options: Option[]) => { select.options = options; select.value = ''; }),
    };
    return select;
}
const offered = (select: ReturnType<typeof fakeSelect>) => select.options.map(option => option.value);

beforeEach(() => {
    vi.stubGlobal('document', { querySelector: () => null, createElement: () => ({ value: '', textContent: '' }) });
});

describe('dropdown options changed elsewhere', () => {
    it('offers the new list and keeps what was picked', () => {
        const select = fakeSelect(['Manga', 'Novel'], 'Novel');

        showOptions(select as never, ['Comic', 'Manga', 'Novel']);

        expect(offered(select)).toEqual(['Comic', 'Manga', 'Novel']);
        expect(select.value).toBe('Novel');
    });

    it('keeps a picked option the settings no longer list, so a save does not change the item', () => {
        const select = fakeSelect(['Manga', 'Novel'], 'Novel');

        showOptions(select as never, ['Manga']);

        expect(offered(select)).toEqual(['Manga', 'Novel']);
        expect(select.value).toBe('Novel');
    });

    it('leaves an unchanged list alone', () => {
        const select = fakeSelect(['Manga', 'Novel'], 'Manga');

        showOptions(select as never, ['Manga', 'Novel']);

        expect(select.replaceChildren).not.toHaveBeenCalled();
    });
});

describe('tag colours changed elsewhere', () => {
    const withPills = () => {
        const tags = new TagsSystem();
        Reflect.set(tags, '_tags', new Map([['isekai', '#111111'], ['new tag', '#222222']]));
        const redraw = vi.spyOn(tags, 'replaceTags').mockImplementation(() => {});
        return { tags, redraw };
    };

    it('redraws the pills in their new colour, keeping the colour of a tag not saved yet', () => {
        const { tags, redraw } = withPills();

        tags.recolor({ isekai: '#999999' });

        expect(redraw).toHaveBeenCalledWith(['isekai', 'new tag'], { isekai: '#999999', 'new tag': '#222222' });
    });

    it('does not redraw when no pill changed colour', () => {
        const { tags, redraw } = withPills();

        tags.recolor({ isekai: '#111111', unrelated: '#333333' });

        expect(redraw).not.toHaveBeenCalled();
    });
});
