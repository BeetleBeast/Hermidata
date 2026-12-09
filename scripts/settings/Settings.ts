import { BuildController } from "./controller";
import { initTheme } from "../shared/utils/Theme";
import { Containers } from "../shared/utils/StringOutput";

void initTheme();



document.addEventListener("DOMContentLoaded", async () => {
    if (await Containers.leavePage()) return;

    const devMode = false; // set to true to show dev-only features in Imports and Exports section

    const settings = new BuildController(devMode);
    // Load & populate page inputs and tables
    await settings.init();
});