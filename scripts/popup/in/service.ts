import type { CurrentTab, Hermidata, LinkPage, LinkSave, Settings, OnlyPlainHermidata, SaveTargetOptions } from "../../shared/types";

import { ext } from "../../shared/utils/BrowserCompat";
import { HermidataModel } from "../../shared/utils/HermidataSelector";
import { getChapterFromTitle } from "../../shared/utils/StringOutput";

import { createSeparateItem, getPagePosition, updateChapterProgress } from "../core/save";
import { PastHermidata, type PastHermidataPromptOptions } from "../core/Past";
import { AmbiguousItemError, NoPastFoundError, PartialSaveError, SaveFailedError, UnsureMatchError } from "../../shared/utils/dedicatedErrors";
import { getMatchConfidence } from "../core/ItemResolver";


type SaveTargetExecutor = ( data: OnlyPlainHermidata, args: SaveTargetOptions ) => Promise<boolean | { success: false; errors: string[] }>;

const sendSaveMessage: SaveTargetExecutor = async (data, args) => 
    await ext.runtime.sendMessage({ type: "SAVE_NOVEL", data, args }) as boolean | { success: false; errors: string[] };

export class HermidataService {

    private hermidata: HermidataModel | null = null;
    private readonly settings: Settings;
    private readonly executeSaveTargets: SaveTargetExecutor;
    private readonly pastPrompts?: PastHermidataPromptOptions;


    constructor(settings: Settings, executeSaveTargets: SaveTargetExecutor = sendSaveMessage, pastPrompts?: PastHermidataPromptOptions ) {
        this.settings = settings;
        this.executeSaveTargets = executeSaveTargets;
        this.pastPrompts = pastPrompts;
    }

    /**
     * Stores the progress, then sends it to the save targets; throws PartialSaveError when only a target failed.
     * previous: the item as saved before this save ( its id and type change with a type change ), so the sheet finds its
     * row and the bookmark is looked for in the folders of its old type too
     * pageIsOpen: false when the item's page is not the active tab, whose scroll position then says nothing about it
     */
    public async saveHermidata(hermidata: HermidataModel, previous?: Pick<Hermidata, 'id' | 'novelType'> | null, pageIsOpen: boolean = true): Promise<boolean> {
        this.hermidata = hermidata;

        // update hermidata with latest values
        await this.updateHermidata(pageIsOpen);


        const allowedSendSHeet = this.settings.ExtensionBehaviour.SaveTarget.GoogleSpreadsheet;
        const allowedSendBookmark = this.settings.ExtensionBehaviour.SaveTarget.BrowserBookmark;

        const savedInStorage = await updateChapterProgress(this.hermidata, this.pastPrompts);
        const failedTargets = await this.saveBookmarkOrAndSheet({allowedSendBookmark, allowedSendSHeet}, previous);

        if (failedTargets.length === 0) return savedInStorage;
        if (savedInStorage) throw new PartialSaveError(failedTargets);
        throw new Error(failedTargets.join('\n'));
    }

    /** Saves the page as a new item next to a same-titled one, instead of updating that one */
    public async saveAsSeparateItem(page: HermidataModel): Promise<boolean> {
        const item = await createSeparateItem(page.title, page.GetUrl(), page.novelType);
        page.id = item.id; // the normal save now finds the new item by its id
        return this.saveHermidata(page);
    }

    public async saveCurrentTab(tab: Pick<CurrentTab, "pageTitle" | "url">): Promise<HermidataModel> {
        const defaults = this.settings.DefaultBookmarkSettings.DefaultChoice;
        const candidate = HermidataModel.from(defaults.novelType, defaults.readStatus, defaults.novelStatus);
        candidate.SetFromTab({
            ...tab,
            currentChapter: getChapterFromTitle(tab.pageTitle, tab.url) || 0
        });

        // decide before SetPast: it copies the saved item into the candidate by reference, so a refused save would still change the cached item
        const past = await this.findCertainPast(candidate);
        if (!past.pastHermidata) throw new NoPastFoundError(tab.url);

        await candidate.SetPast(past);

        const saved = await this.saveHermidata(candidate);
        if (!saved) throw new SaveFailedError();
        return candidate;
    }

