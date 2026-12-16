import { debugLog } from "../../shared/utils/Log";
import { logConsoleError } from "../../shared/utils/ErrorMessage";
import { levenshteinDistance } from "../../popup/core/Past";
import { ext } from "../../shared/utils/BrowserCompat";
import { defaultSettings } from "../../shared/constants";
import { type AnyNovelType, type AnyReadStatus, type Settings, type FolderMapping as FolderMappingType, type FolderRule } from "../../shared/types";
import { getElement } from "../../shared/utils/Selection";
import { Build } from "../build";

export class FolderMapping extends Build {

    // explanation of folder mapping; the formula
    private readonly formulaOfFolderMapping = getElement<HTMLParagraphElement>("#formulaOfFolderMapping");
    private readonly formulaOfErrorFolderMapping = getElement<HTMLParagraphElement>("#formulaOfErrorFolderMapping");
    // ---
    // Renaming root path
    private readonly rootPath = getElement<HTMLInputElement>("#rootPath");
    private readonly saveRootPathBtn = getElement<HTMLButtonElement>("#saveRootPathBtn");
    private readonly rootPathStatus = getElement<HTMLSpanElement>("#rootPathStatus");
    // Renaming unsorted path
    private readonly unsortedPath = getElement<HTMLInputElement>("#unsortedPath");
    private readonly saveUnsortedPathBtn = getElement<HTMLButtonElement>("#saveUnsortedPathBtn");
    private readonly unsortedPathStatus = getElement<HTMLSpanElement>("#unsortedPathStatus");
    // ---
    // Adding Aliases
    private readonly addNovelTypeAliasToSelect = getElement<HTMLSelectElement>("#addNovelTypeAliasToSelect");
    private readonly addNovelTypeAlias = getElement<HTMLInputElement>("#addNovelTypeAlias");
    private readonly addNovelTypeAliasBtn = getElement<HTMLButtonElement>("#addNovelTypeAliasBtn");

    private readonly addReadStatusAliasToSelect = getElement<HTMLSelectElement>("#addReadStatusAliasToSelect");
    private readonly addReadStatusAlias = getElement<HTMLInputElement>("#addReadStatusAlias");
    private readonly addReadStatusAliasBtn = getElement<HTMLButtonElement>("#addReadStatusAliasBtn");

    private readonly saveStatusFolderMapping_newAliases = getElement<HTMLParagraphElement>("#saveStatus-folderMapping-new-aliases");
    // ---
    // Active Aliases
    private readonly activeTypeAliases = getElement<HTMLDivElement>("#activeTypeAliases");
    private readonly activeReadStatuses = getElement<HTMLDivElement>("#activeReadStatuses");

