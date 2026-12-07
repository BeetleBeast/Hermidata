import { dbAccess } from "../shared/db/Storage";
import { Controller } from "./controller";
import { initTheme } from "../shared/utils/Theme";
import { leaveContainer } from "../shared/utils/Container";

void initTheme();

document.addEventListener('DOMContentLoaded', async () => {
    if (await leaveContainer()) return;


    const getDb = new dbAccess();

    const settings = await getDb.getSettings();
    const allHermidata = await getDb.getAllHermidata();
    const rssPage = new Controller(allHermidata, settings);
    await rssPage.init()
});