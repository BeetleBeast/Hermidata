import { ext } from "../shared/utils/BrowserCompat";
import { logConsoleError } from "../shared/utils/ErrorMessage";

/** The background is not there ( the extension was reloaded or updated ): nothing the page can do about it */
const DISCONNECTED = /Could not establish connection|Receiving end does not exist|message port closed|Extension context invalidated/i;

export function isDisconnected(error: unknown): boolean {
    return DISCONNECTED.test(error instanceof Error ? error.message : String(error));
}

/** Sends to the background; undefined when it could not be reached, logged only when that is unexpected */
export async function sendToBackground<T>(message: unknown): Promise<T | undefined> {
    try {
        return await ext.runtime.sendMessage(message) as T;
    } catch (error) {
        if (!isDisconnected(error)) logConsoleError('[Hermidata] Could not reach the background:', error);
        return undefined;
    }
}
