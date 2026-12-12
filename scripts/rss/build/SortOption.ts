import type { FilterSectionDefinition, Hermidata, RSSFilterOptionList, Settings } from "../../shared/types/index";
import { markAsCombobox, markAsOption, setActiveOption } from "../../shared/utils/Accessibility";
import { getElement, setElement } from "../../shared/utils/Selection";
import { Sort } from "./Sort";
import { AllSorts, filterClassName, filterName, REVERSED_SUFFIX } from "../../shared/constants";
import { isSameValue } from "../../popup/core/externalChange";
export class SortOption extends Sort {

    private allSearchableItems: Set<HTMLDivElement> = new Set();

    private selectedIndex: number = -1;
    
    public async makeSortOptions(parent_section: HTMLElement): Promise<void> {
        const header = getElement<HTMLDivElement>('.mainContainerHeader');
        const settings = await this.db.getSettings();
        if (header) return this.updateFilterSections(header, settings);
        
        const mainContainer = this.CreateMainContainer(settings);
        parent_section.appendChild(mainContainer);

        this.setAutocompleteWidth();
    }
    private CreateSearchBar(): HTMLDivElement {
        const searchContainerWrapper = document.createElement('div');
        searchContainerWrapper.className = 'search-container-wrapper';
        searchContainerWrapper.style.position = 'relative';

        const searchContainer = document.createElement('div');
        searchContainer.className = 'search-container';
        const searchInput = document.createElement('input');
        searchInput.type = 'text';
        searchInput.placeholder = 'Search...';
        searchInput.className = 'search-input';
        searchInput.setAttribute('aria-label', 'Search saved items');
        searchInput.autocomplete = 'off';
        
        const autocompleteContainer = document.createElement('div');
        autocompleteContainer.className = 'autocompleteContainer';

        markAsCombobox(searchInput, autocompleteContainer);
        searchInput.addEventListener('input', (e) => this.handleSearchInput(e, autocompleteContainer));
        searchInput.addEventListener('keydown', (e) => this.setupSearchBar(e, autocompleteContainer));
        document.addEventListener('click', e => {
            const target = e.target;
            if (target !== searchInput && !(target instanceof Node && autocompleteContainer.contains(target))) {
                autocompleteContainer.innerHTML = '';
            }
        });
        // update highlighted suggestion on hover
        autocompleteContainer.addEventListener('mouseover', (e) => {
            this.selectedIndex = Array.from(autocompleteContainer.children).indexOf(e.target as HTMLDivElement);
            const array = autocompleteContainer.querySelectorAll('div') as NodeListOf<HTMLDivElement>;
            this.updateHighlightedSuggestion(array, this.selectedIndex);
        });

        const filterToggle = document.createElement('button');
        filterToggle.type = 'button';
        filterToggle.className = 'filterSectionTitle Btn';
        filterToggle.textContent = 'filter';
        filterToggle.dataset.filterDisplay = 'none';
        filterToggle.setAttribute('aria-controls', 'rss-filter-section');
        filterToggle.setAttribute('aria-expanded', 'false');
        filterToggle.setAttribute('aria-label', 'Show RSS filters');

        filterToggle.addEventListener('click', () => {
            const showFilters = filterToggle.dataset.filterDisplay !== 'flex';
            const filterSection = searchContainerWrapper.parentElement?.querySelector<HTMLElement>('.filter-section-container');
            if (!filterSection) throw new Error('RSS filter section not found');

            const filterHeight = showFilters
                ? filterSection.scrollHeight
                : filterSection.getBoundingClientRect().height;
            filterSection.style.setProperty('--rss-filter-height', `${filterHeight}px`);
            filterToggle.dataset.filterDisplay = showFilters ? 'flex' : 'none';
            filterToggle.setAttribute('aria-expanded', String(showFilters));
            filterToggle.setAttribute('aria-label', `${showFilters ? 'Hide' : 'Show'} RSS filters`);
            filterSection.inert = !showFilters;
            filterSection.setAttribute('aria-hidden', String(!showFilters));
        });

        searchContainer.append(searchInput, autocompleteContainer, filterToggle);

        searchContainerWrapper.append(searchContainer);
        return searchContainerWrapper;
    }
    private CreateFilter(settings: Settings): HTMLDivElement {
        const filterSection = document.createElement('div');
        filterSection.className = 'filter-section-container';
        filterSection.id = 'rss-filter-section';
        filterSection.inert = true;
        filterSection.setAttribute('aria-hidden', 'true');

        const sections = this.filterSectionDefinitions(settings).map(definition => this.createFilterSection(definition));

        const firstRow = document.createElement('div');
        firstRow.className = 'filter-row-1';
        firstRow.append(...sections.slice(0, 4));

        const secondRow = document.createElement('div');
        secondRow.className = 'filter-row-2';
        secondRow.append(...sections.slice(4));

        filterSection.append(firstRow, secondRow);

        return filterSection
    }
    /** The menus in the order they are shown, with the options the settings and the items offer now */
    private filterSectionDefinitions(settings: Settings): FilterSectionDefinition[] {
        const items = Object.values(this.AllHermidata || {});
        const unique = (values: string[]) => Array.from(new Set(values))
            .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
        const { TYPE_OPTIONS, STATUS_OPTIONS, NOVEL_STATUS_OPTIONS } = settings.ContentTypesAndStatuses;

        return [
            { title: filterName.Sort, items: AllSorts, className: filterClassName.Sort },
            { title: filterName.Type, items: TYPE_OPTIONS, className: filterClassName.Type },
            { title: filterName.Status, items: STATUS_OPTIONS, className: filterClassName.Status },
            { title: filterName.NovelStatus, items: NOVEL_STATUS_OPTIONS, className: filterClassName.NovelStatus },
            { title: filterName.Source, items: unique(items.flatMap(item => item.meta.altSources).filter(Boolean)), className: filterClassName.Source },
            { title: filterName.Tag, items: unique(items.flatMap(item => item.meta?.tags || [])), className: filterClassName.Tag },
            { title: filterName.Date, items: this.generateDateFilterSection(), className: filterClassName.Date },
        ];
    }
    /** The section outlives later data: swap in the menus whose options changed, the others stay as they are */
    private updateFilterSections(header: HTMLDivElement, settings: Settings): void {
        const offered = (section: HTMLDivElement) => section.querySelector<RSSFilterOptionList>('.rss-filter-list')?.filterItems;

        for (const definition of this.filterSectionDefinitions(settings)) {
            const shown = header.querySelector<HTMLDivElement>(`.${definition.className}`);
            if (!shown) continue;
            const fresh = this.createFilterSection(definition);
            if (!isSameValue(offered(shown), offered(fresh))) shown.replaceWith(fresh);
        }
    }
    private createFilterSection({ title, items, className }: FilterSectionDefinition): HTMLDivElement {
        const section = document.createElement('div');
        section.className = `filter-section ${className}`;

        const header = document.createElement('h4');
        header.textContent = title;
        header.className = 'filter-header-text';
        header.id = `rss-${className}-label`;

        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'filter-button Btn';
        button.textContent = title === filterName.Sort ? 'Alphabet' : 'Any';
        button.id = `rss-${className}-button`;
        button.setAttribute('aria-labelledby', `${header.id} ${button.id}`); // "Type  Any · 8": the name plus the current choice
        button.setAttribute('aria-haspopup', 'dialog');

        const isSort = title === filterName.Sort;
        const popover = document.createElement('div');
        popover.id = `rss-${className}-dialog`;
        popover.className = 'filter-dialog rss-filter-dialog';
        const filterItems = items.filter(item => item !== '');
        button.dataset.optionCount = String(filterItems.length);
        if (!isSort) button.textContent = `Any · ${filterItems.length}`;
        const useLargePopover = filterItems.length > 8;
        if (className === filterClassName.Tag && useLargePopover) popover.classList.add('rss-filter-dialog-tags');
        if (useLargePopover) popover.classList.add('rss-filter-dialog-large');
        popover.setAttribute('popover', 'auto');
        popover.setAttribute('role', 'dialog');
        popover.setAttribute('aria-labelledby', header.id);
        button.setAttribute('popovertarget', popover.id);
        button.setAttribute('popovertargetaction', 'toggle');
        // the sort button also spells out "(reversed)", so it needs room for that too
        const longestItem = Math.max(title.length, ...filterItems.map(item => item.length)) + (isSort ? REVERSED_SUFFIX.length : 0);
        button.style.setProperty('--rss-filter-content-width', `${longestItem + 3}ch`);

        const innerList = document.createElement('div');
        innerList.className = 'rss-filter-list';
        (innerList as RSSFilterOptionList).filterItems = filterItems;

        popover.append(this.createDialogHeader(title, filterItems.length, isSort));
        if (useLargePopover && !isSort) popover.append(this.createDialogSearch(title));
        popover.append(innerList);
        if (isSort) popover.append(this.createDialogHint('Select the active option again to reverse the order.'));
        section.append(header, button, popover);
        return section;
    };
    private createDialogHeader(title: string, optionCount: number, isSort: boolean): HTMLDivElement {
        const heading = document.createElement('div');
        heading.className = 'rss-filter-dialog-header';

        const name = document.createElement('span');
        name.className = 'rss-filter-dialog-title';
        name.textContent = title;

        const count = document.createElement('span');
        count.className = 'rss-filter-dialog-count';
        count.textContent = `${optionCount} ${optionCount === 1 ? 'option' : 'options'}`;

        heading.append(name, count);
        if (!isSort) {
            const clear = document.createElement('button');
            clear.type = 'button';
            clear.className = 'rss-filter-clear';
            clear.textContent = 'Clear';
            clear.disabled = true; // enabled by SortLogic once something is selected
            heading.append(clear);
        }
        return heading;
    }
    private createDialogSearch(title: string): HTMLInputElement {
        const search = document.createElement('input');
        search.type = 'search';
        search.className = 'rss-filter-search';
        search.placeholder = `Find in ${title.toLowerCase()}…`;
        search.setAttribute('aria-label', `Find in ${title}`);
        search.autocomplete = 'off';
        return search;
    }
    private createDialogHint(text: string): HTMLParagraphElement {
        const hint = document.createElement('p');
        hint.className = 'rss-filter-hint';
        hint.textContent = text;
        return hint;
    }
    private CreateMainContainer(settings: Settings): HTMLDivElement {
        const mainContainer = document.createElement('div');

        mainContainer.className = 'mainContainerHeader';

        // 1. Search bar
        const searchContainer = this.CreateSearchBar();
        
        // 2. filters & sort
        const filterSection = this.CreateFilter(settings);

        mainContainer.append(searchContainer, filterSection);

        return mainContainer
    }
    private setAutocompleteWidth(): void {
        const searchInput = getElement<HTMLInputElement>('.search-input');
        const boundingBox = searchInput?.getBoundingClientRect();
        if (!boundingBox) return

        setElement('.autocompleteContainer', el => {
            el.style.top = `calc(100% - 0rem)`; // position at the bottom
            el.style.width = `${boundingBox?.width}px`;
        })
    }

