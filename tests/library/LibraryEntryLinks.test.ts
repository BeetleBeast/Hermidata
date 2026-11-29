import { describe, expect, it } from 'vitest';
import { clickLocation, lastActivityIso } from '../../scripts/library/build/feed';
import { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';

const click = (fields: Partial<Pick<MouseEvent, 'button' | 'ctrlKey' | 'metaKey' | 'shiftKey'>> = {}) =>
    ({ button: 0, ctrlKey: false, metaKey: false, shiftKey: false, ...fields });

describe('clickLocation', () => {
    it('opens a plain click in this tab', () => {
        expect(clickLocation(click())).toBe('sameTab');
    });

    it('opens ctrl, cmd and middle clicks in a new tab, like a link', () => {
        expect(clickLocation(click({ ctrlKey: true }))).toBe('newTab');
        expect(clickLocation(click({ metaKey: true }))).toBe('newTab');
        expect(clickLocation(click({ button: 1 }))).toBe('newTab');
    });

    it('opens a shift click in a new window', () => {
        expect(clickLocation(click({ shiftKey: true }))).toBe('newWindow');
    });
});

describe('lastActivityIso', () => {
    function createEntry(updated: string, lastFetched?: string): HermidataModel {
        const entry = new HermidataModel(HermidataModel.from('Manga', 'Viewing', 'Ongoing'));
        entry.meta.updated = updated;
        if (lastFetched) entry.rss = [{ lastFetched } as never];
        return entry;
    }

    it('uses the newest feed fetch', () => {
        expect(lastActivityIso(createEntry('2026-01-01T00:00:00.000Z', '2026-11-01T00:00:00.000Z'))).toBe('2026-11-01T00:00:00.000Z');
    });

    it('falls back to the update when the feed date is broken', () => {
        expect(lastActivityIso(createEntry('2026-01-01T00:00:00.000Z', 'not a date'))).toBe('2026-01-01T00:00:00.000Z');
    });

    it('is null instead of throwing when no date is valid', () => {
        expect(lastActivityIso(createEntry('not a date'))).toBeNull();
    });
});
