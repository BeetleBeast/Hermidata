import { PastHermidata } from "../popup/core/Past";
import { dbAccess } from "../shared/db/Storage";
import type { Hermidata, Settings } from "../shared/types";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const WEEK_MS = 7 * DAY_MS;
const YEAR_MS = 365.25 * DAY_MS;
const MONTH_MS = YEAR_MS / 12;

export abstract class LibraryBuilder {

    protected AllHermidata: Record<string, Hermidata>;

    protected settings: Settings;

    protected readonly db = new dbAccess();

    constructor(AllHermidata: Record<string, Hermidata>, settings: Settings) {
        this.settings = settings;
        this.AllHermidata = AllHermidata;
    }


    /** Swap in freshly loaded data, call before `reload()` so the builder works on the new records */
    public setData(AllHermidata: Record<string, Hermidata>, settings: Settings = this.settings): void {
        this.AllHermidata = AllHermidata;
        this.settings = settings;
    }

    protected async init(): Promise<void> {
        this.AllHermidata = await PastHermidata.getAllHermidata();
        
    }

    protected readonly locale: string = navigator.language; // e.g. "fr-FR", "en-US", "ja-JP"

    public abstract build(): void;

    protected abstract reload(): void;


    protected GetHashItem(item: HTMLElement): string {
        const newVersion = item.dataset.id;
        if(!newVersion) throw new Error('hash not found');

        return newVersion;
    }
    protected isoToLocal(rawDate: string, locale?: string): string {
        const isoDate = rawDate.includes('T') ? rawDate : rawDate + 'T00:00:00';
        if (isoDate.includes('/')) {
            const isoDateWithoutSlash = isoDate.replaceAll('/', '-');
            const list = isoDateWithoutSlash.split('T')[0].split('-').map(String);
            // reverse order
            list.reverse();
            // if second or third is only 1 char long, pad with 0
            list[1] = String(list[1]).padStart(2, '0');
            list[2] = String(list[2]).padStart(2, '0');
            // stich back

            const trueIsoDate = list.join('-') + 'T' + isoDateWithoutSlash.split('T')[1];
            const d = new Date(trueIsoDate); // avoid TZ shift
            return new Intl.DateTimeFormat(locale ?? this.locale).format(d);
        }
        const d = new Date(isoDate); // avoid TZ shift
        return new Intl.DateTimeFormat(locale ?? this.locale).format(d);
    }
    private getDateOrder(locale?: string): (keyof Intl.DateTimeFormatPartTypesRegistry)[] {
        const parts = new Intl.DateTimeFormat(locale ?? this.locale).formatToParts(new Date(2026, 0, 2)); 
        const result = parts
            .filter(p => ["day", "month", "year"].includes(p.type))
            .map(p => p.type);
        return result
    }
    protected localToISO(str: string, locale?: string, withTime = true): string {
        const order = this.getDateOrder(locale ?? this.locale);
        const separators = /[\/\-\.]/;
        const values = str.split(separators).map(Number);
        const map: Partial<Intl.DateTimeFormatPartTypesRegistry> = {};

        order.forEach((field, i) => map[field] = values[i]);
        
        const yyyy = String(map.year).padStart(4, '0');
        const mm = String(map.month).padStart(2, '0');
        const dd = String(map.day).padStart(2, '0');

        const date = `${yyyy}-${mm}-${dd}`;

        if(!withTime) return date;
        else return `${date}T00:00:00`;
    }
    /** Calendar-length units ( a month is a twelfth of a year ); "d" is only ever days, older than a year counts in years */
    protected getTimeAgo(date: string): string {
        const elapsed = Date.now() - new Date(date).getTime();

        if (elapsed < DAY_MS) return `${Math.floor(elapsed / HOUR_MS)}h ago`;
        if (elapsed < WEEK_MS) return `${Math.floor(elapsed / DAY_MS)}d ago`;
        if (elapsed < MONTH_MS) return `${Math.floor(elapsed / WEEK_MS)}w ago`;
        if (elapsed < YEAR_MS) {
            const months = Math.floor(elapsed / MONTH_MS);
            return `${months} month${months > 1 ? 's' : ''} ago`;
        }
        const years = Math.floor(elapsed / YEAR_MS);
        return years < 100 ? `${years}y ago` : this.isoToLocal(new Date(date).toISOString());
    }
    protected calculateImageRatio(imgElement: HTMLImageElement) {
        const ratio = imgElement.naturalWidth / imgElement.naturalHeight;
        const usedRation = 250 / 350;
        const tolerance = 0.3;
        const isWithinMargin = Math.abs(ratio - usedRation) < tolerance;

        // if the ratio is NaN
        if (isNaN(ratio)) {
            imgElement.style.objectFit = 'scale-down';
            console.warn('ratio is NaN');
            return;
        }

        // if ration is 1:1 or default image
        if (ratio === 1 || imgElement.src.endsWith('icon48.png')) {
            imgElement.style.objectFit = 'scale-down';
            return;
        }

        // is fill mode when image is within margin or just outside
        imgElement.style.objectFit = isWithinMargin ? 'fill' : 'cover';


        // if ration is *much* bigger than the allowed tolerance
        /*
        if (!isWithinMargin && Math.abs(ratio - usedRation) > 1) {
            imgElement.style.objectFit = 'cover';
            return;
        }
        */
    }
}

