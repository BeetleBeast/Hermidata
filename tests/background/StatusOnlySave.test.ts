// Saving an item again at the same chapter with another read status updates the sheet and moves the bookmark.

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
import { writeToSheet } from '../../scripts/background/sheets';
import { defaultSettings } from '../../scripts/shared/constants';
import { getSettings } from '../../scripts/shared/db/Storage';
import { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';

const URL = 'https://example.com/read/solo-leveling/chapter-5';

function item(readStatus: string): HermidataModel {
    const model = HermidataModel.from('Manga', readStatus, 'Ongoing');
    model.title = 'Solo Leveling';
    model.SetUrl(URL);
    model.SetChapter(5);
    return model;
}

const bookmark = () => tree.nodes.find(n => n.url)!;
const folderOf = (node: Node) => tree.nodes.find(n => n.id === node.parentId)!.title;

beforeEach(() => {
    vi.mocked(getSettings).mockResolvedValue(defaultSettings);
    vi.stubGlobal('navigator', { userAgent: 'Chrome', language: 'en-GB' });
    tree.nodes = [{ id: '0', title: '' }, { id: '2', title: 'Other bookmarks', parentId: '0' }];
});

describe('the browser bookmark', () => {
    it('moves to the folder of the new read status', async () => {
        await writeToBookmarks(item('Viewing'));

        await writeToBookmarks(item('Finished'));

        expect(folderOf(bookmark())).toBe('Finished');
        expect(tree.nodes.filter(n => n.url)).toHaveLength(1);
    });

    it('is left alone when nothing changed', async () => {
        await writeToBookmarks(item('Viewing'));
        const before = structuredClone(tree.nodes);

        await writeToBookmarks(item('Viewing'));

        expect(tree.nodes).toEqual(before);
    });

    it('stays put when the status is only the default of a context menu save', async () => {
        await writeToBookmarks(item('Viewing'));

        await writeToBookmarks(item('Planned'), { statusIsDefault: true });

        expect(folderOf(bookmark())).toBe('Viewing');
    });
});

describe('the sheet row', () => {
    const fetchMock = vi.fn();
    const writes = () => fetchMock.mock.calls.filter(([, options]) => options.method !== 'GET');

    /** The sheet holds one row: the item as it was saved with this status */
    function sheetHolds(readStatus: string) {
        const row = item(readStatus).toInputArraySheetRow();
        const header = ['Title', 'Type', 'Chapter', 'URL', 'Status', 'Date', 'Tags', 'Notes', 'Hermidata ID'];
        fetchMock.mockImplementation(async () => new Response(JSON.stringify({ values: [header, row] }), { status: 200 }));
    }

    beforeEach(() => {
        fetchMock.mockReset();
        vi.stubGlobal('fetch', fetchMock);
    });

    it('is updated when only the read status changed', async () => {
        sheetHolds('Viewing');

        await writeToSheet(item('Finished'));

        expect(writes()).toHaveLength(1);
        expect(writes()[0][1].method).toBe('PUT');
        expect(JSON.parse(writes()[0][1].body).values[0][4]).toBe('Finished');
    });

    it('is left alone when nothing changed', async () => {
        sheetHolds('Viewing');

        await writeToSheet(item('Viewing'));

        expect(writes()).toHaveLength(0);
    });

    it('is left alone when the status is only the default of a context menu save', async () => {
        sheetHolds('Viewing');

        await writeToSheet(item('Planned'), { statusIsDefault: true });

        expect(writes()).toHaveLength(0);
    });
});
