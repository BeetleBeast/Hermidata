import type { Hermidata, Settings } from "../types";
import { defaultSettings } from "../constants/settings";

/*
Checks on files the user imports on the settings page, before anything is stored.
*/

/** An import the file cannot fulfil; the message is shown to the user as is */
export class ImportError extends Error {}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

const looksLikeHermidata = (value: unknown): boolean =>
    isPlainObject(value) && typeof value.title === "string" && isPlainObject(value.chapter);

/**
 * The settings to store for an imported settings file: only known settings are taken, each section merged over
 * the current one, so a file from an older version keeps the settings it does not have.
 */
export function parseSettingsImport(json: unknown, current: Settings): Settings {
    if (!isPlainObject(json)) throw new ImportError("This file is not a settings export.");
    if (Object.values(json).some(looksLikeHermidata)) {
        throw new ImportError('This file is a library export, not settings. Import it with "Import data" instead.');
    }
    const keys = (Object.keys(defaultSettings) as (keyof Settings)[]).filter(key => key in json);
    if (keys.length === 0) throw new ImportError("No settings were found in this file.");

    const merged: Record<string, unknown> = { ...current };
    for (const key of keys) merged[key] = mergeSection(key, current[key], json[key]);
    return merged as unknown as Settings;
}

function mergeSection(key: string, current: unknown, imported: unknown): unknown {
    const valid = isPlainObject(current) ? isPlainObject(imported) : typeof imported === typeof current;
    if (!valid) throw new ImportError(`The "${key}" settings in this file are not valid.`);
    return isPlainObject(current) ? { ...current, ...(imported as Record<string, unknown>) } : imported;
}

/** The items of an imported library export ( the "Export data" file ) */
export function parseHermidataImport(json: unknown): Record<string, Hermidata> {
    if (!isPlainObject(json) || !Object.values(json).every(looksLikeHermidata)) {
        throw new ImportError('This file is not a library export. Choose a file made with "Export data".');
    }
    if (Object.keys(json).length === 0) throw new ImportError("This file holds no items.");
    return json as Record<string, Hermidata>;
}
