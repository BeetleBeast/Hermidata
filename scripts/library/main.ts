import { dbAccess } from "../shared/db/Storage";
import { Controller } from "./controller";
import { initTheme } from "../shared/utils/Theme";
import { Containers } from "../shared/utils/StringOutput";

void initTheme();

document.addEventListener('DOMContentLoaded', async () => {
    if (await Containers.leavePage()) return;


    const getDb = new dbAccess();

    const settings = await getDb.getSettings();
    const allHermidata = await getDb.getAllHermidata();
    const rssPage = new Controller(allHermidata, settings);
    await rssPage.init()
});