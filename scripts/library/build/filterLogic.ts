import { getLastLibraryFilters, setLastLibraryFilters, setLastLibrarySortOption } from "../../shared/db/Storage";
import type { Hermidata, Settings } from "../../shared/types";
import { HermidataModel } from "../../shared/utils/HermidataSelector";
import { makeTriStateOption, markAsCombobox, markAsOption, setActiveOption } from "../../shared/utils/Accessibility";
import { getElement, setElement } from "../../shared/utils/Selection";
import type { Controller } from "../controller";
import { Sort, type AllSortsType, type BasicSortsType } from "./filter";



export type Filters = {
    include: Record<string, string[]>; // { type: ['Manga'], status: ['Ongoing'] }
    exclude: Record<string, string[]>;
    sort: AllSortsType;
}
export type Query = {
    title: string;
    author: string;
    tags: string;
    chapter: string;
}
export type FilterName = {
    novelType: string;
    /** the main source and every alt source */
    sources: string[];
    novelStatus: string;
    /** the reading status of the marker in use */
    readStatus: string;
    tags: string[];
    dateFilter: string;
    starRating: number;
    contentRating: string;
}
/** The item field each filter section ( a checkbox's data-filter-type ) matches against */
const SECTION_FIELDS: Record<string, keyof FilterName> = {
    'Novel Type': 'novelType',
    'Novel Status': 'novelStatus',
    'Reading Status': 'readStatus',
    'Site': 'sources',
    'Release Date': 'dateFilter',
    'Content Rating': 'contentRating',
    'genres-themes': 'tags',
    'Demographic': 'tags',
    'starRating': 'starRating',
};

export class FilterLogic extends Sort {


    private readonly libraryEntriesContainer = document.querySelector<HTMLDivElement>('#filter-container');
    private readonly filterToggle = document.querySelector<HTMLButtonElement>('#toggle-filters');

    private readonly searchInput = document.querySelector<HTMLInputElement>('#search'); // Hermidata search bar
    private readonly autocompleteContainer = document.querySelector<HTMLDivElement>('#search-suggestions'); // Hermidata search-suggestions

    private get tagsSearchInput(): HTMLInputElement | null { return document.querySelector<HTMLInputElement>('#tag-search-input'); }

    private get AuthorSearchInput(): HTMLInputElement | null { return document.querySelector<HTMLInputElement>('#Author-filter-input'); }

    /** Returns true if tags search mode is set to "all" */
    private get tagsSearchModeIsSetToAll(): boolean { return this.tagSearchMode[1]?.dataset.state === 'true'; }

    private get tagSearchMode(): (HTMLDivElement | null)[] {
        return [document.querySelector<HTMLDivElement>('#search-mode-radio-any'), document.querySelector<HTMLDivElement>('#search-mode-radio-all') ]
    }

    private get minEl(): HTMLInputElement | null { return document.querySelector<HTMLInputElement>('.drs-thumb-min'); }
    private get maxEl(): HTMLInputElement | null { return document.querySelector<HTMLInputElement>('.drs-thumb-max'); }


    private readonly filterReset = document.querySelector<HTMLButtonElement>('#resetFilters');

    private readonly ChapterCompletionFilter = document.querySelector<HTMLInputElement>('#ChapterCompletion-filter');


    private readonly allSearchableItems = new Set<HTMLDivElement>();

    private selectedIndex: number = -1;

    /** Single source of truth for the active filters, shared by the checkbox, sort and star rating handlers */
    private filters: Filters = { include: {}, exclude: {}, sort: 'Alphabetical' };

    constructor(AllHermidata: Record<string, Hermidata>, settings: Settings, StarRatingRange: Controller) {
        super(AllHermidata, settings, StarRatingRange);
    }

