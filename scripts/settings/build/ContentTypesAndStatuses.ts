import { defaultSettings } from "../../shared/constants";
import { type AnyNovelStatus, type AnyNovelType, type AnyReadStatus } from "../../shared/types";
import { getElement } from "../../shared/utils/Selection";
import { Build } from "../build";

export class ContentTypesAndStatuses extends Build {

    private readonly newNovelType = getElement<HTMLSelectElement>("#newNovelType");
    private readonly newNovelStatus = getElement<HTMLSelectElement>("#newNovelStatus");
    private readonly newReadStatus = getElement<HTMLSelectElement>("#newReadStatus");

    private readonly newNovelTypeBtn = getElement<HTMLButtonElement>("#newNovelTypeBtn");
    private readonly newNovelStatusBtn = getElement<HTMLButtonElement>("#newNovelStatusBtn");
    private readonly newReadStatusBtn = getElement<HTMLButtonElement>("#newReadStatusBtn");

    private readonly EditNovelType = getElement<HTMLDivElement>("#EditNovelType");
    private readonly EditNovelStatuses = getElement<HTMLDivElement>("#EditNovelStatuses");
    private readonly EditReadStatuses = getElement<HTMLDivElement>("#EditReadStatuses");

    private shownLists = "";

    public async init() {

        await this.showStored();

        this.bindEvents();
    }

    public override async showStored() {
        await this.populateSelects();
    }

    private bindEvents() {
        this.newNovelTypeBtn?.addEventListener("click", () => this.saveNewNovelType());
        this.newNovelStatusBtn?.addEventListener("click", () => this.saveNewNovelStatus());
        this.newReadStatusBtn?.addEventListener("click", () => this.saveNewReadStatus());
    }
    public async resetValues() {
        // remove all values from inputs
        if (this.newNovelType) this.newNovelType.value = "";
        if (this.newNovelStatus) this.newNovelStatus.value = "";
        if (this.newReadStatus) this.newReadStatus.value = "";

        // reset settings in IndexedDB
        const settings = await this.db.getSettings();
        settings.ContentTypesAndStatuses.TYPE_OPTIONS = defaultSettings.ContentTypesAndStatuses.TYPE_OPTIONS;
        settings.ContentTypesAndStatuses.NOVEL_STATUS_OPTIONS = defaultSettings.ContentTypesAndStatuses.NOVEL_STATUS_OPTIONS;
        settings.ContentTypesAndStatuses.STATUS_OPTIONS = defaultSettings.ContentTypesAndStatuses.STATUS_OPTIONS;
        await this.db.setSettings(settings);
        await this.populateSelects();
    }

    private async populateSelects() {
        const settings = await this.db.getSettings();

        const AllNovelTypes = settings.ContentTypesAndStatuses.TYPE_OPTIONS;
        const AllNovelStatuses = settings.ContentTypesAndStatuses.NOVEL_STATUS_OPTIONS;
        const AllReadStatuses = settings.ContentTypesAndStatuses.STATUS_OPTIONS;

        if (!this.EditNovelType || !this.EditNovelStatuses || !this.EditReadStatuses) return;

        const lists = JSON.stringify([AllNovelTypes, AllNovelStatuses, AllReadStatuses]);
        if (lists === this.shownLists) return;
        this.shownLists = lists;
        for (const container of [this.EditNovelType, this.EditNovelStatuses, this.EditReadStatuses]) container.replaceChildren();

        for (const novelType of AllNovelTypes) this.CreateEditAndRemoveDiv(this.EditNovelType, novelType);
        
        for (const NovelStatus of AllNovelStatuses) this.CreateEditAndRemoveDiv(this.EditNovelStatuses, NovelStatus);
        
        for (const ReadStatus of AllReadStatuses) this.CreateEditAndRemoveDiv(this.EditReadStatuses, ReadStatus);
    };
    private CreateEditAndRemoveDiv(container: HTMLDivElement, input: AnyNovelType | AnyNovelStatus | AnyReadStatus ): HTMLDivElement {
        if (!container) return container;

        const item = document.createElement("div");
        item.classList = "EditORemoveItem";

        const inputElement = document.createElement("input");
        inputElement.type = "text";
        inputElement.classList = "EditORemoveItem-input";
        inputElement.value = input;
        inputElement.setAttribute("aria-label", `Name ${input}`);

        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.classList = "EditORemoveItem-removeBtn";
        removeBtn.textContent = "Remove";
        removeBtn.setAttribute("aria-label", `Remove ${input}`);
        removeBtn.addEventListener("click", async () => {
            // read now: saving a copy from when the list was drawn would undo changes made since
            const settings = await this.db.getSettings();
            // cannot remove last
            if (
                settings.ContentTypesAndStatuses.TYPE_OPTIONS.length === 1 || 
                settings.ContentTypesAndStatuses.NOVEL_STATUS_OPTIONS.length === 1 || 
                settings.ContentTypesAndStatuses.STATUS_OPTIONS.length === 1 ) return;

            item.remove(); // remove front-end
            settings.ContentTypesAndStatuses.TYPE_OPTIONS = settings.ContentTypesAndStatuses.TYPE_OPTIONS.filter((novelType) => novelType !== input);
            settings.ContentTypesAndStatuses.NOVEL_STATUS_OPTIONS = settings.ContentTypesAndStatuses.NOVEL_STATUS_OPTIONS.filter((novelStatus) => novelStatus !== input);
            settings.ContentTypesAndStatuses.STATUS_OPTIONS = settings.ContentTypesAndStatuses.STATUS_OPTIONS.filter((readStatus) => readStatus !== input);
            await this.db.setSettings(settings);
            await this.ResetLocalFilters();
        });

        item.append(inputElement, removeBtn);
        container.appendChild(item);
        return container;
    }



    private async saveNewNovelType() {
        const settings = await this.db.getSettings();
        const newNovelType = this.newNovelType?.value as AnyNovelType | undefined;

        if (!newNovelType) return;

        settings.ContentTypesAndStatuses.TYPE_OPTIONS.push(newNovelType);
        this.ResetLocalFilters();
        this.db.setSettings(settings);
    }
    private async saveNewNovelStatus() {
        const settings = await this.db.getSettings();
        const newNovelStatus = this.newNovelStatus?.value as AnyNovelType | undefined;

        if (!newNovelStatus) return;
        
        settings.ContentTypesAndStatuses.NOVEL_STATUS_OPTIONS.push(newNovelStatus);
        this.ResetLocalFilters();
        this.db.setSettings(settings);
    }
    private async saveNewReadStatus() {
        const settings = await this.db.getSettings();
        const newReadStatus = this.newReadStatus?.value as AnyNovelType | undefined;

        if (!newReadStatus) return;
        
        settings.ContentTypesAndStatuses.STATUS_OPTIONS.push(newReadStatus);
        this.ResetLocalFilters();
        this.db.setSettings(settings);
    }

}