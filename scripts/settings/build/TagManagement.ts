
import { debugLog } from "../../shared/utils/Log";
import { defaultSettings } from "../../shared/constants";
import { type Hermidata, type Settings } from "../../shared/types";
import { ErrorMessage } from "../../shared/utils/ErrorMessage";
import { getElement } from "../../shared/utils/Selection";
import { Build } from "../build";

export class TagManagement extends Build {

    private allTagsUsed: Map<number, string> = new Map();
    
    private readonly tagColoring: Record<string, string> = {}; // { tag: color }


    private readonly addTag = getElement<HTMLInputElement>("#addTag");
    private readonly addTagBtn = getElement<HTMLButtonElement>("#addTagBtn");
    
    private readonly tagEditContainer = getElement<HTMLDivElement>("#tagEditContainer");

    private readonly colorTagsBtn = getElement<HTMLButtonElement>("#saveTagColoringBtn");

    private readonly tagMergeSelect1 = getElement<HTMLSelectElement>("#tagMergeSelect1");
    private readonly tagMergeSelect2 = getElement<HTMLSelectElement>("#tagMergeSelect2");
    private readonly mergeTagsBtn = getElement<HTMLButtonElement>("#mergeTags");


    private maxSetColorCount = 0;
    private shownTags = "";

    public async init() {
        await this.ensureSettingsUpToDate();
        await this.showStored();

        this.bindEvents();
    }
    public override async showStored() {
        const settings = await this.db.getSettings();
        this.allTagsUsed = await this.getAllTagsUsed();

        // color tags: replaced, not merged, so a colour removed elsewhere does not come back with the next save
        for (const tag of Object.keys(this.tagColoring)) delete this.tagColoring[tag];
        await this.loadTagColoring(settings);

        const tags = JSON.stringify([[...this.allTagsUsed.values()], this.tagColoring]);
        if (tags === this.shownTags) return;
        this.shownTags = tags;

        // update/remove tag
        const renames = this.typedRenames();
        this.populateUpdateRemoveTagForm();
        this.restoreRenames(renames);
        // merge tags
        const picked = [this.tagMergeSelect1?.value, this.tagMergeSelect2?.value];
        this.populateTagMergeSelect();
        this.syncTagMergeSelect(picked);
    }
    private renameInputs(): HTMLInputElement[] {
        return Array.from(this.tagEditContainer?.children ?? [], row => row.children[0] as HTMLInputElement);
    }
    /** New names typed but not yet saved with Update, by tag */
    private typedRenames(): Map<string, string> {
        return new Map(this.renameInputs()
            .filter(input => input.value !== input.dataset.tag)
            .map(input => [input.dataset.tag!, input.value]));
    }
    private restoreRenames(renames: Map<string, string>) {
        for (const input of this.renameInputs()) input.value = renames.get(input.dataset.tag!) ?? input.value;
    }
    syncTagMergeSelect(picked: (string | undefined)[] = []) {
        if (!this.tagMergeSelect1 || !this.tagMergeSelect2) return;
        this.tagMergeSelect1.selectedIndex = 0;
        this.tagMergeSelect2.selectedIndex = this.tagMergeSelect2.options.length > 1 ? 1 : 0;
        const tags = new Set(this.allTagsUsed.values());
        const [first, second] = picked;
        if (first && second && tags.has(first) && tags.has(second)) {
            this.tagMergeSelect1.value = first;
            this.tagMergeSelect2.value = second;
        }
        this.syncBoth(this.tagMergeSelect1, this.tagMergeSelect2);
    }
    private async ReloadForms() {
        await this.showStored();
    }
    public async resetValues() {
        // reset settings in IndexedDB
        const settings = await this.db.getSettings();
        settings.TagManagement = defaultSettings.TagManagement;
        await this.db.setSettings(settings);
        await this.ReloadForms();
    }

