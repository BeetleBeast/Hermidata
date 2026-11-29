// Development-only console output.
// `import.meta.env.DEV` is a build-time constant: true for `npm run dev` and tests, false for `npm run build`,
// so release bundles drop these calls. Warnings and errors use console.warn / console.error in every build.
// No imports: the content script bundles this file into its IIFE.

const LABEL_COLOURS = { log: '#175cd3', warn: '#b54708', error: '#b42318' } as const;

export type LabelLevel = keyof typeof LABEL_COLOURS;

/** The coloured "[Hermidata] LEVEL" badge that starts a formatted console line. */
export function consoleLabel(level: LabelLevel): [string, string, string] {
    const style = `background: ${LABEL_COLOURS[level]}; color: #fff; font-weight: bold; padding: 2px 5px; border-radius: 3px;`;
    return [`%c[Hermidata] ${level.toUpperCase()}%c`, style, 'color: inherit; background: transparent;'];
}

/** Logs a diagnostic line in development builds only. */
export function debugLog(message: string, ...details: unknown[]): void {
    if (import.meta.env.DEV) console.log(...consoleLabel('log'), message, ...details);
}

/** Logs rows as a table in development builds only. */
export function debugTable(rows: unknown): void {
    if (import.meta.env.DEV) console.table(rows);
}

/** Opens a collapsed console group in development builds only; close it with debugGroupEnd. */
export function debugGroup(label: string): void {
    if (import.meta.env.DEV) console.groupCollapsed(label);
}

/** Closes the group opened by debugGroup. */
export function debugGroupEnd(): void {
    if (import.meta.env.DEV) console.groupEnd();
}
