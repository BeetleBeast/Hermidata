import { describe, expect, it, vi } from 'vitest';
import type { Hermidata } from '../../scripts/shared/types';

const folder = vi.hoisted(() => ({ bookmarks: [] as { title: string; url?: string }[] }));

vi.mock('../../scripts/background/bookmarks', () => ({
    getBookmarkChildren: async () => folder.bookmarks,
}));

import { AutoSetAllHermidata } from '../../scripts/shared/utils/AutoSetAllHermidata';
import { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';

const SAVED_URL = 'https://site.com/series/solo/chapter-5';

function savedItem(): Hermidata {
    const hermidata = HermidataModel.from('Manga', 'Viewing', 'Ongoing');
    hermidata.id = 'saved';
    hermidata.title = "The Tank Won't Die";
    hermidata.meta.altTitles = ['Shi Nanai Tank'];
    hermidata.SetUrl(SAVED_URL);
    return hermidata.toJSON();
}

/** The titles the import would offer for these bookmarks */
async function offered(...bookmarks: { title: string; url?: string }[]): Promise<string[]> {
    folder.bookmarks = bookmarks;
    const importer = new AutoSetAllHermidata({ saved: savedItem() }, ['Manga', 'Novel']);
    const found = await importer.getAllPotentialHermidata('folder');
    return (found ?? []).map(hermidata => hermidata.title);
}

describe('bookmark import leaves out titles that are already saved', () => {
    it.each([
        ['the same title in other casing', "THE TANK WON'T DIE"],
        ['an alt title in other casing', 'SHI NANAI TANK'],
    ])('%s', async (_name, title) => {
        expect(await offered({ title, url: 'https://other.com/read/1' })).toEqual([]);
    });

    it('a bookmark whose address is already stored, whatever its title says', async () => {
        expect(await offered({ title: 'Something Else Entirely', url: SAVED_URL })).toEqual([]);
        expect(await offered({ title: 'Something Else Entirely', url: `${SAVED_URL}/` })).toEqual([]);
    });

    it('still offers a title that differs in punctuation', async () => {
        expect(await offered({ title: 'The Tank Won’t Die', url: 'https://other.com/read/1' }))
            .toEqual(['The Tank Won’t Die']);
    });

    it('leaves out the subfolders and anything that is not a web page', async () => {
        const titles = await offered(
            { title: 'A Subfolder' },
            { title: 'A Bookmarklet', url: 'javascript:void(0)' },
            { title: 'A Brand New Series', url: 'https://site.com/series/new/chapter-1' },
        );
        expect(titles).toEqual(['A Brand New Series']);
    });

    it('tells a folder without web pages apart from one whose pages are all saved', async () => {
        const importer = new AutoSetAllHermidata({ saved: savedItem() }, ['Manga']);
        folder.bookmarks = [{ title: 'A Subfolder' }];
        expect(await importer.getAllPotentialHermidata('folder')).toBeNull();

        folder.bookmarks = [{ title: 'Saved', url: SAVED_URL }];
        expect(await importer.getAllPotentialHermidata('folder')).toEqual([]);
    });

    it('still offers a title that is not saved', async () => {
        expect(await offered({ title: 'A Brand New Series', url: 'https://site.com/series/new/chapter-1' }))
            .toEqual(['A Brand New Series']);
    });

    it('still offers a series on the same site under another address', async () => {
        expect(await offered({ title: 'The Tank Will Die', url: 'https://site.com/series/solo/chapter-6' }))
            .toEqual(['The Tank Will Die']);
    });
});