    public async build(): Promise<void> {
        if (!this.libraryEntriesContainer || !this.searchInput || !this.autocompleteContainer) {
            throw new Error('One or more required elements not found');
        }

        this.filters = await getLastLibraryFilters() ?? this.filters;

        await this.wireFilterOptions(this.libraryEntriesContainer);

        // text query inputs
        this.addTextQueryInputs(this.searchInput, this.autocompleteContainer);

        this.filterToggle?.addEventListener('click', () => this.toggleFilters());

        // update highlighted suggestion on hover
        this.updateSuggestions();

        // reset filters
        this.filterReset?.addEventListener('click', async () => await this.resetFilters());

        this.countVisibleEntries();
    }
    /** Wires the options setFilter built ( checkboxes, tag search, star rating ); again each time they are rebuilt */
    private async wireFilterOptions(filterContainer: HTMLDivElement): Promise<void> {
        await this.generalFilterOptionLogic(filterContainer);

        // on tag search inclusion mode change, update filters
        this.tagSearchToggle();
        this.tagsSearchInput?.addEventListener('input', (e) => this.handleTagsSearchInput(e));

        // star rating filter
        await this.setStarRatingFilter();
    }
    private toggleFilters() {
        if (!this.filterToggle || !this.libraryEntriesContainer) return;

        const showFilters = this.filterToggle.getAttribute('aria-expanded') !== 'true';
        this.filterToggle.setAttribute('aria-expanded', String(showFilters));
        this.filterToggle.textContent = showFilters ? 'Hide filters' : 'Show filters';
        this.libraryEntriesContainer.hidden = !showFilters;
    }
    private tagSearchToggle() {
        this.tagSearchMode.forEach(mode => mode?.addEventListener('click', () => {
            this.applyFiltersSortAndSearchToEntries(this.filters);
        }));
    }
    private addTextQueryInputs(searchInput: HTMLInputElement, autocompleteContainer: HTMLDivElement) {
        // Hermidata  bar
        searchInput?.addEventListener('input', (e) => this.handleSearchInput(e, autocompleteContainer));
        searchInput?.addEventListener('keydown', (e) => this.setupSearchBar(e, autocompleteContainer, '.autocomplete-item'));
        markAsCombobox(searchInput, autocompleteContainer);
        // Author search bar
        this.AuthorSearchInput?.addEventListener('input', (e) => this.handleAuthorSearchInput(e));
        this.AuthorSearchInput?.addEventListener('keydown', (e) => this.setupSearchBar(e, autocompleteContainer, '#Author-filter-suggestions'));
        markAsCombobox(this.AuthorSearchInput, document.querySelector<HTMLElement>('#Author-filter-suggestions'));
        // ChapterCompletionFilter
        this.ChapterCompletionFilter?.addEventListener('beforeinput', (e) => this.allowOnlyDigits(e));
        this.ChapterCompletionFilter?.addEventListener('input', () => this.applyChapterCompletionFilter());
        // Hide autocomplete when clicking elsewhere ( once: adding it from the keydown handler stacked one per key press )
        document.addEventListener('click', (e) => {
            const target = e.target as Node;
            if (target !== searchInput && !autocompleteContainer.contains(target)) autocompleteContainer.innerHTML = '';
        });
    }
    private updateSuggestions() {
        this.autocompleteContainer?.addEventListener('mouseover', (e) => {
            this.selectedIndex = Array.from(this.autocompleteContainer!.children).indexOf(e.target as HTMLDivElement);
            const array = this.autocompleteContainer!.querySelectorAll('div') as NodeListOf<HTMLDivElement>;
            this.updateHighlightedSuggestion(array, this.selectedIndex);
        });
    }
    private filterInputValues() {
        if (!this.searchInput || !this.tagsSearchInput || !this.AuthorSearchInput || !this.ChapterCompletionFilter) return;

        // Apply every active query in a single pass. Calling filterEntries once per input made an
        // empty input restore the items a previous query had just hidden (search lost after a filter change).
        const queries: { value: string; type: 'title' | 'chapter' | 'author' }[] = [
            { value: this.searchInput.value.trim().toLowerCase(), type: 'title' },
            { value: this.AuthorSearchInput.value.trim().toLowerCase(), type: 'author' },
            { value: this.ChapterCompletionFilter.value.trim(), type: 'chapter' },
        ];
        const activeQueries = queries.filter(q => q.value);

        for (const item of document.querySelectorAll<HTMLDivElement>('.hermidata-item')) {
            const passesFilters = item.dataset.searchable === 'true';
            let visible = passesFilters;

            if (visible && activeQueries.length > 0) {
                const data = this.AllHermidata[this.GetHashItem(item)];
                visible = !!data && activeQueries.every(q => this.getQueryItem(new HermidataModel(data), q.value, q.type));
            }
            item.style.display = visible ? '' : 'none';
        }
        this.countVisibleEntries(true);

        this.filterTags(this.tagsSearchInput.value); // tags
    }

