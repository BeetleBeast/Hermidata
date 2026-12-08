import { describe, expect, it } from 'vitest';
import { BookmarkMerge } from '../../scripts/shared/migration/Hermidata';
import { generateBookmarkId } from '../../scripts/shared/utils/StringOutput';
import type { Bookmark } from '../../scripts/shared/types';

const PRIMARY = generateBookmarkId('Primary');
const OLD = '2025-01-01T00:00:00.000Z';
const NEW = '2026-01-01T00:00:00.000Z';

function marker(over: Partial<Bookmark> = {}): Bookmark {
    return {
        version: 6, id: generateBookmarkId(over.label ?? 'Primary'), current: 10, history: [], readStatus: 'Viewing',
        label: 'Primary', color: 'blue', note: '', createdAt: OLD, updatedAt: OLD, lastUsedAt: OLD, isPrimary: true,
        scrollPosition: 0, url: 'https://mangafire.to/read/series/chapter-10', ...over,
    };
}
const merge = (a: Bookmark, b: Bookmark) => BookmarkMerge.merge({ [a.id]: a }, { [b.id]: b });

describe('BookmarkMerge with the same marker name on both entries', () => {
    const behind = marker({ current: 18, history: [{ chapter: 18, at: OLD }], url: 'https://mangafire.to/ch-18', scrollPosition: 5, note: 'from the manhua' });
    const ahead = marker({ current: 21.4, history: [{ chapter: 21.4, at: NEW }], url: 'https://www.mangafire.to/ch-21', scrollPosition: 900, createdAt: NEW, updatedAt: NEW, lastUsedAt: NEW });

    it('makes one marker with the further chapter, its link and both histories, whichever entry is kept', () => {
        for (const merged of [merge(behind, ahead), merge(ahead, behind)]) {
            expect(Object.keys(merged)).toEqual([PRIMARY]);
            expect(merged[PRIMARY]).toMatchObject({
                current: 21.4, url: 'https://www.mangafire.to/ch-21', scrollPosition: 900,
                history: [{ chapter: 18, at: OLD }, { chapter: 21.4, at: NEW }],
                createdAt: OLD, updatedAt: NEW, lastUsedAt: NEW, note: 'from the manhua', isPrimary: true,
            });
        }
    });

    it('keeps the other link as its own marker when it is on another site', () => {
        const elsewhere = marker({ current: 50, history: [{ chapter: 0, at: NEW }], url: 'https://weebcentral.com/chapters/50', updatedAt: NEW });

        const merged = merge(behind, elsewhere);

        const other = generateBookmarkId('Primary (mangafire.to)');
        expect(Object.keys(merged)).toEqual([PRIMARY, other]);
        expect(merged[PRIMARY]).toMatchObject({ current: 50, url: 'https://weebcentral.com/chapters/50', isPrimary: true });
        expect(merged[other]).toMatchObject({ id: other, label: 'Primary (mangafire.to)', current: 18, url: 'https://mangafire.to/ch-18', isPrimary: false });
    });

    // "read up to" is the last history entry, so the furthest chapter has to end up there
    it('ends the history on the furthest chapter, even when a lower one was read later', () => {
        const furthest = marker({ current: 50, history: [], updatedAt: OLD });
        const later = marker({ current: 43, history: [{ chapter: 43, at: NEW }] });

        expect(merge(furthest, later)[PRIMARY].history).toEqual([{ chapter: 43, at: NEW }, { chapter: 50, at: NEW }]);
    });

    it('lists a chapter both histories have once', () => {
        const a = marker({ current: 3, history: [{ chapter: 1, at: OLD }, { chapter: 3, at: OLD }] });
        const b = marker({ current: 3, history: [{ chapter: 1, at: NEW }, { chapter: 3, at: NEW }] });

        expect(merge(a, b)[PRIMARY].history).toEqual([{ chapter: 1, at: NEW }, { chapter: 3, at: NEW }]);
    });

    it('takes the link of the other marker when the further one has none', () => {
        const merged = merge(marker({ current: 30, url: '' }), behind);

        expect(Object.keys(merged)).toEqual([PRIMARY]);
        expect(merged[PRIMARY]).toMatchObject({ current: 30, url: 'https://mangafire.to/ch-18', scrollPosition: 5 });
    });
});

describe('BookmarkMerge with different marker names', () => {
    it('keeps both, with only the kept entry\'s marker as primary', () => {
        const kept = marker();
        const reread = marker({ label: 'Re-read' });

        const merged = merge(kept, reread);

        expect(Object.values(merged).map(m => [m.label, m.isPrimary])).toEqual([['Primary', true], ['Re-read', false]]);
        expect(reread.isPrimary).toBe(true); // the entries being merged are not changed: the dialog previews a merge
    });
});