    private handleSearchInput(e: KeyboardEvent | Event, suggestionBox: HTMLDivElement) {
        const target = e.target as HTMLInputElement;
        const query = target.value.trim().toLowerCase();
        suggestionBox.innerHTML = '';

        if (!query || query == '') {
            this.filterEntries('');
            return;
        }

        const visibleItems = document.querySelectorAll<HTMLDivElement>(`.hermidata-item[data-is-notification-item="false"][data-searchable="true"]`);
        for (const item of visibleItems) this.allSearchableItems.add(item);
        const visibleHashes = Array.from(visibleItems).map(item => this.GetHashItem(item));
    
        const filtered = Object.entries(this.AllHermidata).filter(([hash, item]) => {
            // Only include if item is currently visible
            if (!visibleHashes.includes(hash)) return false;
            
            return [item.title, ...(item.meta?.altTitles || [])].some(t => t.toLowerCase().includes(query));
        }).map(([, item]) => item);


        this.filterEntries(query, filtered);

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

    private filterEntries(query: string, filtered: Hermidata[] | null = null) {
        const allItems = document.querySelectorAll<HTMLDivElement>(`.hermidata-item[data-is-notification-item="false"]`);

        // If no query, restore all items to their filter-determined state
        if (!query) {
            allItems.forEach(item => {
                // Restore visibility based on what filters decided
                const isFilteredIn = item.dataset.searchable=== 'true';
                item.style.display = isFilteredIn ? '' : 'none';
            });
            return;
        }

        // With a query: check both filter state AND search match
        allItems.forEach(item => {
            // First check: Is this item allowed by current filters?
            const isFilteredIn = item.dataset.searchable=== 'true';
            if (!isFilteredIn) {
                // Filters say NO - keep it hidden, don't even check search
                item.style.display = 'none';
                return;
            }

            // Second check: Item passed filters, now check if it matches search
            const titleEl = getElement('.hermidata-item-title', item);
            const ItemTitleText = titleEl?.textContent?.toLowerCase() || '';

            const hashItem = this.GetHashItem(item);
            const titleText = this.AllHermidata[hashItem]?.title?.toLowerCase() || ItemTitleText;

            const match = filtered
            ? filtered.some(f => f.title.toLowerCase() === titleText)
            : titleText.includes(query);

            // Show only if it passes BOTH filters AND search
            item.style.display = match ? '' : 'none';
        });
    }
    private applySearchSelection(input: HTMLInputElement, suggestionBox: HTMLDivElement, value: string) {
        input.value = value;
        this.filterEntries(value);
        suggestionBox.innerHTML = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        suggestionBox.innerHTML = '';
        input.focus();
    }

    private setupSearchBar(e_: KeyboardEvent, suggestionBox: HTMLDivElement) {
        const searchInput = getElement<HTMLInputElement>('.search-input');

        if (!searchInput) throw new Error('Element not found');

        // const items = suggestionBox.querySelectorAll<HTMLDivElement>(`.hermidata-item[data-is-notification-item="false"][data-searchable="true"]`);
        const items = suggestionBox.querySelectorAll<HTMLDivElement>('.autocomplete-item');
        if (!items.length) return;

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
        setActiveOption(getElement<HTMLInputElement>('.search-input'), items, selectedIndex);
    }

    private generateDateFilterSection() {
            const allEntries = Object.values(this.AllHermidata || {});
            this.amountOfYearBuckets = 0; // single years, as SortLogic matches them; a second build must not differ
            const yearBuckets = allEntries.map(entry => {
                const dateStr = entry.meta?.originalRelease || entry.meta?.added || entry.meta?.updated;
                return this.getYearBucket(dateStr);
            });
    
            const uniqueBuckets = Array.from(new Set(yearBuckets)).filter(Boolean);
            this.amountOfYearBuckets = uniqueBuckets.length
    
            const thisYear = new Date().getFullYear()
            const everySingleYear = thisYear - 2020
            const sortOrderOldType = ["2020s", "2010s", "2000s", "1990s", "1980s", "Unknown"];
            const sortOrderEveryYearType = []
            for (let index = 0; index < everySingleYear; index++) {
                sortOrderEveryYearType.push(String(thisYear - index))
            }
            const sortOrder = sortOrderEveryYearType.concat(sortOrderOldType)
            uniqueBuckets.sort((a, b) => sortOrder.indexOf(a) - sortOrder.indexOf(b));
            return uniqueBuckets;
        }
}