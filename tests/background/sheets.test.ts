import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';

const ID = '1AbC-dEf_123';
const URL = `https://docs.google.com/spreadsheets/d/${ID}/edit`;
const HEADER = ['Title', 'Type', 'Chapter', 'URL', 'Status', 'Date', 'Tags', 'Notes', 'Hermidata ID'];
const ROW = ['Title', 'Novel', 1, 'https://x/ch-1', 'Viewing', '2026-01-01', 'tag', 'note', 'item-1'];

const { getGoogleSheetURL, getSettings, getAllHermidata, saveAllHermidata } = vi.hoisted(() => ({
    getGoogleSheetURL: vi.fn(),
    getSettings: vi.fn(),
    getAllHermidata: vi.fn(),
    saveAllHermidata: vi.fn(),
}));
vi.mock('../../scripts/shared/db/Storage', () => ({ getGoogleSheetURL, getSettings, getAllHermidata, saveAllHermidata }));
const { getToken, clearToken } = vi.hoisted(() => ({ getToken: vi.fn(), clearToken: vi.fn() }));
vi.mock('../../scripts/background/auth', () => ({ getToken, clearToken }));

import { handleLinkSheetRows, handleRestoreSheetRows, handleVerifySheet, verifySheet, writeToSheet } from '../../scripts/background/sheets';
import type { Hermidata, SheetUnlinkedRow } from '../../scripts/shared/types';

const fetchMock = vi.fn();
const respond = (status: number, json: unknown) => fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(json), { status }));
const entryOf = (row: unknown[]) => ({ toInputArraySheetRow: () => [...row] }) as unknown as HermidataModel;
const entry = entryOf(ROW);
/** The sheet as Google returns it: the title row, then the data rows */
const table = (...rows: unknown[][]) => ({ values: [HEADER, ...rows] });
const settingsWith = (sheetName?: string) => ({ AccountAndConnections: { spreadsheetUrl: URL, sheetName } });
const calledUrl = (call: number) => decodeURIComponent(String(fetchMock.mock.calls[call][0]));

beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    getGoogleSheetURL.mockReset().mockResolvedValue(URL);
    getSettings.mockReset().mockResolvedValue(settingsWith('Sheet1'));
    getToken.mockReset().mockResolvedValue('tok');
    clearToken.mockReset();
    getAllHermidata.mockReset().mockResolvedValue({});
    saveAllHermidata.mockReset().mockResolvedValue(undefined);
});