    private hasAnyQueryParams(): boolean {
        const query: Partial<Query> = {
            title: this.searchInput?.value,
            author: this.AuthorSearchInput?.value,
            tags: this.tagsSearchInput?.value,
            chapter: this.ChapterCompletionFilter?.value,
        }
        return Object.values(query).some(val => val);
    }
    /** Entries and filter options were rebuilt: wire the new options, then apply the saved filters, sort and search again */
    public async reload(): Promise<void> {
        this.allSearchableItems.clear(); // they hold the replaced entries
        if (this.libraryEntriesContainer) await this.wireFilterOptions(this.libraryEntriesContainer);
        // entries are rebuilt visible, so the searchable flag has to be recomputed from the filters
        this.applyFiltersSortAndSearchToEntries(this.filters);
    }
    /** Count the amount of Elements are visible in the DOM, then write inside the counter and return it */
    private countVisibleEntries(hidden: boolean = false): number {
        // get visible elements
        const visibleElements = hidden ? 
            Array.from(document?.querySelectorAll<HTMLDivElement>('.hermidata-item')).filter(el => el.style.display !== 'none')
            : document?.querySelectorAll('.hermidata-item[data-searchable="true"]');

        // count elements
        const count = visibleElements?.length || 0;

        // write to counter
        setElement<HTMLSpanElement>('#library-entries-info-amount', el => el.textContent = count.toString());
        setElement<HTMLParagraphElement>('#library-empty-message', el => el.hidden = count > 0);

        // return
        return count;
    }
    private async setStarRatingFilter() {

        const filters = this.filters;
        // a new slider starts on the full range: put the saved one back first, or it would be replaced
        const saved = filters.include["starRating"];
        if (saved?.length) this.StarRatingRange.range?.setValue(Number(saved[0]), Number(saved.at(-1)));
        const stars = this.StarRatingRange.range?.getValue() ?? this.selectedRange;
        filters.include["starRating"] = this.addSubRange(stars.min, stars.max);

        const updateFilters = () => {
            filters.include["starRating"] = this.addSubRange(this.minEl?.valueAsNumber, this.maxEl?.valueAsNumber);

            this.applyFiltersSortAndSearchToEntries(filters);
            setLastLibraryFilters(filters);
        };
        // add event listeners
        this.minEl?.addEventListener('input', updateFilters);
        this.maxEl?.addEventListener('input', updateFilters);

        this.applyFiltersSortAndSearchToEntries(filters);
    }
    private addSubRange(start: number | undefined, end: number | undefined): string[] {
        if (start === undefined || end === undefined) return [];

        const list: string[] = []

        for (let i = start; i <= end; i++) list.push(String(i))

        return list
    }

