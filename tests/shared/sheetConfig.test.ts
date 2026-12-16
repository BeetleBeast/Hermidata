import { describe, expect, it } from 'vitest';
import {
    appendRange, classifySheetCheck, columnLetter, DEFAULT_SHEET_NAME, cellRange, extractSpreadsheetId, isValidGoogleSheetUrl,
    resolveSheetName, rowRange, tableRange,
} from '../../scripts/shared/sheets/sheetConfig';

const ID = '1AbC-dEf_123';
const body = (...tabs: string[]) => ({ properties: { title: 'My library' }, sheets: tabs.map(title => ({ properties: { title } })) });

describe('isValidGoogleSheetUrl', () => {
    it.each([
        `https://docs.google.com/spreadsheets/d/${ID}/edit?pli=1&gid=0#gid=0`,
        `https://docs.google.com/spreadsheets/d/${ID}`,
    ])('accepts %s', url => expect(isValidGoogleSheetUrl(url)).toBe(true));

    it.each([
        '',
        'not a url',
        `http://docs.google.com/spreadsheets/d/${ID}/edit`,
        `https://example.com/spreadsheets/d/${ID}/edit`,
        'https://docs.google.com/document/d/abc/edit',
        'https://docs.google.com/spreadsheets/',
    ])('rejects %j', url => expect(isValidGoogleSheetUrl(url)).toBe(false));
});

describe('extractSpreadsheetId', () => {
    it('reads the id between /d/ and the next slash', () => {
        expect(extractSpreadsheetId(`https://docs.google.com/spreadsheets/d/${ID}/edit#gid=0`)).toBe(ID);
    });
    it('returns null when there is no id', () => {
        expect(extractSpreadsheetId('https://docs.google.com/spreadsheets/')).toBeNull();
    });
});

describe('resolveSheetName', () => {
    it('falls back to the default tab when empty or blank', () => {
        expect(resolveSheetName(undefined)).toBe(DEFAULT_SHEET_NAME);
        expect(resolveSheetName('   ')).toBe('Sheet1');
    });
    it('trims what the user typed', () => {
        expect(resolveSheetName('  Hermidata ')).toBe('Hermidata');
    });
});

describe('ranges', () => {
    it('read the whole tab, write data below the title row (row 2), and end a row at the id column', () => {
        expect(tableRange('Sheet1')).toBe("'Sheet1'");
        expect(appendRange('Sheet1')).toBe("'Sheet1'!A2");
        expect(rowRange('Sheet1', 7, 8)).toBe("'Sheet1'!A7:I7");
        expect(rowRange('Sheet1', 7, 10)).toBe("'Sheet1'!A7:K7");
        expect(cellRange('Sheet1', 8, 1)).toBe("'Sheet1'!I1");
        expect(cellRange('Sheet1', 27, 14)).toBe("'Sheet1'!AB14");
    });
    it('quote tab names with spaces and double any quote inside', () => {
        expect(tableRange('My novels')).toBe("'My novels'");
        expect(rowRange("Dave's list", 3, 8)).toBe("'Dave''s list'!A3:I3");
    });
    it('name columns past Z with two letters', () => {
        expect([0, 7, 8, 25, 26, 51, 52, 701, 702].map(columnLetter)).toEqual(['A', 'H', 'I', 'Z', 'AA', 'AZ', 'BA', 'ZZ', 'AAA']);
    });
});

describe('classifySheetCheck', () => {
    it('accepts a spreadsheet that has the tab, and returns its title', () => {
        expect(classifySheetCheck(200, body('Sheet1', 'Other'), 'Sheet1')).toEqual({ ok: true, title: 'My library' });
    });
    it('tab names are case sensitive, as in Google Sheets', () => {
        expect(classifySheetCheck(200, body('Sheet1'), 'sheet1')).toMatchObject({ ok: false, problem: 'no-tab' });
    });
    it('lists the tabs that do exist when the tab is missing', () => {
        const result = classifySheetCheck(200, body('Alpha', 'Beta'), 'Hermidata');
        expect(result).toMatchObject({ ok: false, problem: 'no-tab' });
        expect(!result.ok && result.message).toContain('Alpha, Beta');
    });
    it('copes with a body it cannot read', () => {
        expect(classifySheetCheck(200, null, 'Sheet1')).toMatchObject({ ok: false, problem: 'no-tab' });
    });
    it.each([
        [401, 'auth'],
        [403, 'no-access'],
        [404, 'not-found'],
        [500, 'server'],
    ])('maps HTTP %i to %s', (status, problem) => {
        expect(classifySheetCheck(status, null, 'Sheet1')).toMatchObject({ ok: false, problem });
    });
});
