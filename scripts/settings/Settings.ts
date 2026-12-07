import { BuildController } from "./controller";
import { initTheme } from "../shared/utils/Theme";
import { leaveContainer } from "../shared/utils/Container";

void initTheme();



document.addEventListener("DOMContentLoaded", async () => {
    if (await leaveContainer()) return;

    const devMode = false; // set to true to show dev-only features in Imports and Exports section

    const settings = new BuildController(devMode);
    // Load & populate page inputs and tables
    await settings.init();
});