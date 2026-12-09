import { dbAccess, getAllTags } from "../../shared/db/Storage";
import { type AllHermidata, type Settings } from "../../shared/types";
import { makeButtonLike } from "../../shared/utils/Accessibility";
import { getElement } from "../../shared/utils/Selection";
import { normalizeTag } from "../../shared/utils/StringOutput";
import { levenshteinDistance, PastHermidata } from "./Past";

type Colour = string;
type TagName = string;

export class TagAutocomplete {
    private AllTags: Map<string, number> = new Map();

    constructor(allHermidata: AllHermidata) {
        this.AllTags = getAllTags(allHermidata);
    }
    
    public getSuggestions(input: string, limit = 5): string[] {
        if (!input.trim()) return [];
        
        const normalized = input.toLowerCase().trim();

        const allTagsValues = Array.from(this.AllTags.keys());
        
        // Exact match first
        const exact = allTagsValues.filter(tag => 
            tag.toLowerCase() === normalized
        );
        
        // Starts with
        const startsWith = allTagsValues.filter(tag => 
            tag.toLowerCase().startsWith(normalized) &&
            !exact.includes(tag)
        );
        
        // Contains
        const contains = allTagsValues.filter(tag => 
            tag.toLowerCase().includes(normalized) && 
            !exact.includes(tag) && 
            !startsWith.includes(tag)
        );
        
        // Fuzzy match (Levenshtein distance)
        const fuzzy = allTagsValues
            .filter(tag => !exact.includes(tag) && !startsWith.includes(tag) && !contains.includes(tag))
            .map(tag => ({
                tag,
                distance: levenshteinDistance(normalized, tag.toLowerCase())
            }))
            .filter(({ distance }) => distance <= 3) // Max 3 character difference
            .sort((a, b) => a.distance - b.distance)
            .map(({ tag }) => tag);
        
        return [...exact, ...startsWith, ...contains, ...fuzzy].slice(0, limit);
    }
}

export class TagsSystem {
    private readonly db = new dbAccess();
    private autocomplete: TagAutocomplete | null = null;
    private input = getElement<HTMLInputElement>('#tags');
    private ghostInput = getElement<HTMLSpanElement>('.autocomplete-ghost');

    public get tags(): string[] { return Array.from(this._tags.keys()); }

    private _tags: Map<TagName, Colour> = new Map();

    private readonly DEFAULT_AUTOCOMPLETE_TAG_COLOR: string = '#3c5ca6';

    private AllTagsWithColors: Record<string, string> = {};

    async init(settings: Settings) {
        this.autocomplete = new TagAutocomplete(await PastHermidata.getAllHermidata());

        this.AllTagsWithColors = settings.TagManagement.tagColoring;

        this.bindEvents();
    }

    /** Shows exactly these tags, replacing the ones there */
    public replaceTags(tags: string[], tagColoring: Settings['TagManagement']['tagColoring']): void {
        getElement<HTMLDivElement>('#tag-pill-container')?.replaceChildren();
        this._tags.clear();
        this.populateTagPills(tags, tagColoring);
    }

    /** Colours changed elsewhere: repaint the pills ( a tag not saved yet keeps the colour it was given ) */
    public recolor(tagColoring: Settings['TagManagement']['tagColoring']): void {
        this.AllTagsWithColors = tagColoring;
        const changed = [...this._tags].some(([tag, colour]) => tagColoring[tag] && tagColoring[tag] !== colour);
        if (changed) this.replaceTags(this.tags, { ...Object.fromEntries(this._tags), ...tagColoring });
    }

    public populateTagPills(tags: string[], tagColoring: Settings['TagManagement']['tagColoring']): void {
        const container = getElement<HTMLDivElement>('#tag-pill-container');
        if (!container) return;

        tags.forEach(tag => {
            const tagTrimmed = tag.trim();
            if (!tagTrimmed) return;
            const pill = this.CreatePill(tagTrimmed, tagColoring[tag]);
            container.appendChild(pill);
            this.fitToContainer(container, pill);
        });
    }

    public CreatePill(tag: string, color?: string): HTMLDivElement {
        if (color === undefined) color = this.AllTagsWithColors[tag] ?? this.generateRandomColour(Object.values(this.AllTagsWithColors));
        // pill container
        const pill = document.createElement("div");
        pill.classList.add(`tag-pill`);
        pill.setAttribute("role", "listitem");
        pill.dataset.color = color;
        
        pill.style.backgroundColor = color;
        pill.style.color = `contrast-color(${color})`;
        pill.style.setProperty('--tag-color', color);
        // pill text
        const pillText = document.createElement("p");
        pillText.classList.add("tag-pill-text");
        pillText.dataset.color = color;
        pillText.textContent = tag;

        // pill remove button
        const removeButton = document.createElement("span");
        removeButton.classList.add("tag-pill-removeX");
        removeButton.dataset.color = this.originalColorIsRedIsh(color) ? 'white' : color;
        removeButton.style.color = `contrast-color(${color})`;
        removeButton.textContent = "x";
        makeButtonLike(removeButton, `Remove tag ${tag}`);

        removeButton.addEventListener('mouseover', () => {
            removeButton.style.color =  this.originalColorIsRedIsh(color) ? 'white' : 'red';
        })
        removeButton.addEventListener('mouseout', () => {
            removeButton.style.color =  `contrast-color(${color})`;
        })

        removeButton.addEventListener("click", () => {
            pill.remove();
            this._tags.delete(tag);
        });

        pill.appendChild(pillText);
        pill.appendChild(removeButton);

        this._tags.set(tag, color);

        this.shrinkFontToFit(pill, pillText);

        return pill;
    }
    private originalColorIsRedIsh(color: string): boolean {
        const r = parseInt(color.slice(1, 3), 16);
        const g = parseInt(color.slice(3, 5), 16);
        const b = parseInt(color.slice(5, 7), 16);
        return r > g && r > b;
    }

