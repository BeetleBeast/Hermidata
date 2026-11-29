import { browserApi, ext } from "../../shared/utils/BrowserCompat";
import type { AnyNovelType, AnyReadStatus, Hermidata, RawFeed } from "../../shared/types";
import type { quickBackup, Settings } from "../../shared/types/settings"
import { getElement } from "../../shared/utils/Selection";

import { Build } from "../build";
import { AutoSetAllHermidata } from "../../shared/utils/AutoSetAllHermidata";
import { levenshteinDistance } from "../../popup/core/Past";
import { generateHermidataHash, normalizeTag, TrimTitle } from "../../shared/utils/StringOutput";
import { HermidataModel } from "../../shared/utils/HermidataSelector";
import { ErrorMessage, Message } from "../../shared/utils/ErrorMessage";
import { ImportError, importResultText, parseHermidataImport, parseSettingsImport } from "../../shared/utils/ImportChecks";

export class ImportsAndExports extends Build {

    private readonly devMode: boolean;

    private finalAllHermidatas: Record<string, Hermidata> = {};

    private massImportFromBookmarkFolderSuggestion: string | null = null;
    private allAbsPath: string[] = [];

    private readonly massImportFromBookmarkFolderBtn = getElement<HTMLButtonElement>("#massImportFromBookmarkFolderBtn");
    private readonly massImportFromBookmarkFolderCheckContainer = getElement<HTMLTableSectionElement>("#massImportFromBookmarkFolderCheckContainer");
    private readonly massImportFromBookmarkFolderTable = getElement<HTMLTableElement>("#massImportFromBookmarkFolderContainer");
    private readonly bookmarkImportEmptyState = getElement<HTMLParagraphElement>("#bookmarkImportEmptyState");
    private readonly massImportFromBookmarkFolder = getElement<HTMLInputElement>("#bookmarkFolder");
    private readonly massImportFromBookmarkFolderSaveAllBtn = getElement<HTMLButtonElement>("#massImportFromBookmarkFolder-saveAllBtn");
    private readonly massImportFromBookmarkFolderGhostText = getElement<HTMLParagraphElement>("#massImportFromBookmarkFolderGhostText");
    private readonly massImportFromBookmarkFolderStatus = getElement<HTMLDivElement>("#massImportFromBookmarkFolderStatus");
    private eventsBound = false;

    constructor(devMode = false) {
        super();
        this.devMode = devMode;
    }

    /** The picked file; the input is cleared, so picking the same file again fires a new change */
    private takeFile(event: Event): File | undefined {
        const input = event.target as HTMLInputElement;
        const file = input.files?.[0];
        input.value = "";
        return file;
    }
    /** An ImportError says what is wrong with the file; anything else gets the general message */
    private reportImportError(message: string, error: unknown): void {
        new ErrorMessage(error instanceof ImportError ? error.message : message, undefined, {
            consoleLevel: "error",
            details: [error]
        }).sendMessage();
    }
    /** Stores the new items only: an item already in the library keeps its progress and markers */
    private async importItems(items: Record<string, Hermidata>, source: string): Promise<void> {
        const skipped = await this.saveAllHermidatas(items);
        new Message(importResultText(Object.keys(items).length - skipped, skipped, source)).sendMessage();
    }
    private reportFileReadError(fileDescription: string, error: DOMException | null): void {
        new ErrorMessage(`Could not read the selected ${fileDescription}.`, undefined, {
            consoleLevel: "error",
            details: [error]
        }).sendMessage();
    }

    public async init() {

        const developerDataSection = getElement<HTMLElement>(".import-export-dev");
        if (developerDataSection) developerDataSection.hidden = !this.devMode;

        if (this.devMode) {
            getElement<HTMLButtonElement>("#exportRSSBtn")?.setAttribute("data-active", "true");
            getElement<HTMLInputElement>("#importRSSBtn")?.setAttribute("data-active", "true");

            getElement<HTMLButtonElement>("#exportSyncDataBtn")?.setAttribute("data-active", "true");
            getElement<HTMLInputElement>("#importSyncDataBtn")?.setAttribute("data-active", "true");
            getElement<HTMLButtonElement>("#deleteSyncDataBtn")?.setAttribute("data-active", "true");
        }

        this.bindEvents();
    }
    
