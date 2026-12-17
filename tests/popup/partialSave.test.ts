import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HermidataService } from '../../scripts/popup/in/service';
import { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';
import { generateHermidataHash } from '../../scripts/shared/utils/StringOutput';
import { PartialSaveError } from '../../scripts/shared/utils/dedicatedErrors';
import type { Hermidata, Settings } from '../../scripts/shared/types';

const store = vi.hoisted(() => ({ items: {} as Record<string, Hermidata> }));

vi.mock('../../scripts/shared/db/Storage', () => ({
    getAllHermidata: vi.fn(async () => store.items),
    getHermidataViaKey: vi.fn(async (key: string) => store.items[key] ? structuredClone(store.items[key]) : null),
    saveHermidata: vi.fn(async (key: string, entry: Hermidata) => { store.items[key] = structuredClone({ ...entry, id: key }); }),
    getSettings: vi.fn(async () => ({ ContentTypesAndStatuses: { TYPE_OPTIONS: ['Manga', 'Novel'] } })),
}));

vi.mock('../../scripts/popup/frontend/confirm', () => ({
    customConfirm: vi.fn().mockResolvedValue(false),
    confirmMigrationPrompt: vi.fn().mockResolvedValue(false),
}));

const settings = {
    ExtensionBehaviour: { SaveTarget: { GoogleSpreadsheet: true, BrowserBookmark: true } },
} as unknown as Settings;

const sheetFails = async () => ({ success: false as const, errors: ['Sheet sync failed: offline'] });

function createPage(chapter: number): HermidataModel {
    const page = HermidataModel.from('Novel', 'Viewing', 'Ongoing');
    page.title = 'Solo Leveling';
    page.SetUrl(`https://novels.com/solo-leveling/chapter-${chapter}`);
    page.SetChapter(chapter);
    return page;
}

const storedId = generateHermidataHash('Solo Leveling', 'Novel', 'https://novels.com/solo-leveling/chapter-4');

beforeEach(() => {
    store.items = {};
});

describe('HermidataService.saveHermidata with a failing save target', () => {
    it('keeps the stored progress and names the target that failed', async () => {
        const save = new HermidataService(settings, sheetFails).saveHermidata(createPage(4));

        await expect(save).rejects.toBeInstanceOf(PartialSaveError);
        await expect(save).rejects.toMatchObject({ failedTargets: ['Sheet sync failed: offline'] });
        expect(store.items[storedId].chapter.latest).toBe(4);
    });

    it('does not add the chapter to the history again when saving once more', async () => {
        const page = createPage(4);
        const chapters = (item: Hermidata) => item.chapter.bookmarks[item.chapter.bookmarkInUse].history.map(entry => entry.chapter);
        const sentToTargets: number[][] = [];
        const service = new HermidataService(settings, async data => { sentToTargets.push(chapters(data)); return sheetFails(); });

        await service.saveHermidata(page).catch(() => undefined);
        await service.saveHermidata(page).catch(() => undefined);

        expect(sentToTargets[1]).toEqual(sentToTargets[0]);
        expect(chapters(store.items[storedId]).filter(chapter => chapter === 4)).toHaveLength(1);
    });

    it('is a plain failure when storing failed too', async () => {
        const { saveHermidata } = await import('../../scripts/shared/db/Storage');
        vi.mocked(saveHermidata).mockRejectedValueOnce(new Error('quota'));

        const save = new HermidataService(settings, sheetFails).saveHermidata(createPage(4));

        await expect(save).rejects.toThrow('Sheet sync failed: offline');
        await expect(save).rejects.not.toBeInstanceOf(PartialSaveError);
    });
});

describe('HermidataService.saveHermidata to the save targets', () => {
    const sent: { id: string; previousId?: string }[] = [];
    const recordTargets = async (data: Hermidata, args: { previousId?: string }) => { sent.push({ id: data.id, previousId: args.previousId }); return true as const; };

    beforeEach(() => { sent.length = 0; });

    it('sends a new item with the id it is stored under, so the sheet row gets it', async () => {
        await new HermidataService(settings, recordTargets).saveHermidata(createPage(4));

        expect(sent[0].id).toBe(storedId);
    });

    it('sends the previous id along when the save changed it', async () => {
        const page = createPage(4);
        page.id = storedId;

        await new HermidataService(settings, recordTargets).saveHermidata(page, { id: 'old-manga-id', novelType: page.novelType });

        expect(sent[0]).toEqual({ id: storedId, previousId: 'old-manga-id' });
    });

    it('leaves the previous id out when it is the same', async () => {
        const page = createPage(4);
        page.id = storedId;

        await new HermidataService(settings, recordTargets).saveHermidata(page, { id: storedId, novelType: page.novelType });

        expect(sent[0].previousId).toBeUndefined();
    });
});
