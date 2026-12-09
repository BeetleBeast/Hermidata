import { dbAccess } from "../shared/db/Storage";
import type { Hermidata, Settings } from "../shared/types";
import type { LibraryReloadOptions } from "../shared/types/library";
import { getElement } from "../shared/utils/Selection";
import { ErrorMessage } from "../shared/utils/ErrorMessage";
import { openLink } from "../shared/utils/StringOutput";
import { feed } from "./build/feed";
import { filter } from "./build/setFilter";
import { FilterLogic } from "./build/filterLogic";
import { HermidataMerge } from "./build/merge";
import { HermidataBulkOpen } from "./build/bulkOpen";
import type { DualRangeSlider } from "../shared/utils/DualRangeSlider";
import { hasOpenOverlay, onDataChanged } from "../shared/db/changes";

export class Controller {
    

    private readonly feed: feed;

    private readonly filter: filter;
    
    private readonly filterLogic: FilterLogic;

    private readonly merger: HermidataMerge;

    private readonly bulkOpen: HermidataBulkOpen;

    private readonly reloadData = getElement<HTMLButtonElement>("#reloadData");
    private readonly openReadingList = getElement<HTMLButtonElement>("#openReadingList");

    private readonly gridViewMode = getElement<HTMLButtonElement>("#library-entries-ViewMode-grid");
    private readonly listViewMode = getElement<HTMLButtonElement>("#library-entries-ViewMode-list");

    constructor(allHermidata: Record<string, Hermidata>, settings: Settings) {
        this.feed = new feed(allHermidata, settings);
        this.filter = new filter(allHermidata, settings, this);
        this.filterLogic = new FilterLogic(allHermidata, settings, this);
        this.merger = new HermidataMerge(allHermidata, settings, () => this.reload({ keepTicks: false, newCovers: true }));
        this.bulkOpen = new HermidataBulkOpen(allHermidata, settings);
    }

    public range: DualRangeSlider | null = null;

    /** The reload running now: the next one waits for it, so two never rebuild the page at once */
    private reloading: Promise<void> = Promise.resolve();


    public async init() {
        // build
        await this.feed.restoreViewMode();
        this.feed.build();


        this.filter.build();

        await this.filterLogic.build();
        
        this.merger.build();

        this.bulkOpen.build();


        this.setEventListener();

        // entries and settings saved elsewhere ( popup, background, sync, another tab ) show without a reload
        onDataChanged(changed => this.reload({ newCovers: changed.has('images') }), { stores: ['hermidata', 'images', 'settings'], isBusy: () => this.isBusy() });
    }

    /** Rebuilding the filters now would pull a field or slider out from under the user */
    private isBusy(): boolean {
        if (hasOpenOverlay()) return true;
        const focused = document.activeElement;
        return document.hasFocus() && focused instanceof HTMLElement
            && focused.closest('#filter-container') !== null
            && focused.matches('select, textarea, input:not([type="checkbox"], [type="radio"])');
    }

    private reload(options: LibraryReloadOptions = {}): Promise<void> {
        const done = this.reloading.then(() => this.rebuild(options));
        this.reloading = done.catch(() => undefined);
        return done;
    }

    private async rebuild({ keepTicks = true, newCovers = false }: LibraryReloadOptions) {
        const db = new dbAccess();
        const [allHermidata, settings] = await Promise.all([db.getAllHermidata(), db.getSettings()]);

        for (const builder of [this.feed, this.filter, this.filterLogic, this.merger, this.bulkOpen]) builder.setData(allHermidata, settings);

        const scroll = window.scrollY;
        if (newCovers) this.feed.forgetCovers();
        this.feed.reload({ keepTicks });
        // the options come from the data ( sites, years, ... ): build every section again, then FilterLogic wires them
        this.rebuildFilterOptions();
        await this.filterLogic.reload();
        // after the filters: a ticked entry they hide does not count as selected
        this.merger.reload();
        this.bulkOpen.reload();
        window.scrollTo({ top: scroll, behavior: 'instant' });
    }

    /** The sections come out blank: put back the choices that only live in their inputs */
    private rebuildFilterOptions(): void {
        const stars = this.range?.getValue();
        const tagSearch = getElement<HTMLInputElement>('#tag-search-input')?.value;
        const matchAllTags = getElement('#search-mode-radio-all')?.dataset.state === 'true';

        this.filter.build();

        if (stars) this.range?.setValue(stars.min, stars.max);
        const tagInput = getElement<HTMLInputElement>('#tag-search-input');
        if (tagInput && tagSearch) tagInput.value = tagSearch;
        if (matchAllTags) getElement<HTMLElement>('#search-mode-radio-all')?.click();
    }

    private setEventListener() {
        this.reloadData!.addEventListener('click', () => void this.reload({ newCovers: true }).catch(error => new ErrorMessage("Could not reload the library.", undefined, {
            consoleLevel: 'error',
            details: [error]
        }).sendMessage()));
        this.openReadingList?.addEventListener('click', () => void openLink('ReadingList.html', 'sameTab'));

        // viewMode toggle
        this.gridViewMode?.addEventListener('click', () => this.feed.setGridViewMode('grid'));
        this.listViewMode?.addEventListener('click', () => this.feed.setGridViewMode('list'));
    }
}