    private bindEvents() {
        if (this.eventsBound) return;
        this.eventsBound = true;

        getElement("#exportBtn")?.addEventListener("click", () => this.exportSettings());
        getElement("#importBtn")?.addEventListener("change", (e) => this.importSettings(e));
        
        getElement("#exportDataBtn")?.addEventListener("click", () => this.exportHermidata() );
        getElement("#importDataBtn")?.addEventListener("change", (e) => this.importHermidata(e) );
        
        getElement("#exportFolderMappingBtn")?.addEventListener("click", () => this.exportFolderMapping());
        getElement("#importFolderMappingBtn")?.addEventListener("change", (e) => this.importFolderMapping(e));

        getElement("#quickBackup")?.addEventListener("click", () => this.quickBackup());

        getElement('#exportToMALBtn')?.addEventListener('click', () => this.exportToMAL());
        getElement('#importToMALBtn')?.addEventListener('change', (e) => this.importFromMAL(e));

        this.massImportFromBookmarkFolderBtn?.addEventListener("click", () => this.massImportFromBookmarkFolderBtnClick());
        this.massImportFromBookmarkFolderSaveAllBtn?.addEventListener("click", () => this.massImportFromBookmarkFolderSaveAllBtnClick());

        // add ghost text on change
        this.massImportFromBookmarkFolder?.addEventListener('input', async () => {
            const rule = this.massImportFromBookmarkFolder?.value.trim();
            const ghostText = this.massImportFromBookmarkFolderGhostText;
            if (!ghostText) return;
            ghostText.textContent = '';
            this.massImportFromBookmarkFolderSuggestion = null;
            if (!rule) return;
            const completeSuggestions = await this.getSuggestions(rule);
            if (this.massImportFromBookmarkFolder?.value.trim() !== rule) return;
            const fullSuggestion = completeSuggestions.length > 0 ? completeSuggestions[0] : null;
            if (fullSuggestion) {
                const suggestion = this.cutSuggestion(fullSuggestion, rule);
                this.massImportFromBookmarkFolderSuggestion = suggestion;
                this.massImportFromBookmarkFolderGhostText.textContent = suggestion;
                this.positionGhostText(rule);
            }
        });
        // Tab, Enter or → ( at the end of the text ) take the ghost text; without one the key does what it always does
        this.massImportFromBookmarkFolder?.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.massImportFromBookmarkFolderSuggestion = null;
                this.massImportFromBookmarkFolderGhostText!.textContent = '';
                return;
            }
            const takesSuggestion = e.key === 'Tab' || e.key === 'Enter' || (e.key === 'ArrowRight' && this.isCaretAtEnd());
            if (takesSuggestion && this.setGhostTextForCustomRule()) e.preventDefault();
        });

        if (this.devMode) {
            getElement("#exportRSSBtn")?.addEventListener("click", () => this.exportRSSBtn() );
            getElement("#importRSSBtn")?.addEventListener("change", (e) => this.importRSSBtn(e) );

            getElement("#exportSyncDataBtn")?.addEventListener("click", () => this.exportSyncData());
            getElement("#importSyncDataBtn")?.addEventListener("change", (e) => this.importSyncData(e));
            getElement("#deleteSyncDataBtn")?.addEventListener("click", () => this.deleteSyncData());
        }
    }
    private async getAllPossiblePathsFromBackground(rootPath: string | null): Promise<string[] | null> {
        const result = new Promise<string[] | null>((resolve, reject) => {
            ext.runtime.sendMessage({ type: 'GET_ALL_POSSIBLE_PATHS', data: rootPath }, (response: { data: string[] }) => {
                if (ext.runtime.lastError) reject(new Error(ext.runtime.lastError.message));
                else resolve(response.data ?? null);
            });
        });
        return result;
    }
    private async getAllPossiblePaths(): Promise<string[] | null> {
        // Implementation for getting all possible paths
        const rootPath = this.getBrowserRoot();
        // send request to background
        return await this.getAllPossiblePathsFromBackground(rootPath);
    }
    // Remake suggestions
    private async getSuggestions(input: string, limit = 1): Promise<string[]> {
        if (!input.trim()) return [];
        
        if (this.allAbsPath.length === 0) {
            // Populate allAbsPath with all possible folder names from typeAliases and statusFolders
            const allPossiblePaths = await this.getAllPossiblePaths();
            if (allPossiblePaths) this.allAbsPath = allPossiblePaths;
            else return [];
        }

        const normalized = input.toLowerCase().trim();

        const allPathValues = Array.from(this.allAbsPath)
        
        // Exact match first
        const exact = allPathValues.filter(tag => 
            tag.toLowerCase() === normalized
        );
        
        // Starts with
        const startsWith = allPathValues.filter(tag => 
            tag.toLowerCase().startsWith(normalized) &&
            !exact.includes(tag)
        );
        
        // Contains
        const contains = allPathValues.filter(tag => 
            tag.toLowerCase().includes(normalized) && 
            !exact.includes(tag) && 
            !startsWith.includes(tag)
        );
        
        // Fuzzy match (Levenshtein distance)
        const fuzzy = allPathValues
            .filter(path => !exact.includes(path) && !startsWith.includes(path) && !contains.includes(path))
            .map(path => ({
                path,
                distance: levenshteinDistance(normalized, path.toLowerCase())
            }))
            .filter(({ distance }) => distance <= 3) // Max 3 character difference
            .sort((a, b) => a.distance - b.distance)
            .map(({ path }) => path);
        
        return [...exact, ...startsWith, ...contains, ...fuzzy].slice(0, limit);
    }
    private cutSuggestion(suggestion: string, rule: string): string {        
        // Normalize rule to ensure it doesn't end with /
        const normalizedRule = rule.endsWith('/') ? rule.slice(0, -1) : rule;
        
        // Check if suggestion starts with the rule
        if (!suggestion.startsWith(normalizedRule)) return suggestion;
        
        // Get the part after the rule
        const afterRule = suggestion.slice(normalizedRule.length);
        
        // Split and get first segment after rule
        const segments = afterRule.split('/').filter(s => s.length > 0);
        
        if (segments.length === 0) return normalizedRule + '/';

        // if normalizedRule is only a section of the suggestion, don't add a trailing slash
        const firstSegment = suggestion.at(normalizedRule.length) === '/' ? '/' + segments[0] : segments[0];
        
        // Return rule + first directory after it
        return normalizedRule + firstSegment + '/';
    }
    private isCaretAtEnd(): boolean {
        const input = this.massImportFromBookmarkFolder;
        return !!input && input.selectionStart === input.value.length;
    }
    /** @returns whether a suggestion was taken */
    private setGhostTextForCustomRule(): boolean {
        if (!this.massImportFromBookmarkFolderSuggestion) return false;
        const rule = this.massImportFromBookmarkFolder?.value.trim();
        const ghostText = this.massImportFromBookmarkFolderGhostText;
        if (!rule || !ghostText) return false;
        this.massImportFromBookmarkFolderGhostText.textContent = "";
        this.massImportFromBookmarkFolder!.value = this.massImportFromBookmarkFolderSuggestion;
        this.massImportFromBookmarkFolderSuggestion = null;
        this.updateBookmarkImportState();
        return true;
    }
    private positionGhostText(value: string) {
        const input = this.massImportFromBookmarkFolder;
        const ghost = this.massImportFromBookmarkFolderGhostText;
        if (!input || !ghost || !value) return;
        const context = document.createElement('canvas').getContext('2d');
        if (!context) return;
        context.font = getComputedStyle(input).font;
        const padding = Number.parseFloat(getComputedStyle(input).paddingLeft) || 0;
        ghost.style.left = `${padding + context.measureText(value).width}px`;
    }
    private updateBookmarkImportState() {
        const hasRows = Boolean(this.massImportFromBookmarkFolderCheckContainer?.children.length);
        if (this.massImportFromBookmarkFolderTable) this.massImportFromBookmarkFolderTable.hidden = !hasRows;
        if (this.massImportFromBookmarkFolderSaveAllBtn) this.massImportFromBookmarkFolderSaveAllBtn.hidden = !hasRows;
        if (this.bookmarkImportEmptyState) this.bookmarkImportEmptyState.hidden = hasRows;
    }
    public async resetValues() {
        // no page values to reset, since all actions are file-based
    }

    // Export Settings as JSON
    private async exportSettings() {
        // Ensure settings are up to date
        const updatedSettings = await this.ensureSettingsUpToDate();

        const json = JSON.stringify(updatedSettings, null, 2);
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        
        a.href = url;
        a.download = "Hermidata_Settings_export.json";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }
    private async importSettings(event: Event) {
        const file = this.takeFile(event);
        if (!file) return
        try {
            const imported = parseSettingsImport(JSON.parse(await file.text()), await this.db.getSettings());
            await this.db.setSettings(imported);

            new Message("Settings imported. Settings the file does not have were kept as they are.").sendMessage();
        } catch (err) {
            this.reportImportError("Could not import settings. Check the selected file and try again.", err);
        }
    };

    private async exportHermidata() {
        try {
            const Data = await this.db.getAllHermidata();
            
            const jsonSTR = JSON.stringify(Data, null, 2);
            const blob = new Blob([jsonSTR], { type: "application/json" });
            const url = URL.createObjectURL(blob);
        
            const a = document.createElement("a");
            a.href = url;
            a.download = "Hermidata_export.json";
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        } catch (error) {
            new ErrorMessage("Could not export Hermidata data.", undefined, {
                consoleLevel: "error",
                details: ["Hermidata export failed", error]
            }).sendMessage();
        }
    }

    private async importHermidata(event: Event) {
        const file = this.takeFile(event);
        if (!file) return;

        const reader = new FileReader();
        reader.onerror = () => this.reportFileReadError("Hermidata file", reader.error);
        reader.onload = async (e) => {
            try {
                await this.importItems(parseHermidataImport(JSON.parse(e.target?.result as string)), "the file");
            } catch (error) {
                this.reportImportError("Could not import Hermidata data.", error);
            }
        };
        reader.readAsText(file);
    }

    private async importRSSBtn(event: Event) {
        const file = this.takeFile(event);
        if (!file) return;

        const reader = new FileReader();
        reader.onerror = () => this.reportFileReadError("RSS file", reader.error);
        reader.onload = async (e) => {
            try {
                const target = e.target ?? null;
                // the export is a record keyed by url, an older file may be a list
                const importedData: Record<string, RawFeed> | RawFeed[] = JSON.parse(target?.result as string);

                // feeds are stored by url, so saving the imported ones replaces a stored feed with the same url and keeps the rest
                const feeds = Object.values(importedData);
                await this.db.setAllRawFeeds(feeds);

                new Message(`Imported ${feeds.length} RSS feed${feeds.length === 1 ? "" : "s"}. A stored feed with the same address was replaced; the others were kept.`).sendMessage();
            } catch (error) {
                new ErrorMessage("Could not import RSS feeds.", undefined, {
                    consoleLevel: "error",
                    details: ["RSS import failed", error]
                }).sendMessage();
            }
        };
        reader.readAsText(file);
    }

    private async exportRSSBtn() { // possible rss
        try {
            const Data = await this.db.getAllRawFeeds();
            
            const jsonSTR = JSON.stringify(Data, null, 2);
            const blob = new Blob([jsonSTR], { type: "application/json" });
            const url = URL.createObjectURL(blob);
        
            const a = document.createElement("a");
            a.href = url;
            a.download = "RSS_export.json";
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        } catch (error) {
            new ErrorMessage("Could not export RSS feeds.", undefined, {
                consoleLevel: "error",
                details: ["RSS export failed", error]
            }).sendMessage();
        }
    }

    private async exportFolderMapping() {
        try {
            const settings = await this.db.getSettings();
            const folderMapping = settings.FolderMapping;
            
            const jsonSTR = JSON.stringify(folderMapping, null, 2);
            const blob = new Blob([jsonSTR], { type: "application/json" });
            const url = URL.createObjectURL(blob);
        
            const a = document.createElement("a");
            a.href = url;
            a.download = "folderMapping.json";
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        } catch (error) {
            new ErrorMessage("Could not export folder mappings.", undefined, {
                consoleLevel: "error",
                details: ["Folder mapping export failed", error]
            }).sendMessage();
        }
    }

    private async importFolderMapping(event: Event) {
        const file = this.takeFile(event);
        if (!file) return;

        const reader = new FileReader();
        reader.onerror = () => this.reportFileReadError("folder mapping file", reader.error);
        reader.onload = async (e) => {
            try {
                const target = e.target ?? null;
                const importedData: Settings['FolderMapping'] = JSON.parse(target?.result as string);

                // Get existing storage
                const settings = await this.db.getSettings();
                const existingData = (await this.db.getSettings()).FolderMapping;

                // Merge folderMapping
                const mergedDataObject = { ...existingData, ...importedData };
                // Merge Settings
                const mergedSettings = { ...settings, FolderMapping: mergedDataObject };
                // Save merged result
                await this.db.setSettings( mergedSettings );

                new Message("Folder mapping imported. Parts of it the file does not have were kept as they are.").sendMessage();
            } catch (error) {
                new ErrorMessage("Could not import folder mappings.", undefined, {
                    consoleLevel: "error",
                    details: ["Folder mapping import failed", error]
                }).sendMessage();
            }
        };
        reader.readAsText(file);
    }
    

    // backup sync
    private async exportSyncData() {
        try {
            // get SyncData
            const data = await ext.storage.sync.get(null);
            
            const jsonSTR = JSON.stringify(data, null, 2);
            const blob = new Blob([jsonSTR], { type: "application/json" });
            const url = URL.createObjectURL(blob);
        
            const a = document.createElement("a");
            a.href = url;
            a.download = "syncData_backup.json";
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        } catch (error) {
            new ErrorMessage("Could not export sync data.", undefined, {
                consoleLevel: "error",
                details: ["Sync data export failed", error]
            }).sendMessage();
        }
    }
    // delete sync
    private async deleteSyncData() {
        try {
            await ext.storage.sync.clear();
            new Message("Sync data deleted.").sendMessage();
        } catch (error) {
            new ErrorMessage("Could not delete sync data.", undefined, {
                consoleLevel: "error",
                details: ["Sync data deletion failed", error]
            }).sendMessage();
        }
    }
    // import sync
    private async importSyncData(event: Event) {
        const file = this.takeFile(event);
        if (!file) return;

        const reader = new FileReader();
        reader.onerror = () => this.reportFileReadError("sync data file", reader.error);
        reader.onload = async (e) => {
            try {
                const target = e.target ?? null;
                const importedData: { [key: string]: unknown } = JSON.parse(target?.result as string);

                // Get existing storage
                const existingData = (await ext.storage.sync.get(null));

                // Merge folderMapping
                const mergedDataObject = { ...existingData, ...importedData };
                // Merge Settings
                // Save merged result
                await ext.storage.sync.set(mergedDataObject);

                new Message("Sync data imported. Keys the file does not have were kept as they are.").sendMessage();
            } catch (error) {
                new ErrorMessage("Could not import sync data.", undefined, {
                    consoleLevel: "error",
                    details: ["Sync data import failed", error]
                }).sendMessage();
            }
        };
        reader.readAsText(file);
    }
    private async quickBackup() {
        try {
            // get Settings, Hermidata, RSSData, SyncData
            const [updatedSettings, hermidata, RSSData, SyncData ] = await Promise.all([
                this.ensureSettingsUpToDate(),
                this.db.getAllHermidata(),
                this.db.getAllRawFeeds(),
                ext.storage.sync.get(null)
            ])

            const BackupData: quickBackup = {
                Settings: updatedSettings,
                Hermidata: hermidata,
                RSSData: this.devMode ? RSSData : undefined,
                SyncData: this.devMode ? SyncData : undefined
            }

            
            const jsonSTR = JSON.stringify(BackupData, null, 2);
            const blob = new Blob([jsonSTR], { type: "application/json" });
            const url = URL.createObjectURL(blob);
        
            const a = document.createElement("a");
            a.href = url;
            a.download = "QuickBackup.json";
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        } catch (error) {
            new ErrorMessage("Could not create a backup.", undefined, {
                consoleLevel: "error",
                details: ["Quick backup failed", error]
            }).sendMessage();
        }
    }
    private async importFromMAL(event: Event) {
        const file = this.takeFile(event);
        if (!file) return;

        const reader = new FileReader();
        reader.onerror = () => this.reportFileReadError("MyAnimeList file", reader.error);
        reader.onload = async (e) => {
            try {
                const importedData = this.makeHermidataFromMAL(e.target?.result as string);
                if (Object.keys(importedData).length === 0) {
                    throw new ImportError("No manga were found in this file. Choose a MyAnimeList manga list export (.xml).");
                }
                await this.importItems(importedData, "the MyAnimeList file");
            } catch (error) {
                this.reportImportError("Could not import MyAnimeList data.", error);
            }
        };
        reader.readAsText(file);
    }
    private async exportToMAL() {
        try {
            // get data
            const existingData = await this.db.getAllHermidata();
            // transform data
            const opml = this.makeMalFromHermidata(existingData);
            const blob = new Blob([opml], { type: "application/json" });
            const url = URL.createObjectURL(blob);
        
            const a = document.createElement("a");
            a.href = url;
            a.download = "Hermidata_MAL.xml";
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        } catch (error) {
            new ErrorMessage("Could not export MyAnimeList data.", undefined, {
                consoleLevel: "error",
                details: ["MyAnimeList export failed", error]
            }).sendMessage();
        }
    }
    private escapeXml(str: string): string {
        return str
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&apos;");
    }
    // MAL uses fixed status strings for manga lists — map both directions explicitly
    private readStatusToMal(status: AnyReadStatus): string {
        const map: Record<string, string> = {
            "Viewing": "Reading",
            "Finished": "Completed",
            "On-hold": "On-Hold",
            "Dropped": "Dropped",
            "Planned": "Plan to Read",
        };
        return map[status] ?? "Reading";
    }
    private malToReadStatus(malStatus: string): AnyReadStatus {
        const map: Record<string, AnyReadStatus> = {
            "Reading": "Viewing",
            "Completed": "Finished",
            "On-Hold": "On-hold",
            "Dropped": "Dropped",
            "Plan to Read": "Planned",
        };
        return map[malStatus] ?? "Planned";
    }
    /** ISO timestamp -> MAL's YYYY-MM-DD; "0000-00-00" means unset */
    private toMalDate(iso: string | undefined): string {
        const d = iso ? new Date(iso) : null;
        return d && !Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : "0000-00-00";
    }
    /** MAL's YYYY-MM-DD -> ISO timestamp; unset/invalid gives null */
    private fromMalDate(value: string | undefined): string | null {
        if (!value || value.startsWith("0000")) return null;
        const d = new Date(value);
        return Number.isNaN(d.getTime()) ? null : d.toISOString();
    }
    private makeMalFromHermidata(hermidatas: Record<string, Hermidata>): string {
        const entries = Object.values(hermidatas).map(hermidata => {
        const bookmark = hermidata.chapter.bookmarks[hermidata.chapter.bookmarkInUse];
        const title = this.escapeXml(hermidata.title);
        const chaptersRead = bookmark?.current ?? hermidata.chapter.latest ?? 0;
        const malStatus = this.readStatusToMal(bookmark?.readStatus ?? "Planned");
        const score = Math.min(10, Math.max(0, Math.round(Number(hermidata.meta.starRating) || 0)));
        const queue = hermidata.meta.readingQueue;
        const priority = queue ? (queue.priority >= 7 ? "HIGH" : queue.priority >= 4 ? "MEDIUM" : "LOW") : "LOW";
        const startDate = this.toMalDate(hermidata.meta.added);
        const finishDate = malStatus === "Completed" ? this.toMalDate(bookmark?.updatedAt ?? hermidata.meta.updated) : "0000-00-00";
        const rereading = malStatus === "Reading" && (hermidata.chapter.revisitingCount ?? 0) > 0 ? 1 : 0;

        return `    <manga>
            <manga_title>${title}</manga_title>
            <manga_chapters>${hermidata.chapter.latest ?? 0}</manga_chapters>
            <my_read_chapters>${chaptersRead}</my_read_chapters>
            <my_read_volumes>0</my_read_volumes>
            <my_start_date>${startDate}</my_start_date>
            <my_finish_date>${finishDate}</my_finish_date>
            <my_scanalation_group>${this.escapeXml(hermidata.source ?? "")}</my_scanalation_group>
            <my_score>${score}</my_score>
            <my_status>${malStatus}</my_status>
            <my_times_read>${hermidata.chapter.revisitingCount ?? 0}</my_times_read>
            <my_priority>${priority}</my_priority>
            <my_rereading>${rereading}</my_rereading>
            <my_tags>${this.escapeXml((hermidata.meta.tags ?? []).join(", "))}</my_tags>
            <my_comments>${this.escapeXml(hermidata.meta.notes ?? "")}</my_comments>
            <update_on_import>1</update_on_import>
        </manga>`;
        }).join("\n");

        return `<?xml version="1.0" encoding="UTF-8" ?>
            <myanimelist>
                <myinfo>
                    <user_export_type>2</user_export_type>
                </myinfo>
            ${entries}
            </myanimelist>`;
    }

    private makeHermidataFromMAL(xmlText: string): Record<string, Hermidata> {
        const parser = new DOMParser();
        const doc = parser.parseFromString(xmlText, "text/xml");
        const entries = [...doc.querySelectorAll("manga")];

        const hermidatas = entries.map(entry => {
            // read every direct child tag once, so any key MAL adds is available by name
            const fields = new Map<string, string>();
            for (const child of Array.from(entry.children)) {
                fields.set(child.tagName.toLowerCase(), child.textContent?.trim() ?? "");
            }
            const num = (key: string): number => {
                const n = Number(fields.get(key));
                return Number.isFinite(n) && n > 0 ? n : 0;
            };

            const title = fields.get("manga_title") ?? "";
            const chapter = num("my_read_chapters");
            const readStatus = this.malToReadStatus(fields.get("my_status") ?? "Plan to Read");

            const trimmedTitle = TrimTitle.trimTitle(title, "").title;
            const hermidata = new HermidataModel(HermidataModel.from("Manga", readStatus, "Ongoing"));
            hermidata.SetFromTab({ pageTitle: title, url: "", currentChapter: chapter });
            hermidata.id = generateHermidataHash(trimmedTitle, "Manga", "");
            hermidata.source = "MyAnimeList";
            hermidata.import = "MAL";

            // total chapters known to MAL
            const totalChapters = num("manga_chapters");
            hermidata.chapter.latest = Math.max(totalChapters, chapter);
            hermidata.chapter.revisitingCount = num("my_times_read");

            // score is 0-10 on both sides
            hermidata.meta.starRating = Math.min(10, num("my_score"));

            // tags: MAL joins them with ", "
            const tags = (fields.get("my_tags") ?? "").split(",").map(normalizeTag).filter(Boolean);
            if (tags.length) hermidata.meta.tags = [...new Set(tags)];

            // keep any note from title trimming, then add the MAL comment
            const comment = fields.get("my_comments");
            if (comment) hermidata.meta.notes = [hermidata.meta.notes, comment].filter(Boolean).join("\n");

            const priority = (fields.get("my_priority") ?? "").toUpperCase();
            const priorityValue = ({ HIGH: 8, MEDIUM: 5 } as Record<string, number>)[priority];
            if (priorityValue && readStatus === "Planned") {
                hermidata.meta.readingQueue = { readNext: false, priority: priorityValue, queueIndex: 0 };
            }

            const started = this.fromMalDate(fields.get("my_start_date"));
            if (started) hermidata.meta.added = started;
            const finished = this.fromMalDate(fields.get("my_finish_date"));
            if (finished) hermidata.meta.updated = finished;

            return { id: hermidata.id, hermidata };
        });

        return Object.fromEntries(hermidatas.map(h => [h.id, h.hermidata]));
    }

    private async massImportFromBookmarkFolderBtnClick() {
        if (this.massImportFromBookmarkFolderCheckContainer) this.massImportFromBookmarkFolderCheckContainer.innerHTML = "";
        this.finalAllHermidatas = {};
        this.updateBookmarkImportState();

        // get all Hermidata
        const allHermidata = await this.db.getAllHermidata();
        const settings = await this.db.getSettings();
        const allNovelTypes = settings.ContentTypesAndStatuses.TYPE_OPTIONS;
        
        // get folder path
        const folderPath = this.massImportFromBookmarkFolder?.value.trim() ?? null;
        if (!folderPath) {
            this.temporaryStatus("Enter a bookmark folder path first.", this.massImportFromBookmarkFolderStatus);
            this.updateBookmarkImportState();
            return;
        }
        this.temporaryStatus("Searching bookmarks...", this.massImportFromBookmarkFolderStatus);
        // get all potential hermidata
        const importFromBookmarkFolder = new AutoSetAllHermidata(allHermidata, allNovelTypes);
        const newHermidatas = await importFromBookmarkFolder.getAllPotentialHermidata(folderPath, this.getBrowserRoot());
        if (!newHermidatas?.length) {
            this.temporaryStatus("No new bookmarks were found in that folder.", this.massImportFromBookmarkFolderStatus);
            this.updateBookmarkImportState();
            return;
        }
        // set all values in settings to be reviewed
        const Hermidatas: Record<string, Hermidata> = newHermidatas.reduce((acc, hermidata) => ({ ...acc, [hermidata.id]: hermidata }), {});
        this.reviewAllHermidatas(Hermidatas, allNovelTypes);

    }
    private reviewAllHermidatas(hermidatas: Record<string, Hermidata>, allNovelTypes: AnyNovelType[] = []) {
        if (!this.massImportFromBookmarkFolderCheckContainer) return;

        this.massImportFromBookmarkFolderCheckContainer.innerHTML = '';

        this.finalAllHermidatas = {...hermidatas};

        for (const hermidata of Object.values(hermidatas)) {
            const item = this.createHermidataReviewItem(hermidata, allNovelTypes);
            
            this.massImportFromBookmarkFolderCheckContainer.appendChild(item);
        }
        this.updateBookmarkImportState();
    }
    private createHermidataReviewItem(hermidata: Hermidata, allNovelTypes: AnyNovelType[]): HTMLTableRowElement {
        const item = document.createElement('tr');
        item.className = 'massImportFromBookmarkFolder-item';
        item.id = hermidata.id;

        // create label
        const label = document.createElement('td');
        label.classList.add('massImportFromBookmarkFolder-label', 'tableCell-MIfBF');
        label.textContent = hermidata.title;
        // create link to page
        const linkCell = document.createElement('td');
        linkCell.classList.add('tableCell-MIfBF');
        const link = document.createElement('a');
        link.className = 'massImportFromBookmarkFolder-link';
        const bookmarkUrl = hermidata.chapter.bookmarks[hermidata.chapter.bookmarkInUse].url;
        link.href = bookmarkUrl;
        link.title = bookmarkUrl;
        link.textContent = URL.canParse(bookmarkUrl) ? new URL(bookmarkUrl).hostname.replace(/^www\./, '') : bookmarkUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        linkCell.appendChild(link);
        // create Novel Type changer input
        const NovelTypeCell = document.createElement('td');
        NovelTypeCell.classList.add('tableCell-MIfBF');
        const NovelTypeChanger = document.createElement('select');
        NovelTypeChanger.className = 'massImportFromBookmarkFolder-NovelTypeChanger';
        NovelTypeChanger.setAttribute('aria-label', `Type of ${hermidata.title}`);

        for (const novelType of Object.values(allNovelTypes)) {
            const option = document.createElement('option');
            option.value = novelType;
            option.textContent = novelType;
            NovelTypeChanger.appendChild(option);
        }
        NovelTypeChanger.value = hermidata.novelType ?? allNovelTypes[0]; // default
        NovelTypeChanger.addEventListener('change', () => {
            this.finalAllHermidatas[hermidata.id].novelType = NovelTypeChanger.value as AnyNovelType;
        });
        NovelTypeCell.appendChild(NovelTypeChanger);
        // create buttons
        // create remove button
        const removeBtnCell = document.createElement('td');
        removeBtnCell.classList.add('tableCell-MIfBF');
        const removeBtn = document.createElement('button');
        removeBtn.className = 'massImportFromBookmarkFolder-removeBtn';
        removeBtn.textContent = 'Remove';
        removeBtn.setAttribute('aria-label', `Remove ${hermidata.title} from the import`);
        removeBtn.addEventListener('click', () => {
            this.massImportFromBookmarkFolderCheckContainer!.removeChild(item);
            delete this.finalAllHermidatas[hermidata.id];
            this.updateBookmarkImportState();
        });
        removeBtnCell.appendChild(removeBtn);
        // create add button
        const addBtnCell = document.createElement('td');
        addBtnCell.classList.add('tableCell-MIfBF');
        const addBtn = document.createElement('button');
        addBtn.className = 'massImportFromBookmarkFolder-addBtn';
        addBtn.textContent = 'Save';
        addBtn.setAttribute('aria-label', `Save ${hermidata.title}`);
        addBtn.addEventListener('click', async () => {
            this.finalAllHermidatas[hermidata.id].novelType = NovelTypeChanger.value as AnyNovelType;
            const value: [AnyNovelType, Hermidata] = [(NovelTypeChanger.value as AnyNovelType), this.finalAllHermidatas[hermidata.id]];
            // save immediately and remove from list to review
            const newHermidataList = await AutoSetAllHermidata.setHermidataType(value);
            const toSave = AutoSetAllHermidata.withoutStored({ [newHermidataList.id]: newHermidataList }, await this.db.getAllHermidata());
            if (toSave[newHermidataList.id]) await this.db.saveHermidata(newHermidataList.id, newHermidataList);
            else this.temporaryStatus(`"${newHermidataList.title}" is already in your library, so it was not imported.`, this.massImportFromBookmarkFolderStatus);

            // remove from list to review
            this.massImportFromBookmarkFolderCheckContainer!.removeChild(item);
            delete this.finalAllHermidatas[hermidata.id];
            this.updateBookmarkImportState();
        });
        addBtnCell.appendChild(addBtn);


        item.append(label, linkCell, NovelTypeCell, removeBtnCell, addBtnCell);

        return item;
    }
    private async massImportFromBookmarkFolderSaveAllBtnClick() {
        let skipped: number;
        try {
            skipped = await this.finalizeAllHermidatas(this.finalAllHermidatas);
        } catch (error) {
            this.reportImportError("Could not save the bookmarks to import. They are still listed, so you can try again.", error);
            return;
        }
        this.massImportFromBookmarkFolderCheckContainer!.innerHTML = '';
        this.updateBookmarkImportState();
        this.temporaryStatus(skipped ? `Done. ${skipped} already in your library, so not imported.` : 'Done', this.massImportFromBookmarkFolderStatus);
    }
    /** @returns how many items were not imported because they are already stored */
    private async finalizeAllHermidatas(data: Record<string, Hermidata>): Promise<number> {
        const newArray = new Array<[AnyNovelType, Hermidata]>();
        for (const hermidata of Object.values(data)) {
            newArray.push([hermidata.novelType, hermidata]);
        }

        const newHermidataList = await AutoSetAllHermidata.setHermidataType(newArray);
        // set it on record
        const hermidatas: Record<string, Hermidata> = newHermidataList.reduce((acc, hermidata) => ({ ...acc, [hermidata.id]: hermidata }), {});
        // save
        return this.saveAllHermidatas(hermidatas);
    }
    private getBrowserRoot() {
        const BrowserRoot = browserApi !== undefined && navigator.userAgent.includes("Firefox") ? "Bookmarks Menu" : "Bookmarks";
        return BrowserRoot;
    }


    /** @returns how many items were not imported because they are already stored */
    private async saveAllHermidatas(hermidata: Record<string, Hermidata>): Promise<number> {
        // Get existing storage
        const existingData = await this.db.getAllHermidata();
        // Merge, without letting an imported item replace a stored one
        const newOnly = AutoSetAllHermidata.withoutStored(hermidata, existingData);
        const mergedDataRecord: Record<string, Hermidata> = { ...existingData, ...newOnly };
        // Save
        await this.db.setAllHermidata(Object.values(mergedDataRecord));
        return Object.keys(hermidata).length - Object.keys(newOnly).length;
    }
}