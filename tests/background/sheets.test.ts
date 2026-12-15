import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';

const ID = '1AbC-dEf_123';
const URL = `https://docs.google.com/spreadsheets/d/${ID}/edit`;
const HEADER = ['Title', 'Type', 'Chapter', 'URL', 'Status', 'Date', 'Tags', 'Notes', 'ID'];
const ROW = ['Title', 'Novel', 1, 'https://x/ch-1', 'Viewing', '2026-01-01', 'tag', 'note', 'item-1'];

const { getGoogleSheetURL, getSettings } = vi.hoisted(() => ({
    getGoogleSheetURL: vi.fn(),
    getSettings: vi.fn(),
}));
vi.mock('../../scripts/shared/db/Storage', () => ({ getGoogleSheetURL, getSettings }));
const { getToken, clearToken } = vi.hoisted(() => ({ getToken: vi.fn(), clearToken: vi.fn() }));
vi.mock('../../scripts/background/auth', () => ({ getToken, clearToken }));

import { handleVerifySheet, verifySheet, writeToSheet } from '../../scripts/background/sheets';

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
});

describe('writeToSheet', () => {
    it('reads the title row and the data down to column I, unformatted, and appends below the table', async () => {
        respond(200, table());
        respond(200, {});

        await writeToSheet(entry);

        expect(calledUrl(0)).toBe(`https://sheets.googleapis.com/v4/spreadsheets/${ID}/values/'Sheet1'!A1:I?valueRenderOption=UNFORMATTED_VALUE`);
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

    it('uses the tab name from the settings, quoted', async () => {
        getSettings.mockResolvedValue(settingsWith('My novels'));
        respond(200, table());
        respond(200, {});

        await writeToSheet(entry);

        expect(calledUrl(0)).toContain(`/values/'My novels'!A1:I`);
        expect(calledUrl(1)).toContain(`/values/'My novels'!A2:append`);
    });

    it('falls back to Sheet1 for settings saved before the tab name existed', async () => {
        getSettings.mockResolvedValue(settingsWith(undefined));
        respond(200, table());
        respond(200, {});

        await writeToSheet(entry);

        expect(calledUrl(0)).toContain(`'Sheet1'!A1:I`);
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
        expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ values: [['ID']] });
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

    it('does not stop the save when hiding it fails', async () => {
        respond(200, { values: [] });
        respond(200, {});
        respond(500, { error: { message: 'boom' } });
        respond(200, {});

        await writeToSheet(entry);

        expect(calledUrl(3)).toContain(':append');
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