    // Active Custom Rules
    private readonly activeCustomRules = getElement<HTMLDivElement>("#activeCustomRules");
    private readonly saveStatusFolderMapping_overrides = getElement<HTMLParagraphElement>("#saveStatus-folderMapping-overrides");
    // ---
    // Advanced Options Btn
    private readonly advancedOptionsBtn = getElement<HTMLButtonElement>("#advancedOptionsBtn");
    private readonly advancedOptions = getElement<HTMLDivElement>(".FolderMapping_advancedOptions");
    // ---
    // Add sub-folder to novel types
    private readonly add_NovelTypes_Subfolder_To_Select = getElement<HTMLSelectElement>("#add_NovelTypes_Subfolder_To_Select");
    private readonly add_NovelTypes_Subfolder_Prefix = getElement<HTMLInputElement>("#add_NovelTypes_Subfolder_Prefix");
    private readonly add_NovelTypes_Subfolder_Word = getElement<HTMLSpanElement>("#add_NovelTypes_Subfolder_Word");
    private readonly add_NovelTypes_Subfolder_Suffix = getElement<HTMLInputElement>("#add_NovelTypes_Subfolder_Suffix");
    private readonly add_NovelTypes_Subfolder_Btn = getElement<HTMLButtonElement>("#add_NovelTypes_Subfolder_Btn");
    // Add sub-folder to read statuses
    private readonly add_ReadStatuses_Subfolder_To_Select = getElement<HTMLSelectElement>("#add_ReadStatuses_Subfolder_To_Select");
    private readonly add_ReadStatuses_Subfolder_Prefix = getElement<HTMLInputElement>("#add_ReadStatuses_Subfolder_Prefix");
    private readonly add_ReadStatuses_Subfolder_Word = getElement<HTMLSpanElement>("#add_ReadStatuses_Subfolder_Word");
    private readonly add_ReadStatuses_Subfolder_Suffix = getElement<HTMLInputElement>("#add_ReadStatuses_Subfolder_Suffix");
    private readonly add_ReadStatuses_Subfolder_Btn = getElement<HTMLButtonElement>("#add_ReadStatuses_Subfolder_Btn");
    // ---
    // Add Custom Rules
    private readonly addCustomRuleToSelect_NovelType = getElement<HTMLSelectElement>("#addCustomRuleToSelect_NovelType");
    private readonly addCustomRuleToSelect_ReadStatus = getElement<HTMLSelectElement>("#addCustomRuleToSelect_ReadStatus");
    private readonly addCustomRule = getElement<HTMLInputElement>("#addCustomRule");
    private readonly addCustomRuleBtn = getElement<HTMLButtonElement>("#addCustomRuleBtn");
    private readonly saveStatusFolderMapping_newOverrides = getElement<HTMLParagraphElement>("#saveStatus-folderMapping-new-overrides");
    private readonly customRuleGhostText = getElement<HTMLParagraphElement>("#customRuleGhostText");


    private allAbsPath: string[] = [];
    private shownMapping = "";

    private customRuleSuggestion: string | null = null;


