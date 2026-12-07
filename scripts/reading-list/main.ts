import { dbAccess } from "../shared/db/Storage";
import { initTheme } from "../shared/utils/Theme";
import { ReadingListController } from "./controller";
import { Containers } from "../shared/utils/StringOutput";

void initTheme();

document.addEventListener('DOMContentLoaded', async () => {
    if (await Containers.leavePage()) return;
    const controller = new ReadingListController(new dbAccess());
    await controller.init();
});
