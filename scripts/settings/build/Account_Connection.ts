import { ext } from "../../shared/utils/BrowserCompat";
import { getElement } from "../../shared/utils/Selection";
import { DEFAULT_SHEET_NAME, isValidGoogleSheetUrl, resolveSheetName } from "../../shared/sheets/sheetConfig";
import type { SheetCheck, SheetLinkReport, SheetUnlinkedRow } from "../../shared/types";
import { Build } from "../build";

const SHEET_URL_HINT = "Go to your spreadsheet and copy the url of the sheet. It should look like this: https://docs.google.com/spreadsheets/d/< your spreadsheet id >/edit";

export class Account_Connection extends Build {

    private readonly LogOutBtn = getElement<HTMLButtonElement>("#logOut");
    private readonly accountAuthStatus = getElement<HTMLParagraphElement>("#accountAuthStatus");

    private readonly sheetCard = getElement<HTMLElement>("#googleSpreadsheetCard");
    private readonly spreadsheetInput = getElement<HTMLInputElement>("#spreadsheetUrl");
    private readonly saveUrlBtn = getElement<HTMLButtonElement>("#saveSpreadsheetUrl");
    private readonly checkUrlBtn = getElement<HTMLButtonElement>("#testSpreadsheetUrl");
    private readonly urlStatus = getElement<HTMLParagraphElement>("#statusSheetURL");

    private readonly linkRowsBtn = getElement<HTMLButtonElement>("#linkSheetRows");
    private readonly linkStatus = getElement<HTMLParagraphElement>("#sheetLinkStatus");
    private readonly unlinkedBox = getElement<HTMLDivElement>("#sheetUnlinked");
    private readonly unlinkedCount = getElement<HTMLParagraphElement>("#sheetUnlinkedCount");
    private readonly unlinkedList = getElement<HTMLUListElement>("#sheetUnlinkedList");
    private readonly restoreAllBtn = getElement<HTMLButtonElement>("#restoreAllSheetRows");
    /** The rows the last link found no item for, for "Add all to library" */
    private unlinkedRows: SheetUnlinkedRow[] = [];


    public async init() {
        await this.showStored();

        this.loadAccountAuthStatus();
        this.bindEvents();
    }
    public override async showStored() {
        const settings = await this.db.getSettings();
        this.showValue(this.spreadsheetInput, settings.AccountAndConnections.spreadsheetUrl);
        this.showValue(this.tabInput, resolveSheetName(settings.AccountAndConnections.sheetName));
        this.showSheetCard(settings.ExtensionBehaviour.SaveTarget.GoogleSpreadsheet);
    }
    /** The sheet URL and the Google account only matter while the spreadsheet is a save target. */
    private showSheetCard(enabled: boolean) {
        if (this.sheetCard) this.sheetCard.hidden = !enabled;
    }
    public async resetValues() {
        const settings = await this.db.getSettings();
        settings.AccountAndConnections.spreadsheetUrl = "";
        settings.AccountAndConnections.sheetName = DEFAULT_SHEET_NAME;
        await this.db.setSettings(settings);
        if (this.spreadsheetInput) this.spreadsheetInput.value = "";
        if (this.tabInput) this.tabInput.value = DEFAULT_SHEET_NAME;
        this.notifyUrlChanged();
    }
    private bindEvents() {

        this.LogOutBtn?.addEventListener("click", () => this.ResetLoginAuth());
        this.saveUrlBtn?.addEventListener("click", () => this.saveSpreadsheetUrl());
        this.checkUrlBtn?.addEventListener("click", () => this.testSpreadsheet());
        this.linkRowsBtn?.addEventListener("click", () => this.linkSheetRows());
        this.restoreAllBtn?.addEventListener("click", () => this.restoreSheetRows(this.unlinkedRows));
        document.addEventListener("hermidata:spreadsheet-target-changed", e => this.showSheetCard((e as CustomEvent<boolean>).detail));
    }

    private readonly tabInput = getElement<HTMLInputElement>("#spreadsheetTabName");

