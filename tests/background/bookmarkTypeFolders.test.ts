// A save looks for its browser bookmark only in the folders of the item's type ( and of its old type after a type change ).

import { beforeEach, describe, expect, it, vi } from 'vitest';

type Node = { id: string; title: string; parentId?: string; url?: string; dateAdded?: number };

const tree = vi.hoisted(() => ({ nodes: [] as Node[] }));

const bookmarksApi = vi.hoisted(() => {
    let nextId = 100;
    const find = (id: string) => tree.nodes.find(n => n.id === id)!;
    return {
        getChildren: async (id: string) => tree.nodes.filter(n => n.parentId === id).map(n => ({ ...n })),
        create: async (bookmark: Omit<Node, 'id'>) => {
            const node = { ...bookmark, id: String(nextId++), dateAdded: Date.now() };
            tree.nodes.push(node);
            return { ...node };
        },
        search: async () => tree.nodes.filter(n => n.url).map(n => ({ ...n })),
        update: async (id: string, changes: Partial<Node>) => Object.assign(find(id), changes),
        move: async (id: string, to: { parentId: string }) => Object.assign(find(id), to),
    };
});

vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({
    browserApi: { bookmarks: bookmarksApi },
    ext: {
        bookmarks: {
            getTree: (cb: (nodes: unknown[]) => void) => cb([{ id: '0', title: '', children: [] }]),
            search: (_query: unknown, cb: (results: unknown[]) => void) => void bookmarksApi.search().then(cb),
        },
        tabs: { query: async () => [] },
        runtime: { getURL: (path: string) => path },
    },
}));
vi.mock('../../scripts/shared/db/Storage', () => ({
    getSettings: vi.fn(),
    getAllHermidata: vi.fn(async () => ({})),
    getGoogleSheetURL: vi.fn(async () => 'https://docs.google.com/spreadsheets/d/abc123/edit'),
}));
vi.mock('../../scripts/background/auth', () => ({ getToken: vi.fn(async () => 'token'), clearToken: vi.fn() }));
vi.mock('../../scripts/background/fuzzy', () => ({ getPageTracking: vi.fn() }));
vi.mock('../../scripts/background/tabs', () => ({ updateIcon: vi.fn() }));


import { writeToBookmarks } from '../../scripts/background/bookmarks';
import { FolderMapping } from '../../scripts/settings/build/FolderMapping';
import { defaultSettings } from '../../scripts/shared/constants';
import { getSettings } from '../../scripts/shared/db/Storage';
import { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';

function item(novelType: string, readStatus: string, chapter: number): HermidataModel {
    const model = HermidataModel.from(novelType, readStatus, 'Ongoing');
    model.title = 'Lord of the Mysteries';
    model.SetUrl(`https://example.com/${novelType.toLowerCase()}/lord-of-the-mysteries/chapter-${chapter}`);
    model.SetChapter(chapter);
    return model;
}
const bookmarks = () => tree.nodes.filter(n => n.url);
/** The folder path of a node below Other bookmarks, e.g. Hermidata/Novel/Viewing */
function pathOf(node: Node): string {
    const parent = tree.nodes.find(n => n.id === node.parentId);
    return !parent || parent.id === '2' ? '' : [pathOf(parent), parent.title].filter(Boolean).join('/');
}

beforeEach(() => {
    vi.mocked(getSettings).mockResolvedValue(defaultSettings);
    vi.stubGlobal('navigator', { userAgent: 'Chrome', language: 'en-GB' });
    tree.nodes = [{ id: '0', title: '' }, { id: '2', title: 'Other bookmarks', parentId: '0' }];
});

describe('FolderMapping.foldersOfTypes', () => {
    it('is every status folder of each type, in type order, then the default folder', () => {
        expect(FolderMapping.foldersOfTypes(['Manhwa', 'Manga'], ['Viewing', 'Finished'], defaultSettings.FolderMapping)).toEqual([
            'Hermidata/Manhwa/Viewing', 'Hermidata/Manhwa/Finished', 'Hermidata/Manga/Viewing', 'Hermidata/Manga/Finished', 'Hermidata/Unsorted',
        ]);
    });

    it('follows type aliases and overrides, without listing a folder twice', () => {
        const mapping = { ...defaultSettings.FolderMapping, typeAliases: { Manhwa: 'Manga' }, overrides: [{ type: 'Manga', status: 'Finished', path: 'Read/Done' }] };
        expect(FolderMapping.foldersOfTypes(['Manhwa', 'Manga'], ['Viewing', 'Finished'], mapping)).toEqual([
            'Hermidata/Manga/Viewing', 'Hermidata/Manga/Finished', 'Read/Done', 'Hermidata/Unsorted',
        ]);
    });
});

describe('the bookmark a save updates', () => {
    it('is not the same-titled bookmark of another type', async () => {
        await writeToBookmarks(item('Novel', 'Viewing', 544));
        await writeToBookmarks(item('Manhua', 'Viewing', 12));

        expect(bookmarks().map(b => [pathOf(b), b.url])).toEqual([
            ['Hermidata/Novel/Viewing', 'https://example.com/novel/lord-of-the-mysteries/chapter-544'],
            ['Hermidata/Manhua/Viewing', 'https://example.com/manhua/lord-of-the-mysteries/chapter-12'],
        ]);
    });

    it('is not a same-titled bookmark of the user\'s own, outside Hermidata\'s folders', async () => {
        await writeToBookmarks(item('Manhua', 'Viewing', 12));
        const own = bookmarks()[0];
        own.parentId = '2';

        await writeToBookmarks(item('Manhua', 'Viewing', 13));

        expect(own.url).toBe('https://example.com/manhua/lord-of-the-mysteries/chapter-12');
        expect(bookmarks()).toHaveLength(2);
    });

    it('is found in the folders of the old type after a type change, and moves to the new type', async () => {
        await writeToBookmarks(item('Manga', 'Viewing', 12));

        await writeToBookmarks(item('Manhua', 'Viewing', 13), { previousType: 'Manga' });

        expect(bookmarks().map(pathOf)).toEqual(['Hermidata/Manhua/Viewing']);
    });

    it('is found in any type\'s folder on a context menu save, and stays in its folder', async () => {
        await writeToBookmarks(item('Manhua', 'Viewing', 12));

        // the context menu's defaults: type Manga, status Planned
        await writeToBookmarks(item('Manga', 'Planned', 13), { statusIsDefault: true });

        expect(bookmarks().map(b => [pathOf(b), b.url])).toEqual([
            ['Hermidata/Manhua/Viewing', 'https://example.com/manga/lord-of-the-mysteries/chapter-13'],
        ]);
    });
});