    private async resetFilters() {
        // Reset all checkboxes
        const checkboxes = document.querySelectorAll<HTMLDivElement>(".custom-checkbox");
        for (const cb of checkboxes) {
            cb.dataset.state = "0";
        }
        // mutate the shared object so every handler sees the reset
        const filters = this.filters;
        filters.include = {};
        filters.exclude = {};
        filters.sort = 'Alphabetical';
        // reset the slider first so the filter labels below read the reset range
        this.StarRatingRange.range?.setValue(0, 10);

        // reset search input
        this.searchInput!.value = '';
        this.autocompleteContainer!.innerHTML = '';

        // reset tags search input
        this.tagsSearchInput!.value = '';

        // reset chapter completion filter
        this.ChapterCompletionFilter!.value = '';

        // reset author search input
        this.AuthorSearchInput!.value = '';

        this.applyFiltersSortAndSearchToEntries(filters);

        // set sort to default
        const sortCheckboxAlphabetical = getElement<HTMLDivElement>('#sort-checkbox-Alphabetical');
        if (!sortCheckboxAlphabetical) return
        sortCheckboxAlphabetical.dataset.state = '1';

        // persist the reset state to local storage
        await setLastLibraryFilters(filters);
    }




    public async generalFilterOptionLogic(parent_section: HTMLElement): Promise<void> {
        const filters = this.filters;

        // find all custom checkboxes
        const checkboxes = parent_section.querySelectorAll<HTMLDivElement>(".custom-checkbox");

        const checkboxesWithLabels = parent_section.querySelectorAll<HTMLDivElement>(".filter-item-list");
    
        for (const cbWithLabel of checkboxesWithLabels) {
            cbWithLabel.addEventListener("click", () => this.eventOnClick(cbWithLabel, filters));
            const checkbox = cbWithLabel.querySelector<HTMLDivElement>('.custom-checkbox');
            if (checkbox) makeTriStateOption(cbWithLabel, checkbox, checkbox.dataset.value ?? cbWithLabel.textContent?.trim() ?? '');
        };
        const makeActiveState = (cb: HTMLDivElement) => {
            const label = cb.nextElementSibling?.textContent?.trim();
            const section = cb.dataset.filterType?.trim();
            let state = 0;
    
            if (!label || !section) return state;
    
            const includeSelection = filters?.include?.[section] || [];
            const excludeSelection = filters?.exclude?.[section] || [];
            if ( includeSelection.length === 0 && excludeSelection.length === 0 && filters?.sort === undefined) return state;
            
            if ( includeSelection.includes(label) ) state = 1;
            else if ( excludeSelection.includes(label) ) state = 2;
            else if ( filters?.sort === label ) state = 1;
            else if ( filters?.sort === `Reverse-${label}` ) state = 2;
            return state;
        }
        // apply filters from local storage Visually
        for (const cb of checkboxes) {
            cb.dataset.state = String(makeActiveState(cb));
        };
        const hasAnyFilters = (filters: Filters) => {
            return (
                Object.values(filters.include || {}).some(v => v.length > 0) ||
                Object.values(filters.exclude || {}).some(v => v.length > 0) ||
                !!filters.sort ||
                this.hasAnyQueryParams()
            );
        }
    
        // apply filters from local storage Logically
        setTimeout(() => {
            if (hasAnyFilters(filters)) this.applyFiltersSortAndSearchToEntries(filters);
        }, 300);
    
    }
    private applyFiltersSortAndSearchToEntries(filters: Filters) {
        // apply filters
        this.applyFilterToEntries(filters);

        // apply search
        if (this.hasAnyQueryParams()) this.filterInputValues();

        // apply sort
        if (filters.sort) this.applySortToEntries(filters.sort);
    }