    /** The trimmed URL when it is a Google Sheets link; otherwise shows why not and returns null. */
    private readValidUrl(): string | null {
        const value = this.spreadsheetInput?.value.trim() ?? "";
        if (!value) { this.temporaryStatus("Please enter a URL", this.urlStatus, 2000, "var(--danger)"); return null; }
        if (!isValidGoogleSheetUrl(value)) { this.temporaryStatus(SHEET_URL_HINT, this.urlStatus, 6000, "var(--danger)"); return null; }
        return value;
    }
    /** Asks the background script to sign in if needed and open the spreadsheet and tab. Null when the form is not valid yet. */
    private async verifyForm(): Promise<{ url: string, sheetName: string, check: SheetCheck } | null> {
        const url = this.readValidUrl();
        if (!url) return null;
        const sheetName = resolveSheetName(this.tabInput?.value);

        this.setBusy(true);
        this.temporaryStatus("Checking the spreadsheet… a Google sign-in window may open.", this.urlStatus, 60000, "var(--text-muted)");
        try {
            const reply = await ext.runtime.sendMessage({ type: "VERIFY_SHEET", url, sheetName }) as SheetCheck | { error: string } | undefined;
            const check: SheetCheck = reply && "ok" in reply ? reply : { ok: false, problem: "server", message: "The background script did not answer." };
            this.loadAccountAuthStatus();   // signing in just now changes the account status
            return { url, sheetName, check };
        } finally {
            this.setBusy(false);
        }
    }
    private setBusy(busy: boolean) {
        if (this.saveUrlBtn) this.saveUrlBtn.disabled = busy;
        if (this.checkUrlBtn) this.checkUrlBtn.disabled = busy;
    }
    private showCheck(check: SheetCheck, sheetName: string, okText: string) {
        if (check.ok) this.temporaryStatus(`${okText} "${check.title}", tab "${sheetName}".`, this.urlStatus, 4000);
        else this.temporaryStatus(check.message, this.urlStatus, 8000, "var(--danger)");
    }
    /** Saves only a spreadsheet and tab that this account can actually open. */
    private async saveSpreadsheetUrl() {
        const result = await this.verifyForm();
        if (!result) return;
        if (!result.check.ok) { this.showCheck(result.check, result.sheetName, ""); return; }

        const settings = await this.db.getSettings();
        settings.AccountAndConnections.spreadsheetUrl = result.url;
        settings.AccountAndConnections.sheetName = result.sheetName;
        await this.db.setSettings(settings);
        if (this.tabInput) this.tabInput.value = result.sheetName;
        this.notifyUrlChanged();
        this.showCheck(result.check, result.sheetName, "Saved. Connected to");
    }
    private async testSpreadsheet() {
        const result = await this.verifyForm();
        if (result) this.showCheck(result.check, result.sheetName, "Connected to");
    }
    private notifyUrlChanged() {
        document.dispatchEvent(new CustomEvent("hermidata:spreadsheet-url-changed"));   // the save-target reminder re-reads
    }

