import { CONTENT_RATING_MAP, DEMOGRAPHIC_TAGS } from "../../shared/constants";
import { getAllTags } from "../../shared/db/Storage";
import type { Hermidata, Settings } from "../../shared/types";
import { HermidataModel } from "../../shared/utils/HermidataSelector";
import { makeButtonLike } from "../../shared/utils/Accessibility";
import { getElement } from "../../shared/utils/Selection";
import type { Controller } from "../controller";
import { Sort } from "./filter";
import { DualRangeSlider } from "../../shared/utils/DualRangeSlider";

export class filter extends Sort {

    private readonly starRatingDialog: HTMLElement | null = getElement('#StarRating-dialog');

    private readonly contentRatingDialog: HTMLElement | null = getElement('#ContentRating-dialog');
    
    private readonly novelTypeDialog: HTMLElement | null = getElement('#NovelType-dialog');
    
    private readonly genresDialog: HTMLElement | null = getElement('#Genres-dialog');

    private readonly NovelStatusDialog: HTMLElement | null = getElement('#NovelStatus-dialog');

    private readonly ReadingStatusDialog: HTMLElement | null = getElement('#ReadingStatus-dialog');
    
    private readonly SiteDialog: HTMLElement | null = getElement('#Site-dialog');

    private readonly ReleaseDateDialog: HTMLElement | null = getElement('#ReleaseDate-dialog');

    private readonly SortDialog: HTMLElement | null = getElement('#Sort-dialog');

    /*
    Most checkboxes will be custom made and will be made with simple divs here but with data attributes for state
    most will have a 3 state solution
        state 0: unchecked,
        state 1: checked include,
        state 2: checked exclude
    */

    constructor(AllHermidata: Record<string, Hermidata>, settings: Settings, StarRatingRange: Controller) {
        super(AllHermidata, settings, StarRatingRange);
    }


    public build(): void {
        
        this.setFilterContent();

    }
    /** Never called: the controller's reload re-applies the filters through `FilterLogic.reload()` */
    protected reload(): void {}

    // set filter content
    private setFilterContent() {
        
        // NEW:
        // star rating
        this.setStarRatingFilter();

        // NEW:
        // content rating ( G, PG, R, NR )
        this.setContentRatingFilter();


        // novel type
        this.setFilterNovelTypeFilter();

        // RENAMED: from tags with 4 less options
        // Genres & themes, Demographic with search bar and inclusion mode (all, any)
        this.setGenresThemesFilter();

        // Novel Status
        this.setNovelStatusFilter();

        // Reading Status ( the reader's, per marker )
        this.setReadingStatusFilter();

        // Site
        this.setSiteFilter();

        // Author
        // this.setAuthorFilter();

        // Release Date
        this.setReleaseDateFilter();

        // Chapter completion level
        // this.setChapterCompletionFilter();

        // Sort
        this.setSortFilter();
        
    }