    /**
     * Saves a link without opening it: a new item gets the context menu defaults, a saved one only moves to the link's chapter.
     * A link to an earlier chapter, or to no chapter ( a series page ), never takes progress away: nothing is written then.
     */
    public async saveLink(page: LinkPage): Promise<LinkSave> {
        const defaults = this.settings.DefaultBookmarkSettings.DefaultChoiceText_Menu;
        const chapter = getChapterFromTitle(page.pageTitle, page.url) || 0;
        const candidate = HermidataModel.from(defaults.novelType, defaults.readStatus, defaults.novelStatus);
        candidate.SetFromTab({ ...page, currentChapter: chapter });

        const past = await this.findCertainPast(candidate);
        const saved = past.pastHermidata && new HermidataModel(past.pastHermidata);
        if (saved && chapter < saved.GetChapter()) return { hermidata: saved, outcome: 'unchanged' };

        if (saved) await candidate.SetPast(past);
        else {
            candidate.normalizeTags(defaults.tags);
            candidate.id = (await createSeparateItem(candidate.title, page.url, candidate.novelType, defaults.notes)).id;
            candidate.meta.notes = defaults.notes; // the sheet row is written from the candidate
        }

        if (!await this.saveHermidata(candidate, null, false)) throw new SaveFailedError();
        return { hermidata: candidate, outcome: saved ? 'updated' : 'added' };
    }

    /** Looks up the saved item of a page when there is no UI to ask in: throws rather than guess between items */
    private async findCertainPast(candidate: HermidataModel): Promise<PastHermidata> {
        const past = new PastHermidata(candidate, this.pastPrompts);
        const found = await past.init();

        // several same-titled items and no clear winner
        if (past.resolution?.kind === 'ambiguous') throw new AmbiguousItemError(candidate.GetUrl(), past.resolution.candidates.length);
        // only the title matches ( e.g. a site the item was never saved from )
        if (getMatchConfidence(past.resolution) === 'unsure') throw new UnsureMatchError(candidate.GetUrl(), candidate.title);

        if (found) past.choose(found); // settled: SetPast reuses it instead of looking it up again
        return past;
    }

    private async updateHermidata(pageIsOpen: boolean): Promise<void> {
        this.updateHermidataChapterHistory();
        this.updateHermidataSources();
        if (pageIsOpen) await this.setScrollPosition();
    }
    private updateHermidataSources() {
        if (!this.hermidata) return
        const url = this.hermidata.GetUrl();
        if (!url) return
        const currentUrlSource = new URL(url).hostname.replace(/^www\./, "");
        const possibleRSSSource = this.hermidata.GetLatestRssFeed()?.domain;
        const altSources = this.hermidata.meta.altSources;

        // check if url is already in sources
        if (!altSources.includes(currentUrlSource)) this.hermidata.meta.altSources.push(currentUrlSource);
        // check if RSS source is different / isn't saved in alt sources
        if (possibleRSSSource && !altSources.includes(possibleRSSSource)) this.hermidata.meta.altSources.push(possibleRSSSource);
        // NOTE: hermidata.source is the latest source used NOT the first used
        // NOTE: first used is the first item in altSources
        if (!this.hermidata.source.trim()) this.hermidata.source = currentUrlSource;

        // remove duplicates & empty entries
        this.hermidata.meta.altSources = Array.from( new Set(this.hermidata.meta.altSources) ).filter(Boolean);
    }
    private updateHermidataChapterHistory() {
        if (!this.hermidata) return
        // if history is undefined
        if (this.hermidata.GetHistory() === undefined) this.hermidata.SetHistory([]);
        // only unique chapters in history, so saving again ( e.g. after a failed target ) adds nothing
        const chapter = this.hermidata.GetChapter();
        if (this.hermidata.GetHistory().some(entry => entry.chapter === chapter)) return;
        // max 20 entries in history
        if (this.hermidata.GetHistory().length >= 20) this.hermidata.ShiftHistory();

        this.hermidata.PushHistory(chapter, new Date().toISOString());
    }
    /** The targets that failed, each as a message; empty when all saved */
    private async saveBookmarkOrAndSheet(allowed: {allowedSendBookmark: boolean, allowedSendSHeet: boolean }, previous?: Pick<Hermidata, 'id' | 'novelType'> | null): Promise<string[]> {
        if (!this.hermidata) throw new Error("Hermidata not initialized.");
        const saved = await this.executeSaveTargets(this.hermidata.toJSON(), {
            allowedSendSHeet: allowed.allowedSendSHeet,
            allowedSendBookmark: allowed.allowedSendBookmark,
            ...(previous?.id && previous.id !== this.hermidata.id ? { previousId: previous.id } : {}),
            ...(previous?.novelType && previous.novelType !== this.hermidata.novelType ? { previousType: previous.novelType } : {}),
        });
        if (saved === true) return [];

        const errors = typeof saved === 'object' && saved !== null ? saved.errors : [];
        return errors.length ? errors : ["Could not save to the selected targets."];
    }
    private async setScrollPosition() {
        if (!this.hermidata) throw new Error("Hermidata not initialized.");
        const scrollPositionObject = await getPagePosition();
        const scrollPosition = scrollPositionObject?.[0]?.result;
        this.hermidata.SetScrollPosition(scrollPosition ?? 0);
    }
}