    /** Asks the background to write every library item's id into its sheet row */
    private async linkSheetRows() {
        await this.runSheetLink("Linking the sheet rows… a Google sign-in window may open.", { type: "LINK_SHEET_ROWS" });
    }
    /** Asks the background to add these rows to the library as items, then link them */
    private async restoreSheetRows(rows: SheetUnlinkedRow[]) {
        if (rows.length === 0) return;
        await this.runSheetLink(`Adding ${rows.length === 1 ? `"${rows[0].title}"` : `${rows.length} rows`} to the library…`, { type: "RESTORE_SHEET_ROWS", rows });
    }
    private async runSheetLink(busyText: string, message: { type: "LINK_SHEET_ROWS" } | { type: "RESTORE_SHEET_ROWS"; rows: SheetUnlinkedRow[] }) {
        this.setLinkBusy(true);
        this.showLinkStatus(busyText);
        try {
            const reply = await ext.runtime.sendMessage(message) as SheetLinkReport | undefined;
            this.showLinkReport(reply ?? { ok: false, message: "The background script did not answer." });
            this.loadAccountAuthStatus();   // signing in just now changes the account status
        } catch (err) {
            this.showLinkReport({ ok: false, message: err instanceof Error ? err.message : String(err) });
        } finally {
            this.setLinkBusy(false);
        }
    }
    private setLinkBusy(busy: boolean) {
        for (const button of [this.linkRowsBtn, this.restoreAllBtn, ...this.unlinkedList?.querySelectorAll("button") ?? []]) {
            if (button) button.disabled = busy;
        }
    }
    private showLinkStatus(text: string, isError = false) {
        if (!this.linkStatus) return;
        this.linkStatus.textContent = text;
        this.linkStatus.dataset.state = isError ? "error" : "";
    }
    private showLinkReport(report: SheetLinkReport) {
        if (!report.ok) { this.showLinkStatus(report.message, true); return; }

        const rows = (numbers: number[]) => numbers.length === 1 ? `Row ${numbers[0]}` : `Rows ${numbers.join(", ")}`;
        const parts = [
            report.restored !== undefined ? `Added ${report.restored} ${report.restored === 1 ? "item" : "items"} to the library.` : "",
            `Linked ${report.linked} ${report.linked === 1 ? "row" : "rows"}; ${report.alreadyLinked} ${report.alreadyLinked === 1 ? "was" : "were"} linked already.`,
            report.ambiguous.length ? `${rows(report.ambiguous)} match more than one item of the same title and type, and were left as they are.` : "",
            report.duplicates.length ? `${rows(report.duplicates)} ${report.duplicates.length === 1 ? "is a second row" : "are second rows"} of an item that already has a row; you can delete ${report.duplicates.length === 1 ? "it" : "them"}.` : "",
        ];
        this.showLinkStatus(parts.filter(Boolean).join(" "));
        this.showUnlinkedRows(report.unlinked);
    }
    private showUnlinkedRows(rows: SheetUnlinkedRow[]) {
        this.unlinkedRows = rows;
        if (this.unlinkedBox) this.unlinkedBox.hidden = rows.length === 0;
        if (this.unlinkedCount) this.unlinkedCount.textContent = `${rows.length} ${rows.length === 1 ? "row matches" : "rows match"} no item in the library:`;
        this.unlinkedList?.replaceChildren(...rows.map(row => this.unlinkedRowItem(row)));
    }
    private unlinkedRowItem(row: SheetUnlinkedRow): HTMLLIElement {
        const item = document.createElement("li");
        const text = document.createElement("span");
        text.className = "sheet-row-text";
        const date = row.date ? new Date(row.date).toLocaleDateString() : "";
        const details = [row.type, row.chapter ? `ch. ${row.chapter}` : "", row.readStatus, date].filter(Boolean).join(", ");
        text.textContent = `Row ${row.rowIndex} · ${row.title}${details ? ` (${details})` : ""}`;

        const add = document.createElement("button");
        add.type = "button";
        add.className = "btn-ghost";
        add.textContent = "Add to library";
        add.addEventListener("click", () => this.restoreSheetRows([row]));

        item.append(text, add);
        return item;
    }

    private loadAccountAuthStatus() {
        ext.storage.local.get(["googleAccessToken", "googleTokenExpiry"], (items: {
            googleAccessToken?: string;
            googleTokenExpiry?: number;
        }) => {
            const error = ext.runtime.lastError;
            if (error) {
                if (this.accountAuthStatus) this.accountAuthStatus.textContent = `Could not check account status: ${error.message}`;
                return;
            }

            const isConnected = Boolean(items.googleAccessToken && items.googleTokenExpiry && items.googleTokenExpiry > Date.now());
            if (this.accountAuthStatus) {
                this.accountAuthStatus.dataset.state = isConnected ? "connected" : "signed-out";
                this.accountAuthStatus.textContent = isConnected
                    ? "Connected."
                    : "Not currently connected. Google sign-in happens automatically when saving to a spreadsheet.";
            }
            // an expired token is not a live session: there is nothing to sign out of
            if (this.LogOutBtn) this.LogOutBtn.hidden = !isConnected;
        });
    }
    private async ResetLoginAuth() {
        if (this.LogOutBtn) this.LogOutBtn.disabled = true;
        ext.storage.local.remove(["googleAccessToken", "googleTokenExpiry"], () => {
            const error = ext.runtime.lastError;
            if (error) {
                if (this.accountAuthStatus) this.accountAuthStatus.textContent = `Could not sign out: ${error.message}`;
                if (this.LogOutBtn) this.LogOutBtn.disabled = false;
                return;
            }

            if (this.accountAuthStatus) {
                this.accountAuthStatus.textContent = "Signed out. Google will reconnect automatically the next time you save to a spreadsheet.";
                this.accountAuthStatus.dataset.state = "signed-out";
            }
            if (this.LogOutBtn) this.LogOutBtn.hidden = true;
        });
    }
}