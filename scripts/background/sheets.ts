import { debugLog } from "../shared/utils/Log";
import { logConsoleError } from "../shared/utils/ErrorMessage";
import { getGoogleSheetURL, getSettings } from "../shared/db/Storage";
import { appendRange, classifySheetCheck, extractSpreadsheetId, idHeaderRange, resolveSheetName, rowRange, SHEET_COLUMN_COUNT, tableRange } from "../shared/sheets/sheetConfig";
import { cellText, decideSheetWrite, ID_COLUMN_TITLE, SHEET_COLUMN, type SheetRow } from "../shared/sheets/sheetRows";
import type { InputArraySheetType, SaveTargetOptions, SheetCheck } from "../shared/types/index";
import type { HermidataModel } from "../shared/utils/HermidataSelector";
import { clearToken, getToken } from "./auth";


// CRUD
// C = Create | appendRow()
// R = Read   | readSheet()
// U = Update | updateRow()
// D = Delete | N/A

const SHEETS_API = "https://sheets.googleapis.com/v4/spreadsheets";

/** The spreadsheet and tab a write goes to, looked up once per save. */
interface SheetTarget {
    spreadsheetId: string;
    sheetName: string;
}

/** Google rejected the token ( 401 ): it is revoked or expired early */
class SheetsAuthError extends Error {}

async function apiFetch(url: string, token: string, options: RequestInit = {}): Promise<any> {
    let res: Response;
    try {
        res = await fetch(url, {
            ...options,
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
                ...options.headers,
            },
        });
    } catch (err) {
        // network failure
        throw new Error(`Network error: ${err instanceof Error ? err.message : String(err)}`);
    }

    if (!res.ok) {
        const errorBody = await res.json().catch(() => null);
        if (res.status === 401) {
            throw new SheetsAuthError("Token expired or invalid — re-authentication required.");
        }
        throw new Error(`Sheets API error (${res.status}): ${errorBody?.error?.message ?? res.statusText}`);
    }

    return res.json();
}

async function resolveTarget(): Promise<SheetTarget> {
    const spreadsheetId = extractSpreadsheetId(await getGoogleSheetURL());
    if (!spreadsheetId) throw new Error("Spreadsheet ID not found.");

    const settings = await getSettings();
    return { spreadsheetId, sheetName: resolveSheetName(settings?.AccountAndConnections.sheetName) };
}

/** Runs a Sheets call with the stored token; a token Google rejects is dropped and the call retried once after a new sign-in */
async function withFreshToken<T>(call: (token: string) => Promise<T>): Promise<T> {
    try {
        return await call(await getToken());
    } catch (err) {
        if (!(err instanceof SheetsAuthError)) throw err;
        await clearToken();
        return call(await getToken());
    }
}

export function writeToSheet(hermidata: HermidataModel, options: Pick<SaveTargetOptions, 'statusIsDefault' | 'previousId'> = {}): Promise<void> {
    return withFreshToken(token => writeRow(token, hermidata, options));
}

async function writeRow(token: string, hermidata: HermidataModel, options: Pick<SaveTargetOptions, 'statusIsDefault' | 'previousId'>): Promise<void> {
    const target = await resolveTarget();
    const { header, rows } = await readSheet(token, target);
    await ensureIdColumn(token, target, header);

    const decision = decideSheetWrite(rows, hermidata.toInputArraySheetRow(), {
        previousId: options.previousId,
        valuesAreDefault: options.statusIsDefault,
    });

    if (decision.action === "append") {
        await appendRow(token, target, decision.row);
        debugLog("Added sheet entry.");
    } else if (decision.action === "replace") {
        await updateRow(token, target, decision.rowIndex, decision.row);
        debugLog("Replaced sheet entry.");
    } else {
        debugLog("Skipping sheet entry.");
    }
}

/**
 * The first save after the id column came gives it its title and hides it. A cell the user already filled is left alone.
 * Hiding is only for looks: when it fails the save goes on.
 */
async function ensureIdColumn(token: string, target: SheetTarget, header: SheetRow): Promise<void> {
    const title = cellText(header, SHEET_COLUMN.id);
    if (title === ID_COLUMN_TITLE) return;
    if (title) {
        console.warn(`[Sheets] Cell I1 holds "${title}", not "${ID_COLUMN_TITLE}": column I is used for the item ids anyway.`);
        return;
    }

    const range = encodeURIComponent(idHeaderRange(target.sheetName));
    await apiFetch(`${SHEETS_API}/${target.spreadsheetId}/values/${range}?valueInputOption=RAW`, token, {
        method: "PUT",
        body: JSON.stringify({ values: [[ID_COLUMN_TITLE]] })
    });
    try {
        await hideIdColumn(token, target);
    } catch (err) {
        logConsoleError('[Sheets] Could not hide the id column:', err);
    }
}

