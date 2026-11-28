import type { Hermidata, HermidataDateType, Settings } from "../../shared/types/index";
import { getElement } from "../../shared/utils/Selection";
import { LibraryBuilder } from "../build";
import type { Controller } from "../controller";

export type AllSortsType = BasicSortsType | ReverseSortsType;

export type BasicSortsType = "Alphabetical"
    | "Rating"
    | "Author"
    | "Added"
    | "Updated"
    | "Release Date";

export type ReverseSortsType = `Reverse-${BasicSortsType}`;


export abstract class Sort extends LibraryBuilder {

    protected selectedRange: { min: number, max: number } = { min: 0, max: 10 };

    protected StarRatingRange: Controller;

    protected amountOfYearBuckets: number = 0;
    private readonly maxYearBuckets: number = 15;

    constructor(AllHermidata: Record<string, Hermidata>, settings: Settings, Controller: Controller) {
        super(AllHermidata, settings);
        this.StarRatingRange = Controller;
        this.countYearBuckets();
    }

    public override setData(AllHermidata: Record<string, Hermidata>): void {
        super.setData(AllHermidata);
        this.countYearBuckets();
    }

    /** The date the Release Date filter groups an item by: its first release, else when it was added or updated */
    protected getReleaseBucket(item: Hermidata): string {
        return this.getYearBucket(item.meta?.originalRelease || item.meta?.added || item.meta?.updated);
    }

    /** The main source and every alt source, which the Site filter offers and matches */
    protected getSiteNames(item: Hermidata): string[] {
        return [...new Set([item.source, ...(item.meta?.altSources ?? [])])].filter(name => name?.trim());
    }

    /**
     * Counted from the data on every instance: the options ( filter ) and the matching ( FilterLogic ) must both
     * group by decade once there are too many years, or a decade option never matches
     */
    private countYearBuckets(): void {
        this.amountOfYearBuckets = 0; // count single years
        this.amountOfYearBuckets = new Set(Object.values(this.AllHermidata ?? {}).map(item => this.getReleaseBucket(item))).size;
    }

    protected searchMode: 'all' | 'any' = 'all';

    protected applySortToEntries(sortType: AllSortsType = "Alphabetical") {
        const container = getElement('#library-entries-container');
        if (!container) return;

        // Always sort all entries (even hidden), to keep global order consistent
        const entries = Array.from(container.querySelectorAll<HTMLDivElement>('.hermidata-item'));
        if (!entries.length) return;

        const getData = (entry: HTMLDivElement) => {
            const hash = this.GetHashItem(entry);
            return this.AllHermidata[hash] || {};
        };

        const compareAlphabet = (a: HTMLDivElement, b: HTMLDivElement, reverse = false) => {
            const titleA = getData(a).title?.toLowerCase() || '';
            const titleB = getData(b).title?.toLowerCase() || '';
            return reverse ? titleB.localeCompare(titleA) : titleA.localeCompare(titleB);
        };

        const compareDate = (a: HTMLDivElement, b: HTMLDivElement, key: HermidataDateType, reverse: boolean = false) => {
            const dateA = new Date(getData(a).meta[key] || 0).getTime();
            const dateB = new Date(getData(b).meta[key] || 0).getTime();
            return reverse ? dateA - dateB : dateB - dateA;
        };
        const compareTypeAndTitle = (a: HTMLDivElement, b: HTMLDivElement, reverse: boolean = false) => {
            // Sort by type
            // and then alphabetical
            const typeA = getData(a).novelType;
            const typeB = getData(b).novelType;
            const titleA = getData(a).title?.toLowerCase() || '';
            const titleB = getData(b).title?.toLowerCase() || '';
            const positionSorterByType = reverse ? typeB.localeCompare(typeA) : typeA.localeCompare(typeB);
            const positionSortByTitle = reverse ? titleB.localeCompare(titleA) : titleA.localeCompare(titleB);
            if (positionSorterByType === 0) return positionSortByTitle;
            return positionSorterByType || positionSortByTitle;
        };
        const compareAuthor = (a: HTMLDivElement, b: HTMLDivElement, reverse: boolean = false) => {
            const authorA = getData(a).meta?.author?.toLowerCase() || '';
            const authorB = getData(b).meta?.author?.toLowerCase() || '';
            return (reverse ? authorB.localeCompare(authorA) : authorA.localeCompare(authorB));
        }
        const compareRating = (a: HTMLDivElement, b: HTMLDivElement, reverse: boolean = false) => {
            const ratingA = getData(a).meta?.starRating || 0;
            const ratingB = getData(b).meta?.starRating || 0;
            return reverse ? ratingB - ratingA : ratingA - ratingB
        }

        // Normalize sort type
        const reverse = sortType.startsWith("Reverse-");
        const baseType = sortType.replace("Reverse-", "") as BasicSortsType;

        switch (baseType) {
            case "Alphabetical":
                entries.sort((a, b) => compareAlphabet(a, b, reverse));
                break;
            case "Added":
                entries.sort((a, b) => compareDate(a, b, "added", reverse));
                break;
            case "Updated":
                entries.sort((a, b) => compareDate(a, b, "updated", reverse));
                break;
            case "Release Date":
                entries.sort((a, b) => compareDate(a, b, "originalRelease", reverse));
                break;
            case 'Author':
                entries.sort((a, b) => compareAuthor(a, b, reverse));
                break;
            case 'Rating':
                entries.sort((a, b) => compareRating(a, b, reverse));
                break;
            default:
                return;
        }

        // Force DOM reflow even if order is same
        const frag = document.createDocumentFragment();
        entries.forEach(entry => frag.appendChild(entry));
        container.appendChild(frag);

        // set label
        const label = getElement('#Sort-filter');
        if (label) label.textContent = sortType;
    }

    protected getYearNumber(dateInput: string): string {
        const date = new Date(dateInput);
        if (!Number.isNaN(date.getTime())) return String(date.getFullYear());

        const splitDatum = dateInput.split('/')[2];
        return splitDatum || String(new Date().getFullYear());
    }
    /**
     * Converts a date (string, Date, or number) into a decade label bucket.
     * @param {string|Date|number} dateInput
     * @returns {string} decadeLabel
    */
    public getYearBucket(dateInput: string): string {
        if (!dateInput) return "Unknown";
        const year = this.getYearNumber(dateInput)
        if (Number.isNaN(year)) return "Unknown";

        let bucket;
        
        if (this.amountOfYearBuckets >= this.maxYearBuckets) bucket = this.createDecadeBucket(year);
        else bucket = this.createYearBucket(year);
        return bucket;
    }
    private createDecadeBucket(year: string): string {

        const decade = year.slice(0, -1).concat('0s');

        return decade;
    }
    private createYearBucket(year: string): string {

        return year;
    }
    protected generateSortFilterSection() {
        const sortOptions = [
            "Alphabetical",
            "Rating",
            "Author",
            "Added",
            "Updated",
            "Release Date",
        ];

        return sortOptions;
    }
}