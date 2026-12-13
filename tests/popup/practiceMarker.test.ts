import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BookmarkController } from '../../scripts/popup/core/Bookmark';
import { makeDefaultHermidata, makePracticeMarker } from '../../scripts/shared/constants';
import { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';
import type { Bookmark } from '../../scripts/shared/types';

beforeEach(() => vi.stubGlobal('document', { querySelector: () => null, querySelectorAll: () => [] }));
afterEach(() => vi.unstubAllGlobals());

describe('the practice marker of the popup guide', () => {
    it('is listed next to the real markers without becoming part of the item', () => {
        const hermidata = new HermidataModel(makeDefaultHermidata('Manga', 'Viewing', 'Ongoing'));
        const controller = new BookmarkController(hermidata);
        controller.showPracticeMarker(makePracticeMarker());

        const listed = (controller as unknown as { getSortedMarkers(): [string, Bookmark][] }).getSortedMarkers();
        expect(listed.map(([, marker]) => marker.label).sort()).toEqual(['Primary', 'Reread']);
        expect(Object.values(hermidata.chapter.bookmarks).map(marker => marker.label)).toEqual(['Primary']);
    });
});
