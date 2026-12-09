/** How the library page shows its entries; the last pick is remembered on this device */
export type LibraryViewMode = 'grid' | 'list';

/** How the library page reloads its entries */
export type LibraryReloadOptions = {
    /** Keep the entries the user ticked */
    keepTicks?: boolean;
    /** The stored images changed: read every cover again */
    newCovers?: boolean;
};