describe('writeToSheet', () => {
    it('reads the whole tab, unformatted, and appends below the table', async () => {
        respond(200, table());
        respond(200, {});

        await writeToSheet(entry);

        expect(calledUrl(0)).toBe(`https://sheets.googleapis.com/v4/spreadsheets/${ID}/values/'Sheet1'?valueRenderOption=UNFORMATTED_VALUE`);
        expect(calledUrl(1)).toContain(`/values/'Sheet1'!A2:append?valueInputOption=RAW`);
        expect(fetchMock.mock.calls[1][1].method).toBe('POST');
        expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ values: [ROW] });
    });

    it('overwrites the row with the same id, columns A..I', async () => {
        const olderChapter = ROW.map((cell, column) => column === 2 ? 0 : cell);
        respond(200, table(['Other', 'Novel', 3, 'https://y/ch-3', 'Viewing', '2026-01-01', '', '', 'item-2'], olderChapter));
        respond(200, {});

        await writeToSheet(entry);

        expect(calledUrl(1)).toContain(`/values/'Sheet1'!A3:I3?valueInputOption=RAW`);
        expect(fetchMock.mock.calls[1][1].method).toBe('PUT');
    });

    it('writes nothing when the row already holds the entry', async () => {
        respond(200, table(ROW));

        await writeToSheet(entry);

        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('writes nothing when the ids no longer line up with the rows, and says so', async () => {
        // A to H sorted without the id column: this item's id sits next to another title, and the item is on another row
        respond(200, table(['Other', 'Novel', 3, 'https://y/ch-3', 'Viewing', '2026-01-01', '', '', 'item-1'], [...ROW.slice(0, 8), 'item-2']));

        await expect(writeToSheet(entry)).rejects.toThrow('Row 2 of the sheet has the id of "Title" but holds "Other"');
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('uses the tab name from the settings, quoted', async () => {
        getSettings.mockResolvedValue(settingsWith('My novels'));
        respond(200, table());
        respond(200, {});

        await writeToSheet(entry);

        expect(calledUrl(0)).toContain(`/values/'My novels'?`);
        expect(calledUrl(1)).toContain(`/values/'My novels'!A2:append`);
    });

    it('falls back to Sheet1 for settings saved before the tab name existed', async () => {
        getSettings.mockResolvedValue(settingsWith(undefined));
        respond(200, table());
        respond(200, {});

        await writeToSheet(entry);

        expect(calledUrl(0)).toContain(`/values/'Sheet1'?`);
    });

    it('looks the spreadsheet up once per save, not once per request', async () => {
        respond(200, table());
        respond(200, {});

        await writeToSheet(entry);

        expect(getGoogleSheetURL).toHaveBeenCalledTimes(1);
    });

    it('fails clearly when no spreadsheet id can be found', async () => {
        getGoogleSheetURL.mockResolvedValue('');
        await expect(writeToSheet(entry)).rejects.toThrow('Spreadsheet ID not found.');
        expect(fetchMock).not.toHaveBeenCalled();
    });
});

describe('verifySheet', () => {
    const tabs = { properties: { title: 'Library' }, sheets: [{ properties: { title: 'Sheet1' } }] };

    it('asks only for titles, never for cell values', async () => {
        respond(200, tabs);
        await verifySheet('tok', URL, 'Sheet1');
        const asked = calledUrl(0);
        expect(asked).toContain(`/spreadsheets/${ID}?fields=properties.title,sheets.properties.title`);
        expect(asked).not.toContain('/values/');
    });

    it('is ok when the tab exists (an empty name means Sheet1)', async () => {
        respond(200, tabs);
        expect(await verifySheet('tok', URL, '')).toEqual({ ok: true, title: 'Library' });
    });

    it('reports a missing tab', async () => {
        respond(200, tabs);
        expect(await verifySheet('tok', URL, 'Hermidata')).toMatchObject({ ok: false, problem: 'no-tab' });
    });

    it('reports a spreadsheet the account cannot open', async () => {
        respond(403, { error: {} });
        expect(await verifySheet('tok', URL, 'Sheet1')).toMatchObject({ ok: false, problem: 'no-access' });
    });

    it('reports a network failure', async () => {
        fetchMock.mockRejectedValueOnce(new TypeError('offline'));
        expect(await verifySheet('tok', URL, 'Sheet1')).toMatchObject({ ok: false, problem: 'network' });
    });

    it('rejects a URL without an id before calling Google', async () => {
        expect(await verifySheet('tok', 'https://docs.google.com/spreadsheets/', 'Sheet1')).toMatchObject({ ok: false });
        expect(fetchMock).not.toHaveBeenCalled();
    });
});

describe('the id column', () => {
    const writes = () => fetchMock.mock.calls.filter(([, options]) => options.method !== 'GET');

    it('gets its title and is hidden on the first save after it came', async () => {
        respond(200, { values: [HEADER.slice(0, 8)] });
        respond(200, {});
        respond(200, { sheets: [{ properties: { sheetId: 0, title: 'Other' } }, { properties: { sheetId: 7, title: 'Sheet1' } }] });
        respond(200, {});
        respond(200, {});

        await writeToSheet(entry);

        expect(calledUrl(1)).toContain(`/values/'Sheet1'!I1?valueInputOption=RAW`);
        expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ values: [['Hermidata ID']] });
        expect(calledUrl(3)).toContain(`/spreadsheets/${ID}:batchUpdate`);
        expect(JSON.parse(fetchMock.mock.calls[3][1].body).requests[0].updateDimensionProperties).toEqual({
            range: { sheetId: 7, dimension: 'COLUMNS', startIndex: 8, endIndex: 9 },
            properties: { hiddenByUser: true },
            fields: 'hiddenByUser',
        });
        expect(calledUrl(4)).toContain(':append');
    });

    it('is left alone once it has its title', async () => {
        respond(200, table());
        respond(200, {});

        await writeToSheet(entry);

        expect(writes()).toHaveLength(1);
    });

    it('is put after a column of the user\'s own, which keeps its cells', async () => {
        respond(200, { values: [[...HEADER.slice(0, 8), 'Rating'], [...ROW.slice(0, 2), 0, ...ROW.slice(3, 8), 4]] });
        respond(200, {});
        respond(200, { sheets: [{ properties: { sheetId: 7, title: 'Sheet1' } }] });
        respond(200, {});
        respond(200, {});

        await writeToSheet(entry);

        expect(calledUrl(1)).toContain(`/values/'Sheet1'!J1?valueInputOption=RAW`);
        expect(JSON.parse(fetchMock.mock.calls[3][1].body).requests[0].updateDimensionProperties.range)
            .toEqual({ sheetId: 7, dimension: 'COLUMNS', startIndex: 9, endIndex: 10 });
        // the old row has no id yet: found by title and type, its rating cell skipped ( null )
        expect(calledUrl(4)).toContain(`/values/'Sheet1'!A2:J2?valueInputOption=RAW`);
        expect(JSON.parse(fetchMock.mock.calls[4][1].body)).toEqual({ values: [[...ROW.slice(0, 8), null, 'item-1']] });
    });

    it('is found by its title wherever it is', async () => {
        const header = [...HEADER.slice(0, 8), 'Rating', 'Hermidata ID'];
        respond(200, { values: [header, [...ROW.slice(0, 2), 0, ...ROW.slice(3, 8), 4, 'item-1']] });
        respond(200, {});

        await writeToSheet(entry);

        expect(writes()).toHaveLength(1);
        expect(calledUrl(1)).toContain(`/values/'Sheet1'!A2:J2?valueInputOption=RAW`);
    });

    it('does not stop the save when hiding it fails', async () => {
        respond(200, { values: [] });
        respond(200, {});
        respond(500, { error: { message: 'boom' } });
        respond(200, {});

        await writeToSheet(entry);

        expect(calledUrl(3)).toContain(':append');
    });
});

