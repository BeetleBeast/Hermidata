import { withViewTransition } from "../../shared/utils/PageTransition";
import { setElement } from "../../shared/utils/Selection";

/**
 * Fills the classic form and ends its loading state in one view transition, so the skeleton bars dissolve into the values.
 * Resolves once the form is filled. Styled by `.classic-revealing` in classic.css.
 */
export function revealClassic(fill: () => void): Promise<void> {
    return withViewTransition(() => {
        fill();
        setClassicLoading(false);
    }, 'classic-revealing');
}

/**
 * Marks the classic form as still loading ( or done ): its fields show a shimmer instead of empty or stale values
 * and cannot be used meanwhile. Styled by `[data-loading]` in classic.css, so it also clears again when loading fails.
 */
export function setClassicLoading(isLoading: boolean): void {
    setElement<HTMLElement>('.HDClassic .main', main => main.setAttribute('aria-busy', String(isLoading)));
    document.querySelectorAll<HTMLElement>('.HDClassic .autoInput').forEach(field => {
        field.dataset.loading = String(isLoading);
        field.toggleAttribute('inert', isLoading);
    });
}