    private eventOnClick(cbWithLabel: HTMLDivElement, filters: Filters) {
        const cb = cbWithLabel.querySelector<HTMLDivElement>(".custom-checkbox");
        if (!cb) return;
        let state = Number.parseInt(cb.dataset.state || "0");

        // If the checkbox is disabled, do nothing
        if( cb.dataset.disabled === 'true') return;

        // cycle 0→1→2→0
        state = (state + 1 ) % 3;
        cb.dataset.state = state.toString();

        // get contents of the checkbox
        const contentValue = cb.dataset.value?.trim();
        // find which section it belongs to (Type, Status, etc.)
        const section = cb.dataset.filterType?.trim();
        if (!section || !contentValue) return;

        if (section === "Sort") {
            // Reset all sort checkboxes first
            filters.sort = 'Alphabetical';
            const sortCheckboxes = document.querySelectorAll<HTMLDivElement>(".sort-checkbox-item");
            if (!sortCheckboxes) return
            for (const otherCb of sortCheckboxes) otherCb.dataset.state = "0";

            // Enable current one
            if (state === 1) {
                cb.dataset.state = "1" 
                filters.sort = contentValue as BasicSortsType;
            } else if (state === 2) {
                cb.dataset.state = "2";
                filters.sort = `Reverse-${contentValue as BasicSortsType}`
            } else if (state === 0) {
                // If the user force the state back to 1, as with sort checkboxes, we will reset the sort to default
                cb.dataset.state = "1";
                state = 1;
                filters.sort = contentValue as BasicSortsType;

            }

            // apply and persist
            if (filters.sort) {
                setLastLibrarySortOption(filters.sort);
                this.applySortToEntries(filters.sort);
            }
            return;
        }

        // init arrays if not exist
        if (!filters.include[section]) filters.include[section] = [];
        if (!filters.exclude[section]) filters.exclude[section] = [];

        // reset previous state
        filters.include[section] = filters.include[section].filter(v => v !== contentValue);
        filters.exclude[section] = filters.exclude[section].filter(v => v !== contentValue);

        // apply new state
        if (state === 1) filters.include[section].push(contentValue);
        else if (state === 2) filters.exclude[section].push(contentValue);
        // trigger filtering logic here
        this.applyFiltersSortAndSearchToEntries(filters);
        setLastLibraryFilters(filters);
    };

    private applyFilterToEntries(filters: Filters) {
        const entries = document.querySelectorAll<HTMLDivElement>(`.hermidata-item`);

        for (const entry of entries) {
            this.applyIndividualFilterToEntries(entry, filters);
        }

        this.setAllFilterLabels(filters);

        this.countVisibleEntries();
    }
    private setAllFilterLabels(filters: Filters) {
        const filterButtons = document.querySelectorAll<HTMLDivElement>(".filter-button:not(#resetFilters, #Sort-filter)");

        for (const filterButton of filterButtons) {
            const filterType = filterButton.dataset.filterType;
            let titleList: string[] = []
            if (filterType === "Genres & Themes") {
                const Demographic = this.firstNonEmpty(filters.include["Demographic"], filters.exclude["Demographic"]);
                const genresThemes = this.firstNonEmpty(filters.include["genres-themes"], filters.exclude["genres-themes"]);
                const result = this.firstNonEmpty(Demographic, genresThemes);
                if (result) titleList.push(...result);
            }
            const possibleTitles = this.firstNonEmpty(filters.include[filterType || ""], filters.exclude[filterButton.dataset.filterType || ""]);
            if (possibleTitles) titleList.push(...(possibleTitles));

            const title = (titleList.length >= 2)  ? `${titleList[0]} +[${titleList.length-1}]` : titleList[0] || "Any";
            filterButton.textContent = title;

            // because Star rating is a dualRange input the label is set differently
            if (filterType === "star-rating") {
                const values = this.StarRatingRange.range?.getValue();
                if (!values) return;

                let content: string;
                if (values.min === values.max) content = `${values.min}`;
                else if (values.min === 0 && values.max === 10) content = "Any";
                else content = `${values.min} <——> ${values.max}`;
                filterButton.textContent = content;
            }


            // check if the title comes from exclude filters
            if (filterType === "Genres & Themes" && filters.exclude["genres-themes"]?.find(v => v === titleList[0])) filterButton.dataset.labelExclude = "true";
            else if (filterType && filters.exclude[filterType]?.find(v => v === titleList[0])) filterButton.dataset.labelExclude = "true";
            else filterButton.dataset.labelExclude = "false";
        }
    }
    private firstNonEmpty<T>(...arrays: (T[] | undefined)[]): T[] | undefined {
        return arrays.find(arr => arr && arr.length > 0);
    }

