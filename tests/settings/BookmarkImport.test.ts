import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../scripts/shared/db/Storage', () => ({
    dbAccess: class {
        getAllHermidata = async () => ({});
        getSettings = async () => ({ ContentTypesAndStatuses: { TYPE_OPTIONS: ['Manga'] } });
    },
}));
vi.mock('../../scripts/shared/utils/ErrorMessage', () => ({ ErrorMessage: class {}, Message: class {}, logConsoleError: vi.fn() }));
vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({ ext: {}, browserApi: undefined }));
vi.mock('../../scripts/popup/core/Past', () => ({ levenshteinDistance: vi.fn() }));
// the bookmark import's background helpers, which load the settings page again ( a cycle in a test )
vi.mock('../../scripts/background/bookmarks', () => ({}));

import { ImportsAndExports } from '../../scripts/settings/build/ImportsAndExports';
import { AutoSetAllHermidata } from '../../scripts/shared/utils/AutoSetAllHermidata';

type Page = {
    folderPicker: { selectedId: string | null };
    temporaryStatus(text: string): void;
    massImportFromBookmarkFolderBtnClick(): Promise<void>;
};

let page: Page;
let shown: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
    vi.stubGlobal('document', { querySelector: () => null });
    page = new ImportsAndExports() as unknown as Page;
    shown = vi.spyOn(page, 'temporaryStatus').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

const find = async () => { await page.massImportFromBookmarkFolderBtnClick(); };

describe('finding the bookmarks of the picked folder', () => {
    it('asks for a folder first', async () => {
        const search = vi.spyOn(AutoSetAllHermidata.prototype, 'getAllPotentialHermidata');
        page.folderPicker = { selectedId: null };

        await find();

        expect(search).not.toHaveBeenCalled();
        expect(shown).toHaveBeenLastCalledWith('Choose a bookmark folder first.', null);
    });

    it.each([
        ['the folder has no web pages', null, 'That folder has no web bookmarks of its own.'],
        ['everything in it is saved', [], 'Every bookmark in that folder is already in your library.'],
    ])('says so when %s', async (_why, found, message) => {
        const search = vi.spyOn(AutoSetAllHermidata.prototype, 'getAllPotentialHermidata').mockResolvedValue(found);
        page.folderPicker = { selectedId: '11' };

        await find();

        expect(search).toHaveBeenCalledWith('11');
        expect(shown.mock.lastCall?.[0]).toBe(message);
    });
});
