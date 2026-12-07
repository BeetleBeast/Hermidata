import { dbAccess } from "../shared/db/Storage";
import { initTheme } from "../shared/utils/Theme";
import { ReadingListController } from "./controller";
import { leaveContainer } from "../shared/utils/Container";

void initTheme();

document.addEventListener('DOMContentLoaded', async () => {
    if (await leaveContainer()) return;
    const controller = new ReadingListController(new dbAccess());
    await controller.init();
});