    private applyIndividualFilterToEntries(entry: HTMLDivElement, filters: Filters): void {
        const hashItem = this.GetHashItem(entry);
        const entryData = this.AllHermidata[hashItem];
        if (!entryData) return; // its data is gone ( e.g. merged away ): the next rebuild drops the entry

        const inputs: FilterName = {
            novelType: entryData.novelType,
            sources: this.getSiteNames(entryData),
            novelStatus: entryData.meta?.novelStatus,
            readStatus: new HermidataModel(entryData).GetReadStatus(),
            tags: entryData.meta.tags || [],
            dateFilter: this.getReleaseBucket(entryData),
            starRating: entryData.meta.starRating || 5,
            contentRating: entryData.meta.contentRating
        }

        let visible = true;

        // Check all include filters — must match at least one in each group
        visible = this.matchingFilter(filters, inputs, 'include');

        // Check exclude filters — hide if matches any
        if (visible) {
            visible = this.matchingFilter(filters, inputs, 'exclude');
        }

        entry.style.display = visible ? "" : "none";
        entry.dataset.searchable = visible ? 'true' : 'false';
    };

    private matchingFilter(filters: Filters, inputs: FilterName, filterType: 'include' | 'exclude'): boolean {
        const isInclude = filterType === 'include';
        const sections = isInclude ? filters.include : filters.exclude;

        // include: every section must match; exclude: no section may match. A section nothing maps to filters nothing
        return Object.entries(sections).every(([section, values]) => {
            const field = SECTION_FIELDS[section];
            if (values.length === 0 || !field) return true;
            return this.sectionMatches(field, values, inputs) === isInclude;
        });
    }
    /** A filter value only counts against its own section's field: a tag named like a site is not that site */
    private sectionMatches(field: keyof FilterName, values: string[], inputs: FilterName): boolean {
        const value = inputs[field];
        if (typeof value === 'number') return values.some(v => Number(v) === value);
        if (!Array.isArray(value)) return values.includes(value);
        if (field === 'tags' && this.tagsSearchModeIsSetToAll) return values.every(v => value.includes(v));
        return values.some(v => value.includes(v));
    }