describe('linking the sheet rows', () => {
    /** A library item as far as linking reads it */
    const libraryItem = (id: string, title: string, novelType = 'Novel') =>
        ({ id, title, novelType, meta: { altTitles: [] }, chapter: { bookmarks: {} } }) as unknown as Hermidata;
    const withoutId = (title: string) => [title, 'Novel', 1, 'https://x/ch-1', 'Viewing', '2026-01-01', '', ''];
    const linkReport = async () => {
        const respondReport = vi.fn();
        await handleLinkSheetRows(respondReport);
        return respondReport.mock.calls[0][0];
    };

    it('writes the ids of every row without one in one call, and reports the rows no item matches', async () => {
        getAllHermidata.mockResolvedValue({ 'item-1': libraryItem('item-1', 'Title'), 'item-3': libraryItem('item-3', 'Third') });
        respond(200, table(withoutId('Title'), withoutId('Lost'), withoutId('Third')));
        respond(200, {});

        const report = await linkReport();

        expect(calledUrl(1)).toBe(`https://sheets.googleapis.com/v4/spreadsheets/${ID}/values:batchUpdate`);
        expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
            valueInputOption: 'RAW',
            data: [{ range: "'Sheet1'!I2", values: [['item-1']] }, { range: "'Sheet1'!I4", values: [['item-3']] }],
        });
        expect(report).toMatchObject({ ok: true, linked: 2, alreadyLinked: 0, ambiguous: [], duplicates: [] });
        expect(report.unlinked).toEqual([expect.objectContaining({ rowIndex: 3, title: 'Lost' })]);
    });

    it('writes nothing when every row is linked already', async () => {
        getAllHermidata.mockResolvedValue({ 'item-1': libraryItem('item-1', 'Title') });
        respond(200, table(ROW));

        expect(await linkReport()).toMatchObject({ ok: true, linked: 0, alreadyLinked: 1 });
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('reports a failure instead of throwing', async () => {
        respond(500, { error: { message: 'boom' } });
        expect(await linkReport()).toEqual({ ok: false, message: 'Sheets API error (500): boom' });
    });

    describe('adding rows back to the library', () => {
        const lost: SheetUnlinkedRow = { rowIndex: 3, title: 'Lost', type: 'Novel', chapter: 4, url: 'https://x/lost-4', readStatus: 'Viewing', date: '2026-12-15T13:57:08.466Z', tags: '', notes: '' };

        it('saves an item per row, then links the sheet so the rows get their ids', async () => {
            respond(200, table(withoutId('Lost')));
            respond(200, {});
            const respondReport = vi.fn();

            await handleRestoreSheetRows([lost, { ...lost, rowIndex: 9 }], respondReport);

            const saved: Hermidata[] = saveAllHermidata.mock.calls[0][0];
            // two rows of the same item add it once
            expect(saved.map(item => [item.title, item.novelType, item.import])).toEqual([['Lost', 'Novel', 'Sheet']]);
            expect(respondReport).toHaveBeenCalledWith(expect.objectContaining({ ok: true, restored: 1 }));
        });

        it('does not add an item the library has by now', async () => {
            const item = (await import('../../scripts/shared/sheets/sheetLink')).SheetLinks.itemFromRow(lost);
            getAllHermidata.mockResolvedValue({ [item.id]: item });
            respond(200, table([...withoutId('Lost').slice(0, 8), item.id]));
            const respondReport = vi.fn();

            await handleRestoreSheetRows([lost], respondReport);

            expect(saveAllHermidata).toHaveBeenCalledWith([]);
            expect(respondReport).toHaveBeenCalledWith(expect.objectContaining({ ok: true, restored: 0, alreadyLinked: 1 }));
        });
    });
});

