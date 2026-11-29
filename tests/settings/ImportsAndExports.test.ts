import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Hermidata } from '../../scripts/shared/types';

const state = vi.hoisted(() => ({
    library: {} as Record<string, Hermidata>,
    saved: [] as Hermidata[],
    settings: {} as unknown,
    savedSettings: undefined as unknown,
    messages: [] as string[],
    errors: [] as string[],
}));

vi.mock('../../scripts/shared/db/Storage', () => ({
    dbAccess: class {
        getAllHermidata = async () => state.library;
        setAllHermidata = async (items: Hermidata[]) => { state.saved = items; };
        getSettings = async () => state.settings;
        setSettings = async (settings: unknown) => { state.savedSettings = settings; };
    },
}));
vi.mock('../../scripts/shared/utils/ErrorMessage', () => ({
    ErrorMessage: class { text: string; constructor(text: string) { this.text = text; } sendMessage() { state.errors.push(this.text); } },
    Message: class { text: string; constructor(text: string) { this.text = text; } sendMessage() { state.messages.push(this.text); } },
    logConsoleError: vi.fn(),
}));
vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({ ext: {}, browserApi: undefined }));
vi.mock('../../scripts/popup/core/Past', () => ({ levenshteinDistance: vi.fn() }));
// the bookmark import's background helpers, which load the settings page again ( a cycle in a test )
vi.mock('../../scripts/background/bookmarks', () => ({}));

import { ImportsAndExports } from '../../scripts/settings/build/ImportsAndExports';
import { defaultSettings } from '../../scripts/shared/constants/settings';
import { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';

/** The private import handlers, as the file inputs' change events call them */
type Handlers = {
    importSettings(event: Event): Promise<void>;
    importHermidata(event: Event): Promise<void>;
};

function item(id: string, chapter: number): Hermidata {
    const hermidata = HermidataModel.from('Manga', 'Viewing', 'Ongoing');
    hermidata.id = id;
    hermidata.title = id;
    hermidata.SetChapter(chapter);
    return hermidata.toJSON();
}

function pick(content: string) {
    const input = { files: [new File([content], 'import.json')], value: 'import.json' };
    return { input, event: { target: input } as unknown as Event };
}

const readers: FakeFileReader[] = [];

/** FileReader in node: hands the file's text to onload */
class FakeFileReader {
    onload: ((e: { target: { result: string } }) => Promise<void>) | null = null;
    onerror: (() => void) | null = null;
    error = null;
    done: Promise<void> = Promise.resolve();
    readAsText(file: File) {
        this.done = file.text().then(result => this.onload?.({ target: { result } }));
        readers.push(this);
    }
}

let page: Handlers;

beforeEach(() => {
    vi.stubGlobal('document', { querySelector: () => null });
    vi.stubGlobal('FileReader', FakeFileReader);
    readers.length = 0;
    state.library = {};
    state.saved = [];
    state.settings = structuredClone(defaultSettings);
    state.savedSettings = undefined;
    state.messages = [];
    state.errors = [];
    page = new ImportsAndExports() as unknown as Handlers;
});

describe('importing a library export', () => {
    it('keeps the stored item, with its progress, and adds the new ones', async () => {
        state.library = { kept: item('kept', 40) };
        const { event } = pick(JSON.stringify({ kept: item('kept', 2), added: item('added', 1) }));

        await page.importHermidata(event);
        await readers[0].done;

        const saved = Object.fromEntries(state.saved.map(entry => [entry.id, entry]));
        expect(new HermidataModel(saved.kept).GetChapter()).toBe(40);
        expect(saved.added).toBeDefined();
        expect(state.messages).toEqual(['Imported 1 item from the file. 1 item already in your library was left unchanged, not updated from the file.']);
    });

    it('shows what is wrong with a file that is not a library export', async () => {
        const { event } = pick(JSON.stringify(defaultSettings));
        await page.importHermidata(event);
        await readers[0].done;

        expect(state.saved).toEqual([]);
        expect(state.errors[0]).toMatch(/not a library export/);
    });

    it('says nothing changed when every item in the file is already stored', async () => {
        state.library = { kept: item('kept', 40) };
        const { event } = pick(JSON.stringify({ kept: item('kept', 2) }));
        await page.importHermidata(event);
        await readers[0].done;

        expect(state.messages).toEqual(['No new items in the file. Its 1 item is already in your library and was left unchanged.']);
    });

    it('clears the input, so the same file can be picked again', async () => {
        const { input, event } = pick(JSON.stringify({ added: item('added', 1) }));
        await page.importHermidata(event);
        expect(input.value).toBe('');
    });
});

describe('importing settings', () => {
    it('refuses a library export with a clear message and stores nothing', async () => {
        const { input, event } = pick(JSON.stringify({ kept: item('kept', 40) }));
        await page.importSettings(event);

        expect(state.savedSettings).toBeUndefined();
        expect(state.errors[0]).toMatch(/library export, not settings/);
        expect(input.value).toBe('');
    });

    it('stores the known settings of a valid file', async () => {
        const { event } = pick(JSON.stringify({ ExtensionBehaviour: { EnableLightMode: true }, junk: 1 }));
        await page.importSettings(event);

        expect(state.savedSettings).toMatchObject({ ExtensionBehaviour: { EnableLightMode: true, AllowContextMenu: true } });
        expect(state.savedSettings).not.toHaveProperty('junk');
        expect(state.messages).toEqual(['Settings imported. Settings the file does not have were kept as they are.']);
    });
});
