import { getDb, migrateFromChromeStorage, migrateHermidataToLatest, readAllHermidata } from "../db/db";
import { getAllRawFeeds, getSettings, migrateSettings, migrateStandaloneSheetUrl, resetSettings, setAllHermidata  } from "../db/Storage";
import { runFeedsSeenMigration } from "./Feeds";
import { applyNovelStatusUpdates } from "../utils/NovelStatusCalculator";
import { HermidataMigration } from "./Hermidata";


/** Makes all migration steps */
export async function migrationSteps(): Promise<void> {

    const settings = await getSettings();

    // await resetSettings(); // dev-only
    await migrateSettings(settings);
    await migrateFromChromeStorage();
    await migrateStandaloneSheetUrl(); // before sync starts: browser sync clears storage.sync keys it does not know
    await migrateHermidataToLatest();

    await HermidataMigration.migrateFeedsToLatest();
    await runFeedsSeenMigration(await getDb(), readAllHermidata, getAllRawFeeds, setAllHermidata); // a failed read must not mark it done

    // reads the migrated settings itself, does nothing when turned off, and never throws
    await applyNovelStatusUpdates();
}