describe('a token Google rejects', () => {
    const authHeader = (call: number) => fetchMock.mock.calls[call][1].headers.Authorization;

    it('is cleared, and the write is retried once with a new sign-in', async () => {
        getToken.mockResolvedValueOnce('revoked').mockResolvedValueOnce('fresh');
        respond(401, { error: {} });
        respond(200, table());
        respond(200, {});

        await writeToSheet(entry);

        expect(clearToken).toHaveBeenCalledTimes(1);
        expect(authHeader(0)).toBe('Bearer revoked');
        expect(authHeader(1)).toBe('Bearer fresh');
        expect(authHeader(2)).toBe('Bearer fresh');
    });

    it('fails after one retry instead of looping', async () => {
        respond(401, { error: {} });
        respond(401, { error: {} });

        await expect(writeToSheet(entry)).rejects.toThrow('re-authentication required');
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(getToken).toHaveBeenCalledTimes(2);
    });

    it('is not cleared for other errors', async () => {
        respond(500, { error: { message: 'boom' } });
        await expect(writeToSheet(entry)).rejects.toThrow('Sheets API error (500)');
        expect(clearToken).not.toHaveBeenCalled();
    });

    it('is cleared when the settings page checks the sheet, and the check retried', async () => {
        const respondCheck = vi.fn();
        respond(401, { error: {} });
        respond(200, { properties: { title: 'Library' }, sheets: [{ properties: { title: 'Sheet1' } }] });

        await handleVerifySheet(URL, 'Sheet1', respondCheck);

        expect(clearToken).toHaveBeenCalledTimes(1);
        expect(respondCheck).toHaveBeenCalledWith({ ok: true, title: 'Library' });
    });
});