    async init() {
        this.setFormulaOfFolderMapping();
        await this.ensureSettingsUpToDate();

        await this.showStored();

        this.bindEvents();
    }
    private bindEvents() {
        // set root path
        this.saveRootPathBtn?.addEventListener('click', async () => this.setRootPath());
        // set default path ( unsorted )
        this.saveUnsortedPathBtn?.addEventListener('click', async () => this.setDefaultPath());

        // Add new alias
        this.addNovelTypeAliasBtn?.addEventListener('click', () => this.addNovelTypeNewAlias());
        this.addReadStatusAliasBtn?.addEventListener('click', () => this.addReadStatusNewAlias());
        
        // populate sub-folder middle word
        this.add_NovelTypes_Subfolder_To_Select?.addEventListener('change', () => this.populateSubFolderMiddleWord(true))
        this.add_ReadStatuses_Subfolder_To_Select?.addEventListener('change', () => this.populateSubFolderMiddleWord(false))
        // Add sub-folder
        this.add_NovelTypes_Subfolder_Btn?.addEventListener('click', () => this.addSubFolder(true))
        this.add_ReadStatuses_Subfolder_Btn?.addEventListener('click', () => this.addSubFolder(false))
        
        // Add new rule
        this.addCustomRuleBtn?.addEventListener('click', () => this.addNewRule());
        
        // toggle advanced options
        this.advancedOptionsBtn?.addEventListener('click', () => {
            const value = this.advancedOptions?.style.display === 'flex' ? 'none' : 'flex';
            this.advancedOptions!.style.display = value;
        });
        // add ghost text on change
        this.addCustomRule?.addEventListener('input', async () => {
            this.addCustomRule!.placeholder = "";
            const rule = this.addCustomRule?.value.trim();
            const ghostText = this.customRuleGhostText;
            if (!rule || !ghostText) return;
            const completeSuggestions = await this.getSuggestions(rule);
            const fullSuggestion = completeSuggestions.length > 0 ? completeSuggestions[0] : null;
            if (fullSuggestion) {
                const suggestion = this.cutSuggestion(fullSuggestion, rule);
                this.customRuleSuggestion = suggestion;
                this.customRuleGhostText.textContent = suggestion;
            }
        });
        // pressing tab on custom rule input autocompletes the ghost text
        this.addCustomRule?.addEventListener('keydown', async (e) => {
            if (e.key === 'Tab') {
                e.preventDefault();
                this.setGhostTextForCustomRule();
            } else if (e.key === 'Enter') {
                e.preventDefault();
                this.setGhostTextForCustomRule();
            } else if (e.key === 'Escape') {
                this.customRuleSuggestion = null;
                this.customRuleGhostText!.textContent = '';
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                this.setGhostTextForCustomRule();
            }
        });
    }
    public override async showStored() {
        const settings = await this.db.getSettings();

        // set current values to inputs
        this.showValue(this.rootPath, settings.FolderMapping.root);
        this.showValue(this.unsortedPath, settings.FolderMapping.defaultPath);

        const { TYPE_OPTIONS, STATUS_OPTIONS } = settings.ContentTypesAndStatuses;
        const mapping = JSON.stringify([settings.FolderMapping, TYPE_OPTIONS, STATUS_OPTIONS]);
        if (mapping === this.shownMapping) return;
        this.shownMapping = mapping;
        this.allAbsPath = [];   // the suggestions depend on the root

        // populate add aliases
        this.populateAddAliases(settings);

        // load existing aliases
        this.loadExistingAliases(settings);
        // load existing override rules
        this.loadExistingRules(settings);

        // -- advanced settings --

        // populate sub-folders
        this.populateSubFolders(settings);
        // populate folder mappings custom rules ( override )
        this.populateFolderMappingsCustomRules(settings);
    }
    private async refresh(): Promise<void> {
        const settings = await this.db.getSettings();
        this.loadExistingAliases(settings);
        this.loadExistingRules(settings);
        this.populateAddAliases(settings);
    }
    public async resetValues() {
        // reset settings in IndexedDB
        const settings = await this.db.getSettings();
        settings.FolderMapping = defaultSettings.FolderMapping;
        await this.db.setSettings(settings);
        await this.refresh();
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
    private setGhostTextForCustomRule() {
        if (!this.customRuleSuggestion) return;
        const rule = this.addCustomRule?.value.trim();
        const ghostText = this.customRuleGhostText;
        if (!rule || !ghostText) return;
        this.customRuleGhostText.textContent = "";
        this.addCustomRule!.value = this.customRuleSuggestion;
        this.customRuleSuggestion = null;
    }
    private populateSubFolderMiddleWord(isNovelType: boolean) {
        if (isNovelType) {
            const NovelType = this.add_NovelTypes_Subfolder_To_Select?.value;
            if (!this.add_NovelTypes_Subfolder_Word) return;
            this.add_NovelTypes_Subfolder_Word.textContent = `/${NovelType}/`;
        } else {
            const ReadStatus = this.add_ReadStatuses_Subfolder_To_Select?.value;
            if (!this.add_ReadStatuses_Subfolder_Word) return;
            this.add_ReadStatuses_Subfolder_Word.textContent = `/${ReadStatus}/`;
        }
    }
    private addSubFolder(isNovelType: boolean) {
        if (isNovelType) {
            const NovelType = this.add_NovelTypes_Subfolder_To_Select?.value as AnyNovelType;
            const prefix = this.add_NovelTypes_Subfolder_Prefix?.value;
            const suffix = this.add_NovelTypes_Subfolder_Suffix?.value;
            if (!NovelType || (!prefix && !suffix)) return;
            
            let value: string;
            if (prefix && suffix) value = `${prefix}/${NovelType}/${suffix}`;
            else if (prefix) value = `${prefix}/${NovelType}`;
            else value = `${NovelType}/${suffix}`;
            this.setTypeAliases(NovelType, value);
        } else {
            const ReadStatus = this.add_ReadStatuses_Subfolder_To_Select?.value as AnyReadStatus;
            const prefix = this.add_ReadStatuses_Subfolder_Prefix?.value || null;
            const suffix = this.add_ReadStatuses_Subfolder_Suffix?.value || null;
            if (!ReadStatus || (!prefix && !suffix)) return;
            
            let value: string;
            if (prefix && suffix) value = `${prefix}/${ReadStatus}/${suffix}`;
            else if (prefix) value = `${prefix}/${ReadStatus}`;
            else value = `${ReadStatus}/${suffix}`;
            this.setStatusFolder(ReadStatus, value);
        }
    }
    private addNewRule() {
        const rule = this.addCustomRule?.value.trim();
        const status = this.addCustomRuleToSelect_ReadStatus?.value.trim() as AnyReadStatus;
        const type = this.addCustomRuleToSelect_NovelType?.value.trim() as AnyNovelType;
        if (!rule) return;
        this.addFolderMappingRule(type, status, rule);
        this.temporaryStatus(`Saved: ${rule}`, this.saveStatusFolderMapping_newOverrides)
    }
    private async addNovelTypeNewAlias() {
        // get the select value
        const originalName = this.addNovelTypeAliasToSelect?.value as AnyNovelType
        // get the input value
        const newRawAlias = this.addNovelTypeAlias?.value;

        const newAlias = this.parseStringToAlias(newRawAlias);

        if (!originalName || !newAlias) return
        // add new alias

        await this.addNewAliasToFolderMapping(originalName, newAlias, true);
        this.temporaryStatus(`Saved: ${originalName} → ${newAlias}`, this.saveStatusFolderMapping_newAliases)
    }
    private async addReadStatusNewAlias() {
        // get the select value
        const originalName = this.addReadStatusAliasToSelect?.value as AnyReadStatus
        // get the input value
        const newRawAlias = this.addReadStatusAlias?.value;

        const newAlias = this.parseStringToAlias(newRawAlias);

        if (!originalName || !newAlias) return
        
        await this.addNewAliasToFolderMapping(originalName, newAlias, false);
        this.temporaryStatus(`Saved: ${originalName} → ${newAlias}`, this.saveStatusFolderMapping_newAliases)
    }
    private parseStringToAlias(newRawAlias: string | undefined): string | null {

        if (!newRawAlias || typeof newRawAlias !== 'string') return null;
        
        const trimmed = newRawAlias.trim();
        
        // Length validation
        if (trimmed.length === 0 || trimmed.length > 255) return null;
        
        // Whitelist approach: only allow safe characters
        const safePattern = /^[a-zA-Z0-9 _.\-()[\]',]+$/;
        if (!safePattern.test(trimmed)) return null;
        
        return trimmed;
    }
    private async addNewAliasToFolderMapping(originalName: AnyNovelType | AnyReadStatus, newAlias: string, isANovelType: boolean): Promise<void> {
        const settings = await this.db.getSettings();

        const aliases = isANovelType ? settings.FolderMapping.typeAliases ??= {} : settings.FolderMapping.statusFolders

        // check if already exists
        if (aliases[originalName] === newAlias) return

        // the original name is not an alias: typing it back removes the alias
        if (newAlias === originalName) delete aliases[originalName]
        else aliases[originalName] = newAlias

        await this.db.setSettings(settings);
        await this.refresh();
    }

    public static resolveFolder( type: string, status: string, mapping: FolderMappingType ): string {
        // 1. Check overrides first — most specific wins
        if (mapping.overrides?.length) {
            const scored = mapping.overrides
                .map(rule => {
                    const typeMatch   = !rule.type   || rule.type   === type
                    const statusMatch = !rule.status || rule.status === status
                    if (!typeMatch || !statusMatch) return null
                    const score = (rule.type ? 1 : 0) + (rule.status ? 1 : 0)
                    return { path: rule.path, score }
                })
                .filter(Boolean)
                .sort((a, b) => b!.score - a!.score)

            if (scored.length) return scored[0]!.path
        }

        // 2. Apply type alias to consolidate folders
        const folderType = mapping.typeAliases?.[type] ?? type;

        // 3. Build path from root + type + statusFolder ( a status without an alias keeps its own name )
        const statusFolder = mapping.statusFolders?.[status] ?? status
        if (statusFolder) return `${mapping.root}/${folderType}/${statusFolder}`

        // 4. Nothing matched
        return `${mapping.root}/${mapping.defaultPath}`;
    }

    /**
     * Every folder an item of these types can be in: one per read status of each type, then the default folder. In the
     * order of the types, so a bookmark in a folder of the first type is found first.
     */
    public static foldersOfTypes( types: readonly string[], statuses: readonly string[], mapping: FolderMappingType ): string[] {
        const folders = types.flatMap(type => statuses.map(status => FolderMapping.resolveFolder(type, status, mapping)));
        return [...new Set([...folders, `${mapping.root}/${mapping.defaultPath}`])];
    }

    private setFormulaOfFolderMapping(): void {
        if (!this.formulaOfFolderMapping || !this.formulaOfErrorFolderMapping) return
        this.formulaOfFolderMapping.textContent = "<Root>/<Novel Type>/<Read Status>/<page>";
        this.formulaOfErrorFolderMapping.textContent = "<Root>/Unsorted/<page>";
    }
    private loadExistingAliases(settings: Settings) {
        if (!this.activeReadStatuses || !this.activeTypeAliases) return

        
        this.activeReadStatuses.innerHTML = ''
        this.activeTypeAliases.innerHTML = ''
        
        const statuses = this.activeAliases(settings.FolderMapping.statusFolders);
        const types = this.activeAliases(settings.FolderMapping.typeAliases);

        this.setShown('#activeAliasesHeader-ReadStatus', statuses.length > 0);
        this.setShown('#activeReadStatuses', statuses.length > 0);
        this.setShown('#activeAliasesHeader-NovelType', types.length > 0);
        this.setShown('#activeTypeAliases', types.length > 0);
        this.setShown('.FolderMapping_ActiveAliases', statuses.length > 0 || types.length > 0);

        for (const [key, value] of statuses) { 
            const row = this.buildAliasRow(key, value, false)
            this.activeReadStatuses.appendChild(row)
        }
        for (const [key, value] of types) {
            const row = this.buildAliasRow(key, value, true)
            this.activeTypeAliases.appendChild(row)
        }
    }

    /** The renamed folders: older versions stored every status under its own name, which renames nothing */
    private activeAliases(aliases: Record<string, string> | undefined): [string, string][] {
        return Object.entries(aliases ?? {}).filter(([original, alias]) => alias !== original);
    }
    private setShown(selector: string, shown: boolean): void {
        const element = getElement<HTMLElement>(selector);
        if (element) element.style.display = shown ? '' : 'none';
    }

    private loadExistingRules(settings: Settings) {
        if (!this.activeCustomRules) return
        this.activeCustomRules.innerHTML = ''

        const mapping = settings.FolderMapping
        this.setShown('#activeCustomRulesContainer', !!mapping.overrides?.length);
        for (const rule of mapping.overrides ?? []) {
            const row = this.buildRuleRow(
                rule.type   ?? 'any',
                rule.status ?? 'any',
                rule.path
            )
            this.activeCustomRules!.appendChild(row)
        }
    }
    private buildAliasRow(OriginalName: string, newAlias: string, isNovelType: boolean = false): HTMLElement {
        const row = document.createElement('div')
        row.className = 'folder-mapping-row'
        row.dataset.OriginalName = OriginalName
        row.dataset.newAlias = newAlias

        const label = document.createElement('span')
        label.className = 'folder-mapping-label';
        label.textContent = `${OriginalName} → `

        const edit = document.createElement('input');
        edit.type = 'text';
        edit.className = 'folder-mapping-edit-alias';
        edit.setAttribute('aria-label', `Folder name replacing ${OriginalName}`);
        edit.value = newAlias;
        edit.addEventListener('change', async () => {
            const updatedAlias = edit.value.trim();
            if (!updatedAlias) {
                edit.value = newAlias;
                return;
            }
        });
        const editBtn = document.createElement('button');
        editBtn.textContent = 'Save';
        editBtn.setAttribute('aria-label', `Save alias for ${OriginalName}`);
        editBtn.addEventListener('click', async () => {
            const updatedAlias = edit.value.trim();
            if (!updatedAlias) return;
            await this.addNewAliasToFolderMapping(OriginalName, updatedAlias, isNovelType);
            this.temporaryStatus(`Saved: ${OriginalName} → ${updatedAlias}`, this.saveStatusFolderMapping_newAliases)
        })

        const removeBtn = document.createElement('button')
        removeBtn.textContent = 'Remove'
        removeBtn.setAttribute('aria-label', `Remove alias for ${OriginalName}`);
        // the list is rebuilt once the removal is saved, so a failed removal keeps its row
        removeBtn.addEventListener('click', () => this.removeAliasFromFolderMapping(OriginalName, isNovelType))

        row.append(label, edit, editBtn, removeBtn)
        return row
    }
    private buildRuleRow(type: string | undefined, status: string | undefined, path: string): HTMLElement {
        const row = document.createElement('div')
        row.className = 'folder-mapping-row'
        row.dataset.type = type
        row.dataset.status = status

        const label = document.createElement('span')
        label.className = 'folder-mapping-label';
        label.textContent = `${type} · ${status} → `

        const edit = document.createElement('input');
        edit.className = 'folder-mapping-edit-override';
        const ruleName = `${type} + ${status}`;
        edit.setAttribute('aria-label', `Folder path for ${ruleName}`);
        edit.type = 'text';
        edit.value = path;
        edit.addEventListener('change', async () => {
            const updatedAlias = edit.value.trim();
            if (!updatedAlias) {
                edit.value = path;
                return;
            }
        });
        const editBtn = document.createElement('button');
        editBtn.textContent = 'Save';
        editBtn.setAttribute('aria-label', `Save rule ${ruleName}`);
        editBtn.addEventListener('click', async () => {
            const updatedAlias = edit.value.trim();
            if (!updatedAlias) return;
            type = type === 'any' ? undefined : type
            status = status === 'any' ? undefined : status
            await this.addFolderMappingRule(type, status, updatedAlias);
            this.temporaryStatus(`Saved: ${type} + ${status} → ${updatedAlias}`, this.saveStatusFolderMapping_newAliases)
        })

        const removeBtn = document.createElement('button')
        removeBtn.textContent = 'Remove'
        removeBtn.setAttribute('aria-label', `Remove rule ${ruleName}`);
        removeBtn.addEventListener('click', async () => {
            await this.removeFolderMappingRule(type, status)
            row.remove()
        })

        row.append(label, edit, editBtn, removeBtn)
        return row
    }

    private populateAddAliases(settings: Settings) {
        const allNovelTypes = [...settings.ContentTypesAndStatuses.TYPE_OPTIONS];
        const AllReadStatuses = [...settings.ContentTypesAndStatuses.STATUS_OPTIONS]
        // populate addAliasToSelect
        // remove those who are already added as aliases
        const aliasedTypes = new Set(this.activeAliases(settings.FolderMapping.typeAliases).map(([original]) => original));
        const aliasedStatuses = new Set(this.activeAliases(settings.FolderMapping.statusFolders).map(([original]) => original));
        const NovelTypes = allNovelTypes.filter((NovelType) => !aliasedTypes.has(NovelType))
        const ReadStatuses = AllReadStatuses.filter((ReadStatus) => !aliasedStatuses.has(ReadStatus));

        this.setShown('#AddAliasToNovelTypeContainer', NovelTypes.length > 0);
        this.setShown('#AddAliasToReadStatusContainer', ReadStatuses.length > 0);
        this.setShown('.card.FolderMapping_RenameOrAddAlias', NovelTypes.length > 0 || ReadStatuses.length > 0);
        this.populateSelect(this.addNovelTypeAliasToSelect, NovelTypes);
        this.populateSelect(this.addReadStatusAliasToSelect, ReadStatuses);
    }


    private populateSelect(selectEl: HTMLSelectElement | null, options: string[]): HTMLSelectElement {
        if (!selectEl) throw new Error("Element not found");
        this.fillSelect(selectEl, options);
        return selectEl;
    }

    private populateSubFolders(settings: Settings) {
        const allNovelTypes = [...settings.ContentTypesAndStatuses.TYPE_OPTIONS];
        const AllReadStatuses = [...settings.ContentTypesAndStatuses.STATUS_OPTIONS]
        // add_NovelTypes_Subfolder_To_Select
        this.populateSelect(this.add_NovelTypes_Subfolder_To_Select, allNovelTypes);
        // add_ReadStatuses_Subfolder_To_Select
        this.populateSelect(this.add_ReadStatuses_Subfolder_To_Select, AllReadStatuses);
        // populate middle word
        const NovelType = this.add_NovelTypes_Subfolder_To_Select?.value;
        this.add_NovelTypes_Subfolder_Word!.textContent = `/${NovelType}/`;
        const ReadStatus = this.add_ReadStatuses_Subfolder_To_Select?.value;
        this.add_ReadStatuses_Subfolder_Word!.textContent = `/${ReadStatus}/`;
    }

    private populateFolderMappingsCustomRules(settings: Settings) {
        const allNovelTypes = [...settings.ContentTypesAndStatuses.TYPE_OPTIONS];
        const AllReadStatuses = [...settings.ContentTypesAndStatuses.STATUS_OPTIONS]
        // addCustomRuleToSelect_NovelType
        this.populateSelect(this.addCustomRuleToSelect_NovelType, allNovelTypes);
        // addCustomRuleToSelect_ReadStatus
        this.populateSelect(this.addCustomRuleToSelect_ReadStatus, AllReadStatuses);
    }
    private async addFolderMappingRule( type: AnyNovelType | undefined, status: AnyReadStatus | undefined, path: string ): Promise<void> {
        try {
            if (!path.trim()) throw new Error('Path cannot be empty')
            if (!type && !status) throw new Error('At least one of type or status must be set')

            const settings = await this.db.getSettings();
            const mapping = settings.FolderMapping

            // Check if an identical rule already exists
            const duplicate = mapping.overrides?.find(r => r.type === type && r.status === status)
            if (duplicate) throw new Error(`Rule for ${type ?? 'any'} + ${status ?? 'any'} already exists`)

            const newRule: FolderRule = {
                ...(type   && { type }),
                ...(status && { status }),
                path: path.trim()
            }

            const updatedMapping: FolderMappingType = { ...mapping, overrides: [...(mapping.overrides ?? []), newRule] }

            await this.db.setSettings({ ...settings, FolderMapping: updatedMapping });
            await this.refresh();

            this.temporaryStatus( `Rule added: ${type ?? 'any'} + ${status ?? 'any'} → ${path}`, this.saveStatusFolderMapping_newOverrides)
            debugLog(`[FolderMapping] Added rule: ${type ?? 'any'} + ${status ?? 'any'} → ${path}`)
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown error'
            logConsoleError('[FolderMapping] addFolderMappingRule:', message)
            this.temporaryStatus(  `Error: ${message}`, this.saveStatusFolderMapping_newOverrides, 3000)
        }
    }
    private async removeAliasFromFolderMapping( OriginalName: string, isNovelType: boolean ): Promise<void> {
        try {
            const settings = await this.db.getSettings();
            const mappingAlias = isNovelType ? settings.FolderMapping.typeAliases : settings.FolderMapping.statusFolders

            // Early checks to prevent unnecessary operations
            if (!mappingAlias || !mappingAlias?.[OriginalName]) throw new Error('Alias not found')
            delete mappingAlias[OriginalName];

            await this.db.setSettings(settings);
            await this.refresh();

            this.temporaryStatus(`Rule removed`, this.saveStatusFolderMapping_overrides)
            debugLog(`[FolderMapping] Removed rule: ${OriginalName}`)
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown error'
            logConsoleError('[FolderMapping] removeAliasFromFolderMapping:', message)
            this.temporaryStatus(`Error: ${message}`, this.saveStatusFolderMapping_newAliases, 3000)
        }
    }
    private async removeFolderMappingRule( type: AnyNovelType | undefined, status: AnyReadStatus | undefined ): Promise<void> {
        try {
            const settings = await this.db.getSettings();
            const mapping = settings.FolderMapping;

            const before = mapping.overrides?.length ?? 0
            const filtered = mapping.overrides?.filter(
                r => !(r.type === type && r.status === status)
            ) ?? []

            if (filtered.length === before) throw new Error(`No rule found for ${type ?? 'any'} + ${status ?? 'any'}`)

            await this.db.setSettings({ ...settings, FolderMapping: { ...mapping, overrides: filtered } });
            await this.refresh();

            this.temporaryStatus(`Rule removed`, this.saveStatusFolderMapping_overrides)

            debugLog(`[FolderMapping] Removed rule: ${type ?? 'any'} + ${status ?? 'any'}`)

        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown error'
            logConsoleError('[FolderMapping] removeFolderMappingRule:', message)
            this.temporaryStatus(`Error: ${message}`, this.saveStatusFolderMapping_overrides, 3000)
        }
    }
    private async setTypeAliases( folderName: AnyNovelType, Alias: string ): Promise<void> {
        try {
            if (!Alias.trim() || !folderName.trim()) throw new Error('Folder Alias cannot be empty')
            if (folderName === Alias) throw new Error('Folder name and Alias cannot be the same')


            const settings = await this.db.getSettings();
            const mergedData = { ...settings, FolderMapping: { ...settings.FolderMapping, typeAliases: { ...settings.FolderMapping.typeAliases, [folderName]: Alias.trim() }}};
            await this.db.setSettings(mergedData);
            await this.refresh();

            this.temporaryStatus(`Saved: ${folderName} → ${Alias}`, this.saveStatusFolderMapping_newAliases)
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown error'
            logConsoleError('[FolderMapping] setTypeAliases:', message)
            this.temporaryStatus(`Error: ${message}`, this.saveStatusFolderMapping_newAliases, 3000)
        }
    }
    private async setStatusFolder( folderName: AnyReadStatus, Alias: string ): Promise<void> {
        try {
            if (!Alias.trim() || !folderName.trim()) throw new Error('Folder Alias cannot be empty')
            if (folderName === Alias) throw new Error('Folder name and Alias cannot be the same')


            const settings = await this.db.getSettings();
            const mergedData = { ...settings, FolderMapping: { ...settings.FolderMapping, statusFolders: { ...settings.FolderMapping.statusFolders, [folderName]: Alias.trim() }}};
            await this.db.setSettings(mergedData);
            await this.refresh();

            this.temporaryStatus(`Saved: ${folderName} → ${Alias}`, this.saveStatusFolderMapping_newAliases)
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown error'
            logConsoleError('[FolderMapping] setStatusFolder:', message)
            this.temporaryStatus(`Error: ${message}`, this.saveStatusFolderMapping_newAliases, 3000)
        }
    }
    private async setDefaultPath(): Promise<void> {
        try {
            const path = this.unsortedPath?.value.trim()
            if (!path) throw new Error('Path cannot be empty')

            const settings = await this.db.getSettings();
            const mergedData = { ...settings, FolderMapping: { ...settings.FolderMapping, defaultPath: path.trim() } };
            await this.db.setSettings(mergedData);
            await this.refresh();

            this.temporaryStatus(`Saved: ${path}`, this.unsortedPathStatus)

        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown error'
            logConsoleError('[FolderMapping] setDefaultPath:', message)
            this.temporaryStatus(`Error: ${message}`, this.unsortedPathStatus, 3000)
        }
    }
    private async setRootPath(): Promise<void> {
        try {
            const path = this.rootPath?.value.trim()
            if (!path) throw new Error('Path cannot be empty')

            const settings = await this.db.getSettings();
            const mergedData = { ...settings, FolderMapping: { ...settings.FolderMapping, root: path.trim() } };
            await this.db.setSettings(mergedData);
            await this.refresh();

            this.temporaryStatus(`Saved: ${path}`, this.rootPathStatus)
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown error'
            logConsoleError('[FolderMapping] setRootPath:', message)
            this.temporaryStatus( `Error: ${message}`, this.rootPathStatus, 3000)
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
        // get root path from settings
        const settings = await this.db.getSettings();
        const rootPath = settings.FolderMapping.root ?? null;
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
}