    private bindEvents(): void {
        const input = this.input;
        const ghostInput = this.ghostInput;
        const autocomplete = this.autocomplete;
        // allow if its not already inside tags
        if (!input || !ghostInput || !autocomplete) return;
        input.addEventListener('input', () => {

            const value = input.value.trim()

            const topSuggestion = autocomplete.getSuggestions(value, 1)[0]
            
            if (topSuggestion && topSuggestion.toLowerCase().startsWith(value.toLowerCase())) {
                // Show completion hint in placeholder
                const completion = topSuggestion.slice(value.length);
                const ghostValue = value.at(0)?.toUpperCase() + value.slice(1).toLowerCase() + completion;
                ghostInput.textContent = ghostValue;
            } else {
                ghostInput.textContent = '';
            }
        });
        input.addEventListener('keydown', (e) => {
            const inputValue = input.value.toLowerCase();
            const ghostValue = ghostInput.textContent?.toLowerCase();
            // Disallow suggestion if the input/ghost text already exists as a tag
            const alreadyExists = this.tags.some(t => t.toLowerCase() === inputValue || t.toLowerCase() === ghostValue );
            if ((e.key === 'Enter' || e.key === 'Tab') && !alreadyExists) {
                e.preventDefault();
                this.acceptSuggestion(input, ghostInput);
            }

            // Arrow right at end of input accepts suggestion
            if (e.key === 'ArrowRight' &&  input.selectionStart === input.value.length && ghostInput.textContent && !alreadyExists) {
                e.preventDefault();
                this.acceptSuggestion(input, ghostInput);
            }
            
            // Escape clears suggestion
            if (e.key === 'Escape') {
                ghostInput.textContent = '';
            }
            
        });
        input.addEventListener('blur', () => {
            ghostInput.textContent = '';
        });
        
        input.addEventListener('focus', () => {
            this.updateGhostText(input, ghostInput, autocomplete);
        });
    }
    private updateGhostText(input: HTMLInputElement, ghostSpan: HTMLSpanElement, autocomplete: TagAutocomplete): void {
        const value = input.value;
        
        if (!value.trim()) {
            ghostSpan.textContent = '';
            return;
        }
        
        const suggestions = autocomplete.getSuggestions(value, 1);
        const topSuggestion = suggestions[0];
        
        if (topSuggestion && topSuggestion.toLowerCase().startsWith(value.toLowerCase())) {
            // Show the completion part in gray
            const completion = topSuggestion.slice(value.length);
            ghostSpan.textContent = value + completion;
        } else {
            ghostSpan.textContent = '';
        }
    }
    private acceptSuggestion(input: HTMLInputElement, ghostSpan: HTMLSpanElement): void {
        const placeholder = ghostSpan.textContent;
        const pillContainer = getElement<HTMLDivElement>('#tag-pill-container');
        if (!pillContainer) return;
        
        if (placeholder) {
            // Accept suggestion
            const pill = this.CreatePill(placeholder);
            pillContainer.appendChild(pill);
        } else if (input.value.trim()) {
            // Add current value
            const pill = this.CreatePill(this.normalizeTag(input.value));
            pillContainer.appendChild(pill);
            this.fitToContainer(pillContainer, pill);
        }
        ghostSpan.textContent = '';
        input.value = '';
    }
    private fitToContainer(container: HTMLElement, content: HTMLElement, minScale = 0.1) {
        const fit = () => {
            content.style.transform = 'scale(1)'; // reset to measure true size
            const scaleX = container.clientWidth / content.scrollWidth;
            const scaleY = container.clientHeight / content.scrollHeight;
            const scale = Math.min(1, scaleX, scaleY, 1); // never scale up
            content.style.transformOrigin = 'top left';
            content.style.transform = `scale(${Math.max(scale, minScale)})`;
        };

        const observer = new ResizeObserver(fit);
        observer.observe(container);
        fit();

        return () => observer.disconnect(); // cleanup
    }
    private shrinkFontToFit(container: HTMLElement, text: HTMLElement, minPx = 8) {
        let size = parseFloat(getComputedStyle(text).fontSize);
        text.style.fontSize = `${size}px`;

        while (
            (text.scrollWidth > container.clientWidth ||
            text.scrollHeight > container.clientHeight) &&
            size > minPx
        ) {
            size -= 1;
            text.style.fontSize = `${size}px`;
        }
    }
    private normalizeTag(input: string): string {
        return normalizeTag(input);
    }
    public async saveTags(settings: Settings | null): Promise<void> {
        if (!this._tags.size) return;

        settings = settings ?? await this.db.getSettings();
        const allExistingTags = settings.TagManagement.tagColoring ? settings.TagManagement.tagColoring : {};
        for (const [tag, colour] of this._tags) {
            if (allExistingTags[tag]) continue; // ignore existing tags

            settings.TagManagement.tagColoring[tag] = colour;
        }
        
        await this.db.setSettings(settings);
    }
    private generateRandomColour(usedColours: string[]): string {
        let colour = getRandomColor();

        const maxTries = 100;
        let tries = 0;
        while (usedColours.includes(colour) && tries < maxTries) {
            colour = getRandomColor();
            tries++;
        }

        if (tries === maxTries) return this.DEFAULT_AUTOCOMPLETE_TAG_COLOR; // fallback to first colour
        return colour;
    }
}

function getRandomColor(): string {
    const letters = '0123456789ABCDEF';
    let colour = '#';
    for (let i = 0; i < 6; i++) {
        colour += letters[Math.floor(Math.random() * 16)];
    }
    return colour;
}