    private setStarRatingFilter(): void {
        const container = this.starRatingDialog;
        if (!container) return;

        container.innerHTML = '';

        const label = document.createElement('h2');
        label.textContent = 'Filter by star rating';

        const hint = document.createElement('p');
        hint.classList.add('hint');
        hint.textContent = 'Drag either handle to set a min and max star rating.';

        const starRating = document.createElement('div');
        starRating.classList.add('rating-filter');
        starRating.id = 'rating-filter';

        container.append(label, hint, starRating);

        this.StarRatingRange.range = new DualRangeSlider(starRating, { min: 0, max: 10 }, (range) => this.setStarRating(range));
    }
    private setStarRating(range: { min: number; max: number }) {
        this.selectedRange = range;

        const sticksContainer = document.querySelector('.drs-ticks');
        if (!sticksContainer) return;

        // find the stick where its content is the same as the range
        const sticks = sticksContainer.querySelectorAll('span');
        for (const stick of sticks) {
            const stickValue = Number(stick.textContent);
            // if (stickValue === range.min || stickValue === range.max) stick.classList.add('active-drs-stick'); // same
            if (stickValue >= range.min && stickValue <= range.max) stick.classList.add('active-drs-stick'); // all in between

            else stick.classList.remove('active-drs-stick');
        }
    }
    private setContentRatingFilter() {
        const container = this.contentRatingDialog;
        if (!container) return;

        container.innerHTML = '';

        const contentRatingCheckbox = this.buildContentRatingCheckbox();

        container.append(contentRatingCheckbox);
    }
    private setFilterNovelTypeFilter() {
        const container = this.novelTypeDialog;
        if (!container) return;

        container.innerHTML = '';

        const novelTypeCheckbox = this.buildNovelTypeCheckbox();

        container.append(novelTypeCheckbox);
    }
    private setGenresThemesFilter() {
        const container = this.genresDialog;
        if (!container) return;

        container.innerHTML = '';

        const searchMode = this.buildSearchMode();

        const searchInput = this.buildSearchInput();

        const demographicLabel = this.buildDemographicLabel();

        const demographicCheckbox = this.buildDemographicCheckbox();
        
        const themesLabel = this.buildThemeLabel();

        const genresThemesCheckbox = this.buildGenresThemesCheckbox();

        container.append(searchMode, searchInput, demographicLabel, demographicCheckbox, themesLabel, genresThemesCheckbox);
    }
    private buildSearchMode(): HTMLDivElement {
        // container for search mode
        const container = document.createElement('div');
        container.classList.add('search-mode-container');

        // label for search mode
        const label = document.createElement('h4');
        label.textContent = 'Inclusion mode';
        label.classList.add('search-mode-label');

        // radio container for search mode
        const radioContainer = document.createElement('div');
        
        radioContainer.id = 'search-mode-checkbox';
        radioContainer.classList.add('search-mode-radio-container');

        // radio button for search mode | all
        const radioAll = document.createElement('div');
        radioAll.id = 'search-mode-radio-all';
        radioAll.classList.add('search-mode-radio-item', 'custom-radio');
        radioAll.dataset.value = 'all';
        radioAll.dataset.state = 'false'; // default state is "all" selected | set as boolean to distinguish from the other state values (0, 1, 2) 
        // radio button for search mode | any
        const radioAny = document.createElement('div');
        radioAny.id = 'search-mode-radio-any';
        radioAny.classList.add('search-mode-radio-item', 'custom-radio');
        radioAny.dataset.value = 'any';
        radioAny.dataset.state = 'true'; // default state is "any" selected
        // label for radio button | all
        const labelAll = document.createElement('div');
        labelAll.id = 'search-mode-label-all';
        labelAll.classList.add('search-mode-radio-label');
        labelAll.textContent = 'All';
        // label for radio button | any
        const labelAny = document.createElement('div');
        labelAny.id = 'search-mode-label-any';
        labelAny.classList.add('search-mode-radio-label');
        labelAny.textContent = 'Any';

        // include / exclude tags logic
        radioContainer.setAttribute('role', 'radiogroup');
        radioContainer.setAttribute('aria-label', 'Inclusion mode');
        makeButtonLike(radioAll, 'All tags must match', 'radio');
        makeButtonLike(radioAny, 'Any tag may match', 'radio');
        const syncRadios = () => {
            radioAll.setAttribute('aria-checked', radioAll.dataset.state ?? 'false');
            radioAny.setAttribute('aria-checked', radioAny.dataset.state ?? 'false');
        };
        for (const decorativeLabel of [labelAll, labelAny]) decorativeLabel.setAttribute('aria-hidden', 'true');

        radioAll?.addEventListener('click', () => {
            radioAll!.dataset.state = 'true';
            radioAny!.dataset.state = 'false';
            syncRadios();
        })
        radioAny?.addEventListener('click', () => {
            radioAll!.dataset.state = 'false';
            radioAny!.dataset.state = 'true';
            syncRadios();
        })
        syncRadios();

        radioContainer.append(radioAll, labelAll, radioAny, labelAny);

        container.append(label, radioContainer);

        return container;
    }
    private buildSearchInput(): HTMLDivElement {
        const searchContainer = document.createElement('div');
        searchContainer.classList.add('genres-themes-search-container');

        const searchInputContainer = document.createElement('div');
        searchInputContainer.classList.add('genres-themes-search-input-container');

        const searchIcon = document.createElement('div');
        searchIcon.classList.add('search-icon');

        const searchInput = document.createElement('input');
        searchInput.type = 'text';
        searchInput.placeholder = 'Search genres & themes...';
        searchInput.id = 'tag-search-input';
        searchInput.setAttribute('aria-label', 'Search genres & themes');
        searchInput.classList.add('genres-themes-search-input');

        searchInputContainer.append(searchIcon, searchInput);

        searchContainer.append(searchInput);

        return searchContainer;
    }
    private buildThemeLabel(): HTMLDivElement {
        const label = document.createElement('h4');
        label.textContent = 'Genres & Themes';
        label.classList.add('genres-themes-container-label');

        return label;
    }
    private buildDemographicLabel(): HTMLDivElement {
        const label = document.createElement('h4');
        label.textContent = 'Demographic';
        label.classList.add('Demographic-container-label');

        return label;
    }
    private buildGenericListItem({id, classes}: { id: string, classes: string[] }): HTMLDivElement {
        const container = document.createElement('div');
        container.id = id;
        container.classList.add(...classes, 'filter-item-list');

        return container;
    }
    private setNovelStatusFilter() {
        const container = this.NovelStatusDialog;
        if (!container) return;

        container.innerHTML = '';

        const novelStatusCheckbox = this.buildNovelStatusCheckbox();

        container.append(novelStatusCheckbox);
    }
    private setReadingStatusFilter() {
        const container = this.ReadingStatusDialog;
        if (!container) return;

        container.innerHTML = '';

        container.append(this.buildReadingStatusCheckbox());
    }
    private setSiteFilter() {
        const container = this.SiteDialog;
        if (!container) return;

        container.innerHTML = '';

        const siteCheckbox = this.buildSiteCheckbox();

        container.append(siteCheckbox);
    }
    private setReleaseDateFilter() {
        const container = this.ReleaseDateDialog;
        if (!container) return;

        container.innerHTML = '';

        const releaseDateCheckbox = this.buildReleaseDateCheckbox();

        container.append(releaseDateCheckbox);
    }
    private setSortFilter() {
        const container = this.SortDialog;
        if (!container) return;

        container.innerHTML = '';

        const sortCheckbox = this.buildSortCheckbox();

        container.append(sortCheckbox);
    }

