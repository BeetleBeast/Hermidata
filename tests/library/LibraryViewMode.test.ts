import { beforeEach, describe, expect, it, vi } from 'vitest';
import { feed } from '../../scripts/library/build/feed';
import { getLibraryViewMode, setLibraryViewMode } from '../../scripts/shared/db/Storage';
import type { Settings } from '../../scripts/shared/types';
import { makeLibrary, silenceConsole, stubLibraryPage } from '../bench/fixtures';

vi.mock('../../scripts/shared/db/Storage', async (importOriginal) => ({
    ...await importOriginal<typeof import('../../scripts/shared/db/Storage')>(),
    getLibraryViewMode: vi.fn(),
    setLibraryViewMode: vi.fn(async () => true),
}));

silenceConsole();

const button = () => ({ ariaPressed: 'false', dataset: {} as Record<string, string> });

function openLibrary() {
    const container = stubLibraryPage();
    const buttons = { list: button(), grid: button() };
    const byId: Record<string, unknown> = {
        '#library-entries-ViewMode-list': buttons.list,
        '#library-entries-ViewMode-grid': buttons.grid,
    };
    const stubbed = document.querySelector;
    Object.assign(document, {
        querySelector: (selector: string) => byId[selector] ?? stubbed(selector),
        querySelectorAll: () => Object.values(buttons),
    });
    return { page: new feed(makeLibrary(2), {} as Settings), container, buttons };
}

describe('library view mode', () => {
    beforeEach(() => vi.clearAllMocks());

    it('remembers the view that was picked', () => {
        const { page } = openLibrary();

        page.setGridViewMode('grid');

        expect(setLibraryViewMode).toHaveBeenCalledWith('grid');
    });

    it('opens in the remembered view', async () => {
        vi.mocked(getLibraryViewMode).mockResolvedValue('grid');
        const { page, container, buttons } = openLibrary();

        await page.restoreViewMode();
        page.build();

        expect(document.body.dataset.listMode).toBe('false');
        expect(buttons.grid.ariaPressed).toBe('true');
        expect(buttons.list.ariaPressed).toBe('false');
        expect(container.children[0].dataset.viewMode).toBe('grid');
        expect(setLibraryViewMode).not.toHaveBeenCalled();
    });

    it('opens as a list when no view was picked before', async () => {
        vi.mocked(getLibraryViewMode).mockResolvedValue(undefined);
        const { page, buttons } = openLibrary();

        await page.restoreViewMode();

        expect(document.body.dataset.listMode).toBe('true');
        expect(buttons.list.ariaPressed).toBe('true');
    });
});