async function hideIdColumn(token: string, { spreadsheetId, sheetName }: SheetTarget): Promise<void> {
    const fields = encodeURIComponent("sheets.properties(sheetId,title)");
    const spreadsheet = await apiFetch(`${SHEETS_API}/${spreadsheetId}?fields=${fields}`, token, { method: "GET" });
    const tabs: { properties?: { sheetId?: number; title?: string } }[] = spreadsheet?.sheets ?? [];
    const sheetId = tabs.find(tab => tab.properties?.title === sheetName)?.properties?.sheetId;
    if (sheetId === undefined) throw new Error(`No tab named "${sheetName}".`);

    await apiFetch(`${SHEETS_API}/${spreadsheetId}:batchUpdate`, token, {
        method: "POST",
        body: JSON.stringify({ requests: [{
            updateDimensionProperties: {
                range: { sheetId, dimension: "COLUMNS", startIndex: SHEET_COLUMN.id, endIndex: SHEET_COLUMN_COUNT },
                properties: { hiddenByUser: true },
                fields: "hiddenByUser",
            }
        }] })
    });
}

/**
 * Can this account open the spreadsheet, and does it have the tab? Used by the settings page before it saves a URL.
 * Only reads the spreadsheet's title and tab names, never its cells.
 */
export async function verifySheet(token: string, spreadsheetUrl: string, sheetNameInput: string): Promise<SheetCheck> {
    const spreadsheetId = extractSpreadsheetId(spreadsheetUrl);
    if (!spreadsheetId) return { ok: false, problem: 'not-found', message: 'That URL has no spreadsheet ID in it. Check the link.' };

    const fields = encodeURIComponent("properties.title,sheets.properties.title");
    let res: Response;
    try {
        res = await fetch(`${SHEETS_API}/${spreadsheetId}?fields=${fields}`, { headers: { Authorization: `Bearer ${token}` } });
    } catch {
        return { ok: false, problem: 'network', message: 'Could not reach Google. Check your internet connection.' };
    }
    const body = await res.json().catch(() => null);
    return classifySheetCheck(res.status, body, resolveSheetName(sheetNameInput));
}

/** Row 1 ( the column titles ) and the data rows below it. Unformatted, so a chapter number reads back as the number written. */
async function readSheet(token: string, { spreadsheetId, sheetName }: SheetTarget): Promise<{ header: SheetRow; rows: SheetRow[] }> {
    const range = encodeURIComponent(tableRange(sheetName));
    const data = await apiFetch(`${SHEETS_API}/${spreadsheetId}/values/${range}?valueRenderOption=UNFORMATTED_VALUE`, token, { method: "GET" });

    const [header = [], ...rows]: SheetRow[] = data.values ?? [];
    return { header, rows };
}
async function appendRow(token: string, { spreadsheetId, sheetName }: SheetTarget, dataArray: InputArraySheetType): Promise<void> {
    const range = encodeURIComponent(appendRange(sheetName));
    await apiFetch(`${SHEETS_API}/${spreadsheetId}/values/${range}:append?valueInputOption=RAW`, token, {
        method: "POST",
        body: JSON.stringify({ values: [dataArray] })
    });
}
async function updateRow(token: string, { spreadsheetId, sheetName }: SheetTarget, rowIndex: number, dataArray: InputArraySheetType): Promise<void> {
    const range = encodeURIComponent(rowRange(sheetName, rowIndex));
    await apiFetch(`${SHEETS_API}/${spreadsheetId}/values/${range}?valueInputOption=RAW`, token, {
        method: "PUT",
        body: JSON.stringify({ values: [dataArray] })
    });
}

/** Message handler for the settings page: signs in if needed, then checks the spreadsheet and tab. */
export async function handleVerifySheet(url: string, sheetName: string, respond: (check: SheetCheck) => void): Promise<void> {
    try {
        const check = await verifySheet(await getToken(), url, sheetName);
        // 'auth' is Google rejecting the token: drop it and check once more after a new sign-in
        if (check.ok || check.problem !== 'auth') return respond(check);
        await clearToken();
        respond(await verifySheet(await getToken(), url, sheetName));
    } catch (err) {
        respond({ ok: false, problem: 'auth', message: `Google sign-in did not finish: ${err instanceof Error ? err.message : String(err)}` });
    }
}
