// The popup holds a working copy of the item. A change saved elsewhere has to reach it without undoing
// what the popup took from the tab or the user changed, since some actions save the whole copy.

import { describe, expect, it } from 'vitest';
import { mergeExternalChange } from '../../scripts/popup/core/externalChange';
import { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';
import type { Hermidata } from '../../scripts/shared/types';

function saved(): Hermidata {
    const model = new HermidataModel(HermidataModel.from('Manga', 'Viewing', 'Ongoing'));
    model.id = 'id';
    model.title = 'Title';
    model.SetChapter(10);
    model.SetUrl('https://example.com/10');
    model.chapter.latest = 10;
    model.meta.tags = ['Action'];
    return structuredClone(model.toJSON());
}
const marker = (item: Hermidata) => item.chapter.bookmarks[item.chapter.bookmarkInUse];

/** What the popup makes of it: the saved item with the open tab's chapter and address */
function onTab(base: Hermidata): Hermidata {
    const working = structuredClone(base);
    marker(working).current = 11;
    marker(working).url = 'https://example.com/11';
    working.chapter.latest = 11;
    return working;
}

describe('mergeExternalChange', () => {
    it('takes what changed elsewhere', () => {
        const base = saved();
        const fresh = structuredClone(base);
        fresh.meta.tags = ['Action', 'Drama'];
        fresh.meta.starRating = 9;

        const merged = mergeExternalChange(onTab(base), base, fresh);

        expect(merged.meta.tags).toEqual(['Action', 'Drama']);
        expect(merged.meta.starRating).toBe(9);
    });

    it('keeps what the popup changed itself', () => {
        const base = saved();
        const working = onTab(base);
        marker(working).color = '#123456';
        const fresh = structuredClone(base);
        marker(fresh).color = '#abcdef';
        marker(fresh).label = 'Renamed elsewhere';

        const merged = mergeExternalChange(working, base, fresh);

        expect(marker(merged).color).toBe('#123456');
        expect(marker(merged).label).toBe('Renamed elsewhere');
    });

    it('keeps the chapter and address of the tab, also when they matched what was saved', () => {
        const base = saved();
        const fresh = structuredClone(base);
        marker(fresh).current = 20;
        marker(fresh).url = 'https://example.com/20';

        for (const working of [onTab(base), structuredClone(base)]) {
            const merged = mergeExternalChange(working, base, fresh);
            expect(marker(merged).current).toBe(marker(working).current);
            expect(marker(merged).url).toBe(marker(working).url);
        }
    });

    it('adds and removes the markers added and removed elsewhere', () => {
        const base = saved();
        base.chapter.bookmarks.old = { ...structuredClone(marker(base)), id: 'old', label: 'Old' };
        const fresh = structuredClone(base);
        delete fresh.chapter.bookmarks.old;
        fresh.chapter.bookmarks.added = { ...structuredClone(marker(base)), id: 'added', label: 'Added' };

        const merged = mergeExternalChange(onTab(base), base, fresh);

        expect(Object.keys(merged.chapter.bookmarks).sort()).toEqual([base.chapter.bookmarkInUse, 'added'].sort());
    });

    it('changes none of what it was given', () => {
        const base = saved();
        const working = onTab(base);
        const fresh = structuredClone(base);
        fresh.meta.starRating = 2;
        const before = structuredClone({ base, working, fresh });

        mergeExternalChange(working, base, fresh);

        expect({ base, working, fresh }).toEqual(before);
    });
});
