import { debugLog } from "../shared/utils/Log";
import { logConsoleError } from "../shared/utils/ErrorMessage";
import { getAllHermidata, getGoogleSheetURL, getSettings, saveAllHermidata } from "../shared/db/Storage";
import { appendRange, cellRange, classifySheetCheck, extractSpreadsheetId, resolveSheetName, rowRange, tableRange } from "../shared/sheets/sheetConfig";
import { itemFromSheetRow, planSheetLinks } from "../shared/sheets/sheetLink";
import { decideSheetWrite, findIdColumn, ID_COLUMN_TITLE } from "../shared/sheets/sheetRows";
import type { Hermidata, SaveTargetOptions, SheetCheck, SheetIdLink, SheetLinkPlan, SheetLinkReport, SheetRow, SheetUnlinkedRow, SheetValues } from "../shared/types/index";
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
    const idColumn = await ensureIdColumn(token, target, header, rows);

    const entry = hermidata.toInputArraySheetRow();
    const decision = decideSheetWrite(rows, entry, idColumn, {
        previousId: options.previousId,
        valuesAreDefault: options.statusIsDefault,
    });

    if (decision.action === "append") {
        await appendRow(token, target, decision.row);
        debugLog("Added sheet entry.");
    } else if (decision.action === "replace") {
        await updateRow(token, target, decision.rowIndex, decision.row);
        debugLog("Replaced sheet entry.");
    } else if (decision.action === "outOfLine") {
        throw new Error(`Row ${decision.rowIndex} of the sheet has the id of "${entry[0]}" but holds "${decision.rowTitle}", `
            + `and "${entry[0]}" is on another row: the hidden "${ID_COLUMN_TITLE}" column no longer lines up with the rows `
            + `(was a range sorted without it?). Nothing was written to the sheet.`);
    } else {
        debugLog("Skipping sheet entry.");
    }
}

/**
 * The column with the item ids. A sheet without one gets it in its first empty column from I on: titled and hidden.
 * Hiding is only for looks: when it fails the save goes on.
 */
async function ensureIdColumn(token: string, target: SheetTarget, header: SheetRow, rows: readonly SheetRow[]): Promise<number> {
    const { column, isNew } = findIdColumn(header, rows);
    if (!isNew) return column;

    const range = encodeURIComponent(cellRange(target.sheetName, column, 1));
    await apiFetch(`${SHEETS_API}/${target.spreadsheetId}/values/${range}?valueInputOption=RAW`, token, {
        method: "PUT",
        body: JSON.stringify({ values: [[ID_COLUMN_TITLE]] })
    });
    try {
        await hideColumn(token, target, column);
    } catch (err) {
        logConsoleError('[Sheets] Could not hide the id column:', err);
    }
    return column;
}

async function hideColumn(token: string, { spreadsheetId, sheetName }: SheetTarget, column: number): Promise<void> {
    const fields = encodeURIComponent("sheets.properties(sheetId,title)");
    const spreadsheet = await apiFetch(`${SHEETS_API}/${spreadsheetId}?fields=${fields}`, token, { method: "GET" });
    const tabs: { properties?: { sheetId?: number; title?: string } }[] = spreadsheet?.sheets ?? [];
    const sheetId = tabs.find(tab => tab.properties?.title === sheetName)?.properties?.sheetId;
    if (sheetId === undefined) throw new Error(`No tab named "${sheetName}".`);

    await apiFetch(`${SHEETS_API}/${spreadsheetId}:batchUpdate`, token, {
        method: "POST",
        body: JSON.stringify({ requests: [{
            updateDimensionProperties: {
                range: { sheetId, dimension: "COLUMNS", startIndex: column, endIndex: column + 1 },
                properties: { hiddenByUser: true },
                fields: "hiddenByUser",
            }
        }] })
    });
}

/** Writes the id of each library item into its sheet row, for every row without one, in one call */
export function linkSheetRows(): Promise<SheetLinkPlan> {
    return withFreshToken(linkRows);
}