    private buildContentRatingCheckbox(): HTMLDivElement {
        const container = document.createElement('div');
        container.classList.add('content-rating-checkbox', 'filter-checkbox-container');

        for (const [subName, name, defaultCheckConfig] of CONTENT_RATING_MAP) {
            // create a generic list item for each dataset entry
            const listItem = this.buildGenericListItem({id: `generic-list-checkbox-${subName}`, classes: ['content-rating-item-list']});

            // build checkbox
            const checkbox = document.createElement('div');
            checkbox.id = `content-rating-checkbox-${subName}`;
            checkbox.classList.add('content-rating-checkbox-item', 'filter-item-checkbox', 'custom-checkbox');
            checkbox.dataset.value = `${name}`;
            checkbox.dataset.state = String(defaultCheckConfig);
            checkbox.dataset.filterType = 'Content Rating';

            // build label
            const label = document.createElement('div');
            label.id = `content-rating-label-${subName}`;
            label.classList.add('content-rating-label-item', 'filter-item-label', 'custom-checkbox');
            label.textContent = String(name);

            
            listItem.append(checkbox, label);
            container.append(listItem);
        }

        return container;
    }

    private buildNovelTypeCheckbox(): HTMLDivElement {
        const container = document.createElement('div');
        container.classList.add('novel-type-checkbox', 'filter-checkbox-container');

        const novelTypes = this.settings.ContentTypesAndStatuses.TYPE_OPTIONS;

        for (const name of novelTypes) {
            // create a generic list item for each dataset entry
            const listItem = this.buildGenericListItem({id: `generic-list-checkbox-${name}`, classes: ['novel-type-item-list']});

            // build checkbox
            const checkbox = document.createElement('div');
            checkbox.id = `novel-type-checkbox-${name}`;
            checkbox.classList.add('novel-type-checkbox-item', 'filter-item-checkbox', 'custom-checkbox');
            checkbox.dataset.value = `${name}`;
            checkbox.dataset.state = '0';
            checkbox.dataset.filterType = 'Novel Type';

            // build label
            const label = document.createElement('div');
            label.id = `novel-type-label-${name}`;
            label.classList.add('novel-type-label-item', 'filter-item-label', 'custom-checkbox');
            label.textContent = `${name}`;

            listItem.append(checkbox, label);
            container.appendChild(listItem);
        }
        return container;
    }
    protected onMarkerClick(marker: HTMLElement): void {
        const hermidataId = marker.dataset.hermidata;
        const url = marker.dataset.url;
        if (!hermidataId) return;

        const hermidata = new HermidataModel(this.AllHermidata[hermidataId]);

        if (!hermidata) return;

        hermidata.jumpToUrl(url);
    }
    private buildGenresThemesCheckbox(): HTMLDivElement {
        const container = document.createElement('div');
        container.classList.add('genres-themes-checkbox', 'filter-checkbox-container');
        
        const allTagsValues = Array.from(getAllTags(this.AllHermidata).keys());

        

        const genresThemes = allTagsValues.filter(tag => !DEMOGRAPHIC_TAGS.includes(tag)).sort((a, b) => a.localeCompare(b));

        for (const name of genresThemes) {
            // create a generic list item for each dataset entry
            const listItem = this.buildGenericListItem({id: `generic-list-checkbox-${name}`, classes: ['genres-themes-item-list', 'genres-themes-demographic-item-list']});

            // build checkbox
            const checkbox = document.createElement('div');
            checkbox.id = `genres-themes-checkbox-${name}`;
            checkbox.classList.add('genres-themes-checkbox-item', 'filter-item-checkbox', 'custom-checkbox');
            checkbox.dataset.value = `${name}`;
            checkbox.dataset.state = '0';
            checkbox.dataset.filterType = 'genres-themes';

            // build label
            const label = document.createElement('div');
            label.id = `genres-themes-label-${name}`;
            label.classList.add('genres-themes-label-item', 'filter-item-label', 'custom-checkbox');
            label.textContent = `${name}`;

            listItem.append(checkbox, label);
            container.appendChild(listItem);
        }
        return container;
    }
    private buildDemographicCheckbox(): HTMLDivElement {
        const container = document.createElement('div');
        container.classList.add('demographic-checkbox', 'filter-checkbox-container');

        for (const name of DEMOGRAPHIC_TAGS) {
            // create a generic list item for each dataset entry
            const listItem = this.buildGenericListItem({id: `generic-list-checkbox-${name}`, classes: ['demographic-item-list', 'genres-themes-demographic-item-list']});

            // build checkbox
            const checkbox = document.createElement('div');
            checkbox.id = `demographic-checkbox-${name}`;
            checkbox.classList.add('demographic-checkbox-item', 'filter-item-checkbox', 'custom-checkbox');
            checkbox.dataset.value = `${name}`;
            checkbox.dataset.state = '0';
            checkbox.dataset.filterType = 'Demographic';

            // build label
            const label = document.createElement('div');
            label.id = `demographic-label-${name}`;
            label.classList.add('demographic-label-item', 'filter-item-label', 'custom-checkbox');
            label.textContent = `${name}`;

            listItem.append(checkbox, label);
            container.appendChild(listItem);
        }
        return container;
    }
    /** The novel's own status ( Ongoing, Completed ... ), not the reader's */
    private buildNovelStatusCheckbox(): HTMLDivElement {
        return this.buildStatusCheckbox(this.settings.ContentTypesAndStatuses.NOVEL_STATUS_OPTIONS, 'Novel Status', 'novel-status');
    }
    /** The reader's status of the marker in use ( Viewing, Finished ... ) */
    private buildReadingStatusCheckbox(): HTMLDivElement {
        return this.buildStatusCheckbox(this.settings.ContentTypesAndStatuses.STATUS_OPTIONS, 'Reading Status', 'reading-status');
    }
    /** @param filterType the section FilterLogic matches on ( its SECTION_FIELDS key ) */
    private buildStatusCheckbox(statuses: readonly string[], filterType: 'Novel Status' | 'Reading Status', prefix: string): HTMLDivElement {
        const container = document.createElement('div');
        container.classList.add(`${prefix}-checkbox`, 'filter-checkbox-container');

        for (const name of statuses) {
            // create a generic list item for each dataset entry
            const listItem = this.buildGenericListItem({id: `generic-list-checkbox-${prefix}-${name}`, classes: [`${prefix}-item-list`]});

            // build checkbox
            const checkbox = document.createElement('div');
            checkbox.id = `${prefix}-checkbox-${name}`;
            checkbox.classList.add(`${prefix}-checkbox-item`, 'filter-item-checkbox', 'custom-checkbox');
            checkbox.dataset.value = `${name}`;
            checkbox.dataset.state = '0';
            checkbox.dataset.filterType = filterType;

            // build label
            const label = document.createElement('div');
            label.id = `${prefix}-label-${name}`;
            label.classList.add(`${prefix}-label-item`, 'filter-item-label', 'custom-checkbox');
            label.textContent = `${name}`;

            listItem.append(checkbox, label);
            container.appendChild(listItem);
        }
        return container;
    }
    private buildSiteCheckbox(): HTMLDivElement {
        const container = document.createElement('div');
        container.classList.add('site-checkbox', 'filter-checkbox-container');

        const siteNames = Array.from(new Set(Object.values(this.AllHermidata).flatMap(novel => this.getSiteNames(novel))));
        
        for (const name of siteNames) {
            // create a generic list item for each dataset entry
            const listItem = this.buildGenericListItem({id: `generic-list-checkbox-${name}`, classes: ['site-item-list']});

            // build checkbox
            const checkbox = document.createElement('div');
            checkbox.id = `site-checkbox-${name}`;
            checkbox.classList.add('site-checkbox-item', 'filter-item-checkbox', 'custom-checkbox');
            checkbox.dataset.value = `${name}`;
            checkbox.dataset.state = '0';
            checkbox.dataset.filterType = 'Site';

            // build label
            const label = document.createElement('div');
            label.id = `site-label-${name}`;
            label.classList.add('site-label-item', 'filter-item-label', 'custom-checkbox');
            label.textContent = `${name}`;

            listItem.append(checkbox, label);
            container.appendChild(listItem);
        }
        return container;
    }
    private buildReleaseDateCheckbox(): HTMLDivElement {
        const container = document.createElement('div');
        container.classList.add('release-date-checkbox', 'filter-checkbox-container');

        const RELEASE_DATE_TAGS = this.generateDateFilterSection();

        for (const name of RELEASE_DATE_TAGS) {
            // create a generic list item for each dataset entry
            const listItem = this.buildGenericListItem({id: `generic-list-checkbox-${name}`, classes: ['release-date-item-list']});

            // build checkbox
            const checkbox = document.createElement('div');
            checkbox.id = `release-date-checkbox-${name}`;
            checkbox.classList.add('release-date-checkbox-item', 'filter-item-checkbox', 'custom-checkbox');
            checkbox.dataset.value = `${name}`;
            checkbox.dataset.state = '0';
            checkbox.dataset.filterType = 'Release Date';

            // build label
            const label = document.createElement('div');
            label.id = `release-date-label-${name}`;
            label.classList.add('release-date-label-item', 'filter-item-label', 'custom-checkbox');
            label.textContent = `${name}`;

            listItem.append(checkbox, label);
            container.appendChild(listItem);
        }
        return container;
    }
    private generateDateFilterSection() {
        const allEntries = Object.values(this.AllHermidata || {});
        const yearBuckets = allEntries.map(entry => this.getReleaseBucket(entry));

        // newest first, years ( "2015" ) and decades ( "1990s" ) alike, "Unknown" last. A fixed list of known
        // buckets put every year before 2021 and every decade before the 1980s first, in no order
        const start = (bucket: string) => Number.parseInt(bucket, 10);
        return Array.from(new Set(yearBuckets))
            .filter(Boolean)
            .sort((a, b) => (Number.isNaN(start(a)) ? 1 : 0) - (Number.isNaN(start(b)) ? 1 : 0) || start(b) - start(a));
    }
    private buildSortCheckbox(): HTMLDivElement {
        const container = document.createElement('div');
        container.classList.add('sort-checkbox', 'filter-checkbox-container');

        const SORT_TAGS = this.generateSortFilterSection();

        for (const name of SORT_TAGS) {
            // create a generic list item for each dataset entry
            const listItem = this.buildGenericListItem({id: `generic-list-checkbox-${name}`, classes: ['sort-item-list']});

            // build checkbox
            const checkbox = document.createElement('div');
            checkbox.id = `sort-checkbox-${name}`;
            checkbox.classList.add('sort-checkbox-item', 'filter-item-checkbox', 'custom-checkbox');
            checkbox.dataset.value = `${name}`;
            checkbox.dataset.state = '0';
            checkbox.dataset.filterType = 'Sort';
            // comment out this line to disable all sort options
            // that needs custom attributes added to work
            //if (name === "Rating" || name === "Author" || name === "Release Date") checkbox.dataset.disabled = 'true'; // TEMP: disable sort options until implemented

            // build label
            const label = document.createElement('div');
            label.id = `sort-label-${name}`;
            label.classList.add('sort-label-item', 'filter-item-label', 'custom-checkbox');
            label.textContent = `${name}`;

            listItem.append(checkbox, label);
            container.appendChild(listItem);
        }
        return container;
    }
}