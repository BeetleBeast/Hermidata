import { dbAccess } from "../shared/db/Storage";
import type { Hermidata, Settings } from "../shared/types";
import { getElement } from "../shared/utils/Selection";
import { ErrorMessage } from "../shared/utils/ErrorMessage";
import { openLink } from "../shared/utils/StringOutput";
import { feed } from "./build/feed";
import { filter } from "./build/setFilter";
import { FilterLogic } from "./build/filterLogic";
import { HermidataMerge } from "./build/merge";
import { HermidataBulkOpen } from "./build/bulkOpen";
import type { DualRangeSlider } from "../shared/utils/DualRangeSlider";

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
        this.merger = new HermidataMerge(allHermidata, settings, () => this.reload());
        this.bulkOpen = new HermidataBulkOpen(allHermidata, settings);
    }

    public range: DualRangeSlider | null = null;


    public async init() {
        // build
        await this.feed.restoreViewMode();
        this.feed.build();


        this.filter.build();

        await this.filterLogic.build();
        
        this.merger.build();

        this.bulkOpen.build();


        this.setEventListener();
    }

    private async reload() {
        const allHermidata = await new dbAccess().getAllHermidata();

        for (const builder of [this.feed, this.filter, this.filterLogic, this.merger, this.bulkOpen]) builder.setData(allHermidata);

        this.feed.reload();
        // the options come from the data ( sites, years, ... ): build every section again, then FilterLogic wires them
        this.filter.build();
        this.merger.reload();
        this.bulkOpen.reload();
        await this.filterLogic.reload();
    }

    private setEventListener() {
        this.reloadData!.addEventListener('click', () => void this.reload().catch(error => new ErrorMessage("Could not reload the library.", undefined, {
            consoleLevel: 'error',
            details: [error]
        }).sendMessage()));
        this.openReadingList?.addEventListener('click', () => void openLink('ReadingList.html', 'sameTab'));

        // viewMode toggle
        this.gridViewMode?.addEventListener('click', () => this.feed.setGridViewMode('grid'));
        this.listViewMode?.addEventListener('click', () => this.feed.setGridViewMode('list'));
    }
}