async function linkRows(token: string): Promise<SheetLinkPlan> {
    const target = await resolveTarget();
    const { header, rows } = await readSheet(token, target);
    const idColumn = await ensureIdColumn(token, target, header, rows);

    const plan = planSheetLinks(rows, idColumn, Object.values(await getAllHermidata()));
    if (plan.links.length) await writeIds(token, target, idColumn, plan.links);
    debugLog(`[Sheets] Linked ${plan.links.length} rows; ${plan.unlinked.length} match no item.`);
    return plan;
}

/**
 * Adds sheet rows that match no item back to the library, then links the sheet again so they get their ids.
 * A row whose item is in the library by now is not added twice. Returns how many items were added.
 */
export async function restoreSheetRows(rows: readonly SheetUnlinkedRow[]): Promise<number> {
    const library = await getAllHermidata();
    const added = new Map<string, Hermidata>();
    for (const row of rows) {
        const item = itemFromSheetRow(row);
        if (!library[item.id] && !added.has(item.id)) added.set(item.id, item);
    }
    await saveAllHermidata([...added.values()]);
    return added.size;
}

const toReport = ({ links, ...plan }: SheetLinkPlan, restored?: number): SheetLinkReport =>
    ({ ok: true, linked: links.length, ...plan, ...(restored === undefined ? {} : { restored }) });
const failedReport = (err: unknown): SheetLinkReport => ({ ok: false, message: err instanceof Error ? err.message : String(err) });

/** Message handler for the settings page: links the sheet rows */
export async function handleLinkSheetRows(respond: (report: SheetLinkReport) => void): Promise<void> {
    try {
        respond(toReport(await linkSheetRows()));
    } catch (err) {
        logConsoleError('[Sheets] Linking the sheet rows failed:', err);
        respond(failedReport(err));
    }
}

/** Message handler for the settings page: adds rows back to the library and links them */
export async function handleRestoreSheetRows(rows: SheetUnlinkedRow[], respond: (report: SheetLinkReport) => void): Promise<void> {
    try {
        const restored = await restoreSheetRows(rows);
        respond(toReport(await linkSheetRows(), restored));
    } catch (err) {
        logConsoleError('[Sheets] Adding the sheet rows to the library failed:', err);
        respond(failedReport(err));
    }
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

/** Row 1 ( the column titles ) and the data rows below it, in every column. Unformatted, so a chapter number reads back as the number written. */
async function readSheet(token: string, { spreadsheetId, sheetName }: SheetTarget): Promise<{ header: SheetRow; rows: SheetRow[] }> {
    const range = encodeURIComponent(tableRange(sheetName));
    const data = await apiFetch(`${SHEETS_API}/${spreadsheetId}/values/${range}?valueRenderOption=UNFORMATTED_VALUE`, token, { method: "GET" });

    const [header = [], ...rows]: SheetRow[] = data.values ?? [];
    return { header, rows };
}
async function appendRow(token: string, { spreadsheetId, sheetName }: SheetTarget, dataArray: SheetValues): Promise<void> {
    const range = encodeURIComponent(appendRange(sheetName));
    await apiFetch(`${SHEETS_API}/${spreadsheetId}/values/${range}:append?valueInputOption=RAW`, token, {
        method: "POST",
        body: JSON.stringify({ values: [dataArray] })
    });
}
async function writeIds(token: string, { spreadsheetId, sheetName }: SheetTarget, idColumn: number, links: readonly SheetIdLink[]): Promise<void> {
    await apiFetch(`${SHEETS_API}/${spreadsheetId}/values:batchUpdate`, token, {
        method: "POST",
        body: JSON.stringify({
            valueInputOption: "RAW",
            data: links.map(({ rowIndex, id }) => ({ range: cellRange(sheetName, idColumn, rowIndex), values: [[id]] })),
        })
    });
}
async function updateRow(token: string, { spreadsheetId, sheetName }: SheetTarget, rowIndex: number, dataArray: SheetValues): Promise<void> {
    const range = encodeURIComponent(rowRange(sheetName, rowIndex, dataArray.length - 1));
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