    private handleSearchInput(e: KeyboardEvent | Event, suggestionBox: HTMLDivElement) {
        const target = e.target as HTMLInputElement;
        const query = target.value.trim().toLowerCase();
        suggestionBox.innerHTML = '';

        if (!query || query == '') {
            this.filterEntries('');
            return;
        }

        const visibleItems = document.querySelectorAll<HTMLDivElement>(`.hermidata-item[data-searchable="true"]`);
        for (const item of visibleItems) this.allSearchableItems.add(item);
        const visibleHashes = Array.from(visibleItems).map(item => this.GetHashItem(item));
    
        const filtered = Object.entries(this.AllHermidata).filter(([hash, item]) => {
            // Only include if item is currently visible
            if (!visibleHashes.includes(hash)) return false;
            
            return [item.title, ...(item.meta?.altTitles || [])].some(t => t.toLowerCase().includes(query));
        }).map(([, item]) => item);


        this.filterEntries(query, 'title');

        // Autocomplete suggestions
        const suggestions = [...new Set(filtered.flatMap(f => f.meta.altTitles))].slice(0, 7);

        // Build suggestion elements
        for (const alTitle of suggestions) {
            const div = document.createElement('div');
            div.className = 'autocomplete-item';
            markAsOption(div, suggestionBox);
            div.textContent = alTitle;
            div.addEventListener('click', () => {
                const target = e.target as HTMLInputElement;
            this.applySearchSelection(target, suggestionBox, alTitle);
            });
            suggestionBox.appendChild(div);
        }
    }
    private filterEntries(query: string, queryType: 'title' | 'chapter' | 'author' = 'title'): Hermidata[] {
        const allItems = document.querySelectorAll<HTMLDivElement>(`.hermidata-item`);

        // If no query, restore all items to their filter-determined state
        if (!query) {
            allItems.forEach(item => {
                // Restore visibility based on what filters decided
                const isFilteredIn = item.dataset.searchable === 'true';
                item.style.display = isFilteredIn ? '' : 'none';
                item.dataset.searchable = String(isFilteredIn);
            });
            this.countVisibleEntries(true);
            return Object.values(this.AllHermidata);
        }

        // With a query: check both filter state AND search match
        for (const item of allItems) {        
            // First check: Is this item allowed by current filters?
            const isFilteredIn = item.dataset.searchable === 'true';
            if (!isFilteredIn) {
                // Filters say NO - keep it hidden, don't even check search
                item.style.display = 'none';
                continue;
            }

            // Second check: Item passed filters, now check if it matches search

            const data = this.AllHermidata[this.GetHashItem(item)];
            const matchFilter = !!data && this.getQueryItem(new HermidataModel(data), query.toLowerCase(), queryType);

            // Show only if it passes BOTH filters AND search
            item.style.display = matchFilter ? '' : 'none';
        };

        this.countVisibleEntries(true);

        const visibleItems = [...allItems].filter(item => item.style.display !== 'none').map(item => {
            const hashItem = this.GetHashItem(item);
            const hermidata = this.AllHermidata[hashItem];
            return hermidata;
        }).filter(Boolean);

        return visibleItems;
    }
    /** - get all items that match the query */
    private getQueryItem(item: HermidataModel, query: string, queryType: 'title' | 'chapter' | 'author' = 'title'): boolean {
        if (queryType === 'title') return [item.title, ...(item.meta?.altTitles || [])].some(t => t.toLowerCase().includes(query));
        if (queryType === 'chapter') return this.getCompletionPercent(item) >= Number(query);
        if (queryType === 'author') {
            const author = item.meta.author;
            if (!author) return false;
            const inclusion = author?.toLowerCase().includes(query);
            return inclusion ?? false;
            }
        return false
        
    }
    /** Chapters read out of the newest known chapter ( the feed's or the stored latest ), 0-100 */
    private getCompletionPercent(item: HermidataModel): number {
        const read = item.GetChapter();
        const latest = Math.max(item.GetLatestRssFeed()?.latestItem?.chapter ?? 0, item.chapter.latest ?? 0, read);
        return latest > 0 ? read / latest * 100 : 0;
    }
    private applySearchSelection(input: HTMLInputElement, suggestionBox: HTMLDivElement, value: string) {
        input.value = value;
        this.filterEntries(value);
        suggestionBox.innerHTML = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        suggestionBox.innerHTML = '';
        input.focus();
    }