    private populateUpdateRemoveTagForm() {
        if (!this.tagEditContainer) return;
        this.tagEditContainer.innerHTML = "";
        // with few tags in use, also offer those that only have a colour. A tag in use has a colour too: once each
        const allTagsUsed = this.allTagsUsed.size < 5
        ? Array.from(new Set([...Object.keys(this.tagColoring), ...this.allTagsUsed.values()]))
        : Array.from(this.allTagsUsed.values());
        for ( const tag of allTagsUsed ) this.CreateEditAndRemoveDiv(this.tagEditContainer, tag);

    }
    private CreateEditAndRemoveDiv(container: HTMLDivElement, input: string ): HTMLDivElement {
        if (!container) return container;

        const item = document.createElement("div");
        item.classList = "EditORemoveItem";

        const inputElement = document.createElement("input");
        inputElement.type = "text";
        inputElement.classList = "EditORemoveItem-input";
        inputElement.id = `editTagInput-${input}`;
        inputElement.setAttribute("aria-label", `Tag name ${input}`);
        inputElement.value = input;
        inputElement.dataset.tag = input;

        const updateBtn = document.createElement("button");
        updateBtn.type = "button";
        updateBtn.classList = "EditORemoveItem-updateBtn";
        updateBtn.textContent = "Update";
        updateBtn.setAttribute("aria-label", `Update tag ${input}`);
        updateBtn.addEventListener("click", () => {
            const editTagInput = getElement<HTMLInputElement>(`#editTagInput-${input}`);
            if (!editTagInput) return;
            const oldValue = editTagInput.dataset.tag;
            const value = editTagInput.value;
            if (value === oldValue || !value || !oldValue) return;
            this.updateTag(oldValue, value);
            this.updateTagColor(this.tagColoring);
        });
        const tagColoringInput = this.buildTagColoringForm(input);

        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.classList = "EditORemoveItem-removeBtn";
        removeBtn.textContent = "Remove";
        removeBtn.setAttribute("aria-label", `Remove tag ${input}`);
        removeBtn.addEventListener("click", () => {
            item.remove(); // remove front-end
            this.deleteTag(input); // remove back-end
        });

        item.append(inputElement, tagColoringInput, updateBtn, removeBtn);
        container.appendChild(item);
        return container;
    }
    private populateTagMergeSelect() {
        this.tagMergeSelect1?.replaceChildren();
        this.tagMergeSelect2?.replaceChildren();
        for (const tag of this.allTagsUsed.values()) {
            const option = document.createElement("option");
            option.classList = "tag-merge-select-option_1";
            option.value = tag;
            option.text = tag;
            this.tagMergeSelect1?.add(option);
        }
        for (const tag of this.allTagsUsed.values()) {
            const option = document.createElement("option");
            option.classList = "tag-merge-select-option_2";
            option.value = tag;
            option.text = tag;
            this.tagMergeSelect2?.add(option);
        }
    }
    private syncExclusion(select: HTMLSelectElement, otherSelect: HTMLSelectElement) {
        const chosen = select.value;
        [...otherSelect.options].forEach(opt => {
            opt.disabled = (opt.value === chosen) && (opt.value !== otherSelect.value);
        });
    }
    private syncBoth(selectA: HTMLSelectElement | null, selectB: HTMLSelectElement | null) {
        if (!selectA || !selectB) return;
        this.syncExclusion(selectA, selectB);
        this.syncExclusion(selectB, selectA);
        if (this.mergeTagsBtn) this.mergeTagsBtn.disabled = selectA.options.length < 2;
    }



    private bindEvents() {
        this.addTagBtn?.addEventListener("click", async () => {
            await this.addNewTag();
            await this.ReloadForms();
        });
        this.mergeTagsBtn?.addEventListener("click", async () => {
            const toBeRemoved = this.tagMergeSelect1
            const toSurvive = this.tagMergeSelect2
            if (!toBeRemoved || !toSurvive) return;
            const toBeRemovedValue = toBeRemoved.value;
            const toSurviveValue = toSurvive.value;
            if (!toBeRemovedValue || !toSurviveValue || toBeRemovedValue === toSurviveValue) return;
            await this.mergeTags(toBeRemovedValue, toSurviveValue);
            await this.ReloadForms();
        });
        this.colorTagsBtn?.addEventListener("click", async () => {
            await this.saveAllTagColoring();
            await this.ReloadForms();
        })
        this.tagMergeSelect1?.addEventListener('change', () => this.syncBoth(this.tagMergeSelect1, this.tagMergeSelect2));
        this.tagMergeSelect2?.addEventListener('change', () => this.syncBoth(this.tagMergeSelect1, this.tagMergeSelect2));
    }
    private async addNewTag() {
        const settings = await this.db.getSettings();
        const newTag = this.addTag?.value;
        if (newTag) {
            settings.TagManagement.tagColoring[newTag] = this.setNewColor();
            await this.db.setSettings(settings);
        }
    }
    private setNewColor() {
        // get all colors used
        const allColors = Object.values(this.tagColoring);
        // put all colors in an set
        const allColorsSet = new Set(allColors);
        // get a random color that is not in the set
        const randomColor = this.getRandomColor(allColorsSet);
        return randomColor;
    }
    private getRandomColor(usedColorSet: Set<string>): string {
        // generate a random string of numbers length 6
        const randomString = Math.floor(Math.random() * 16777215).toString(16);
        // convert the string to a hex color
        const randomColor = `#${randomString}`;
        // check if the color is in the set
        if (usedColorSet.has(randomColor) && this.maxSetColorCount < 20) {
            // if it is, call the function again
            this.maxSetColorCount++;
            return this.getRandomColor(usedColorSet);
        }
        // if it is not, return the color
        this.maxSetColorCount = 0;
        return randomColor;
    }

