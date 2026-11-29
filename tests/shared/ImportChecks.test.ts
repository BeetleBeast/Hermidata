import { describe, expect, it } from 'vitest';
import { ImportError, importResultText, parseHermidataImport, parseSettingsImport } from '../../scripts/shared/utils/ImportChecks';
import { defaultSettings } from '../../scripts/shared/constants/settings';
import { HermidataModel } from '../../scripts/shared/utils/HermidataSelector';

const current = () => structuredClone(defaultSettings);
const item = (title: string) => {
    const hermidata = HermidataModel.from('Manga', 'Viewing', 'Ongoing');
    hermidata.title = title;
    hermidata.id = title;
    return hermidata.toJSON();
};

describe('parseSettingsImport', () => {
    it.each([
        ['a list', []],
        ['a single value', 'Settings'],
        ['null', null],
    ])('rejects %s with a clear message', (_, json) => {
        expect(() => parseSettingsImport(json, current())).toThrow(new ImportError('This file is not a settings export.'));
    });

    it('rejects a library export and points to "Import data"', () => {
        expect(() => parseSettingsImport({ a: item('A') }, current())).toThrow(/library export, not settings/);
    });

    it('rejects a file without any known setting', () => {
        expect(() => parseSettingsImport({ hello: 'world' }, current())).toThrow('No settings were found in this file.');
    });

    it('takes known settings only, and drops unknown keys', () => {
        const imported = parseSettingsImport({
            AccountAndConnections: { spreadsheetUrl: 'https://sheet', sheetName: 'Tab' },
            injected: { evil: true },
        }, current());
        expect(imported.AccountAndConnections).toEqual({ spreadsheetUrl: 'https://sheet', sheetName: 'Tab' });
        expect(imported).not.toHaveProperty('injected');
    });

    it('keeps current settings a file from an older version does not have', () => {
        const base = current();
        base.ExtensionBehaviour.RssCheckIntervalMinutes = 45;
        const imported = parseSettingsImport({ ExtensionBehaviour: { EnableLightMode: true } }, base);
        expect(imported.ExtensionBehaviour.EnableLightMode).toBe(true);
        expect(imported.ExtensionBehaviour.RssCheckIntervalMinutes).toBe(45);
        expect(imported.FolderMapping).toEqual(base.FolderMapping);
    });

    it('rejects a section of the wrong shape', () => {
        expect(() => parseSettingsImport({ FolderMapping: 'root' }, current())).toThrow('The "FolderMapping" settings in this file are not valid.');
        expect(() => parseSettingsImport({ version: '3' }, current())).toThrow('The "version" settings in this file are not valid.');
    });
});

describe('parseHermidataImport', () => {
    it('returns the items of a library export', () => {
        const file = { A: item('A'), B: item('B') };
        expect(parseHermidataImport(file)).toEqual(file);
    });

    it.each([
        ['a list', [item('A')]],
        ['a settings export', defaultSettings],
        ['a single value', 42],
    ])('rejects %s', (_, json) => {
        expect(() => parseHermidataImport(json)).toThrow(/not a library export/);
    });

    it('rejects an empty export', () => {
        expect(() => parseHermidataImport({})).toThrow('This file holds no items.');
    });
});

describe('importResultText', () => {
    it.each([
        [3, 0, 'Imported 3 items from the file.'],
        [1, 0, 'Imported 1 item from the file.'],
        [2, 1, 'Imported 2 items from the file. 1 item already in your library was left unchanged, not updated from the file.'],
        [1, 4, 'Imported 1 item from the file. 4 items already in your library were left unchanged, not updated from the file.'],
    ])('%i added, %i kept', (added, kept, expected) => {
        expect(importResultText(added, kept, 'the file')).toBe(expected);
    });

    it('says why nothing changed when every item is already stored', () => {
        expect(importResultText(0, 5, 'the MyAnimeList file')).toBe('No new items in the MyAnimeList file. All 5 items are already in your library and were left unchanged.');
        expect(importResultText(0, 1, 'the file')).toBe('No new items in the file. Its 1 item is already in your library and was left unchanged.');
    });
});