    private setupSearchBar(e_: KeyboardEvent, suggestionBox: HTMLDivElement, suggestionsClassName: string) {
        const searchInput = getElement<HTMLInputElement>('#search');

        if (!searchInput) throw new Error('Element not found');

        // const items = suggestionBox.querySelectorAll<HTMLDivElement>(`.hermidata-item[data-searchable="true"]`);
        const items = suggestionBox.querySelectorAll<HTMLDivElement>(`${suggestionsClassName}`);
        if (!items.length) {
            suggestionBox.innerHTML = '';
            return;
        }

        if (e_.key === 'ArrowDown') {
            e_.preventDefault();
            this.selectedIndex = (this.selectedIndex + 1) % items.length;
            this.updateHighlightedSuggestion(items, this.selectedIndex);
        } else if (e_.key === 'ArrowUp') {
            e_.preventDefault();
            this.selectedIndex = (this.selectedIndex - 1 + items.length) % items.length;
            this.updateHighlightedSuggestion(items, this.selectedIndex);
        } else if (e_.key === 'Enter') {
            e_.preventDefault();
            if (this.selectedIndex >= 0 && items[this.selectedIndex]) {
                // use selected suggestion
                const chosen = items[this.selectedIndex].textContent;
                this.applySearchSelection(searchInput, suggestionBox, chosen);
            } else if (items.length > 0) {
                // autocomplete to first suggestion
                const chosen = items[0].textContent;
                this.applySearchSelection(searchInput, suggestionBox, chosen);
            }
        }
    }
    private updateHighlightedSuggestion(items: NodeListOf<HTMLDivElement>, selectedIndex: number) {
        items.forEach((el, i) => {
            el.classList.toggle('highlighted', i === selectedIndex);
        });
        setActiveOption(items[selectedIndex]?.closest('#search-suggestions') ? this.searchInput : this.AuthorSearchInput, items, selectedIndex);
    }
    /** A number field also takes "e", signs and decimal points, none of which mean anything in a percentage */
    private allowOnlyDigits(e: InputEvent) {
        if (e.data && /\D/.test(e.data)) e.preventDefault();
    }
    private applyChapterCompletionFilter() {
        const field = this.ChapterCompletionFilter;
        if (!field) return;
        if (Number(field.value) > 100) field.value = '100';
        // together with the title and author searches, which filtering on this field alone would undo
        this.filterInputValues();
    }
    private handleTagsSearchInput(e: Event) {
        const target = e.target as HTMLInputElement;
        const value = target.value;
        this.filterTags(value);
    
    }
    private handleAuthorSearchInput(e: Event) {
        const target = e.target as HTMLInputElement;
        const query = target.value.trim().toLowerCase();
        const authorSuggestionBox = document.querySelector<HTMLDivElement>('#Author-filter-suggestions');
        if (!authorSuggestionBox) return;
        authorSuggestionBox.innerHTML = '';

        if (!query || query == '') {
            this.filterEntries('', 'author');
            return;
        }
        const filtered = this.filterEntries(query, 'author');
        
        
        
        // Autocomplete suggestions
        const suggestions = [...new Set(filtered.flatMap(f => f.meta.author))].slice(0, 3);

        // Build suggestion elements
        for (const author of suggestions) {
            if (!author) continue;
            const div = document.createElement('div');
            div.className = 'autocomplete-item';
            markAsOption(div, authorSuggestionBox);
            div.textContent = author;
            div.addEventListener('click', () => {
                const target = e.target as HTMLInputElement;
                this.applySearchSelection(target, authorSuggestionBox, author);
            });
            authorSuggestionBox.appendChild(div);
        }
    }
    private filterTags(query: string) {
        const allItems = getElement('#Genres-dialog')?.querySelectorAll<HTMLDivElement>(('.genres-themes-demographic-item-list'));
        const allDemographicCheckboxes = document.querySelectorAll<HTMLDivElement>('.demographic-item-list');
        const allGenresCheckboxes = document.querySelectorAll<HTMLDivElement>('.genres-themes-item-list');
        if (!allItems) return
        // If no query, restore all items to their filter-determined state
        if (!query) {
            allItems.forEach(item => {
                // Restore visibility based on what filters decided
                
                item.style.display = 'flex';
            });
            this.updateFilterLabels(allDemographicCheckboxes, allGenresCheckboxes);
            return;
        }

        // With a query: check both filter state AND search match
        allItems.forEach(parent => {
            const item = parent.children[0] as HTMLDivElement;
            const value = (item.dataset.value ?? item.textContent).toLocaleLowerCase();
            const queryLower = query.toLocaleLowerCase();



            const matchFilter = value.includes(queryLower);

            // Show only if it passes BOTH filters AND search
            parent.style.display = matchFilter ? 'flex' : 'none';
        });

        // if empty
        this.updateFilterLabels(allDemographicCheckboxes, allGenresCheckboxes);
    }
    private updateFilterLabels(allDemographicCheckboxes: NodeListOf<HTMLDivElement>, allGenresCheckboxes: NodeListOf<HTMLDivElement>) {
        const allHidden = (checkboxes: NodeListOf<HTMLDivElement>) => Array.from(checkboxes).every(el => el.style.display === "none");
        
        document.querySelector<HTMLDivElement>('.Demographic-container-label')!.style.display = allHidden(allDemographicCheckboxes)  ? "none" : "flex";
        document.querySelector<HTMLDivElement>('.genres-themes-container-label')!.style.display = allHidden(allGenresCheckboxes) ? "none" : "flex";
    }

}