    private async getAllTagsUsed(): Promise<Map<number, string>> {
        const allHermidataRecord = await this.db.getAllHermidata();
        const allHermidata = Object.values(allHermidataRecord);
        const allTagsUsed = allHermidata.flatMap(item => item.meta?.tags || []);
        const tagsSet = new Set(allTagsUsed);
        const allUniqueTags = Array.from(tagsSet).filter(tag => tag !== '');
        return new Map(allUniqueTags.entries());
    }

    private buildTagColoringForm(tag: string) {
        const input = document.createElement("input");
        input.classList.add("tagColoringInput");
        input.type = "color";
        input.value = this.tagColoring[tag];
        input.dataset.tag = tag;
        input.setAttribute("aria-label", `Color of tag ${tag}`);
        input.dataset.color = this.tagColoring[tag];

        input.addEventListener("input", async () => {
            this.tagColoring[tag] = input.value;
            await this.saveTagColoring(this.tagColoring);
        });
        return input;
    }
    private async saveAllTagColoring() {
        await this.saveTagColoring(this.tagColoring);
    }
    private async saveTagColoring(tagColoringInput: { [tag: string]: string }) {
        const settings = await this.db.getSettings();
        await this.db.setSettings({ ...settings, TagManagement: { ...settings.TagManagement, tagColoring: tagColoringInput } });
        debugLog("Tag colors saved.");
    }


    private async loadTagColoring(Settings: Settings) {
        const defaultTagColoring = await this.createDefaultTagColor();
        const storedTagColoring = Object.keys(Settings.TagManagement.tagColoring).length > 0 ? Settings.TagManagement.tagColoring : defaultTagColoring;
        Object.assign(this.tagColoring, storedTagColoring);
        await this.updateTagColor(storedTagColoring);
    }
    private async createDefaultTagColor(): Promise<{ [tag: string]: string }> {
        const defaultColor = 'white';
        const defaultTagColor: { [tag: string]: string } = {};
        this.allTagsUsed.forEach(tag => defaultTagColor[tag] = defaultColor );
        return defaultTagColor
    }
    private async updateTagColor(alreadyExist: { [tag: string]: string }) {
        this.allTagsUsed.forEach(f => { if (!alreadyExist[f]) this.tagColoring[f] = 'white' })
    }
    private async updateTag(oldTag: string, newTag: string) {
        const Settings = await this.db.getSettings();

        // update color of new tag
        this.tagColoring[newTag] = this.tagColoring[oldTag];
        delete this.tagColoring[oldTag];
        await this.db.setSettings({ ...Settings, TagManagement: { ...Settings.TagManagement, tagColoring: this.tagColoring } });

        // update all hermidata
        await this.changeTagOnItems(oldTag, tags => tags.map(t => t === oldTag ? newTag : t));
        await this.ResetLocalFilters();
    }
    private async deleteTag(tag: string) {
        // remove tag color
        delete this.tagColoring[tag];
        await this.saveAllTagColoring();

        // remove all instance of tag
        await this.changeTagOnItems(tag, tags => tags.filter(t => t !== tag));
        await this.ResetLocalFilters();
    }
    private async mergeTags(toBeRemovedTag: string, trueTag: string) {
        await this.changeTagOnItems(toBeRemovedTag, tags => tags.map(t => t === toBeRemovedTag ? trueTag : t));
        await this.ResetLocalFilters();
    }
    /** Rewrites the tags of every item that has `tag`, and saves those items in one go ( stamped, so sync carries it ). A failed save is shown */
    private async changeTagOnItems(tag: string, change: (tags: string[]) => string[]): Promise<void> {
        const changed: Hermidata[] = [];
        for (const hermidata of Object.values(await this.db.getAllHermidata())) {
            if (!hermidata.meta?.tags?.includes(tag)) continue;
            hermidata.meta.tags = change(hermidata.meta.tags);
            changed.push(hermidata);
        }
        try {
            await this.db.saveAllHermidata(changed);
        } catch (error) {
            new ErrorMessage(`Could not save the tag change on ${changed.length} item${changed.length === 1 ? '' : 's'}.`, undefined, { details: [error] }).sendMessage();
        }
    }
}