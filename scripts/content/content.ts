// must be a self-contained IIFE bundle — no imports allowed except separated content files

import { FeedDetection } from "./feedDetection";
import { ElementPicker, type RuntimeMessage } from "./picker";
import { PickerFeedbackController } from "./pickerFeedback";
import { Toast, type ToastRuntimeMessage } from "./toast";

// ------------ feed detection ------------ //

const feedDetector = new FeedDetection();

feedDetector.addFeedToGlobalMain();

// ------------ element picker ------------ //
// ------------ Toast ------------ //


let activePicker: ElementPicker | null = null;
let activeFeedback: PickerFeedbackController | null = null;

chrome.runtime.onMessage.addListener((msg: RuntimeMessage | ToastRuntimeMessage) => {
    if (msg.action === "startPicking") {
        endPickingSession(); // a second pick replaces the first instead of stacking listeners and panels
        activePicker = new ElementPicker();
        activePicker.initPicker();
        activeFeedback = new PickerFeedbackController(activePicker);
    } else if (msg.action === "cancelPicking") {
        endPickingSession();
    } else if (msg.action === 'SHOW_TOAST') {
        Toast.show(msg.message, msg.closeAfterMs);
        return false; // no response needed
    }
});

/** Removes the picker's listeners and its panel, without telling the background */
function endPickingSession(): void {
    activePicker?.forceCancel();
    activeFeedback?.forceDestroy();
    activePicker = null;
    activeFeedback = null;
}
