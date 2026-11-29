import { ext } from "../shared/utils/BrowserCompat";

type BackgroundStorageItems = {
    googleAccessToken: string;
    googleTokenExpiry: number;
}

/** The sign-in in progress: callers that find no valid token while it runs wait on it instead of opening their own window */
let pendingSignIn: Promise<string> | null = null;

export async function getToken(): Promise<string> {
    const items: BackgroundStorageItems = await ext.storage.local.get(["googleAccessToken", "googleTokenExpiry"]);
    const now = Date.now();

    // Token is still valid
    if (items.googleAccessToken && items.googleTokenExpiry > now) return items.googleAccessToken;

    pendingSignIn ??= signIn().finally(() => { pendingSignIn = null; });
    return pendingSignIn;
}

/** Forgets a token Google rejected ( revoked ), so the next getToken signs in again instead of reusing it until it expires */
export async function clearToken(): Promise<void> {
    await ext.storage.local.remove(["googleAccessToken", "googleTokenExpiry"]);
}

function signIn(): Promise<string> {
    const clientId = '10068474315-qegara9du372dg55gv3tur6keuegke4n.apps.googleusercontent.com';
    const redirectUri = ext.identity.getRedirectURL();
    const scope = 'https://www.googleapis.com/auth/spreadsheets';
    const authUrl =
        `https://accounts.google.com/o/oauth2/auth` +
        `?client_id=${clientId}` +
        `&response_type=token` +
        `&redirect_uri=${encodeURIComponent(redirectUri)}` +
        `&scope=${encodeURIComponent(scope)}`;

    return new Promise((resolve, reject) => {
        ext.identity.launchWebAuthFlow({ url: authUrl, interactive: true }, async (redirectUrl) => {
            if (ext.runtime.lastError || !redirectUrl) return reject(new Error(ext.runtime.lastError?.message || 'No redirect URL returned'));
    
            // Parse the access token from the URL and save it in local storage
            const params = new URLSearchParams(new URL(redirectUrl).hash.substring(1));
            const token = params.get("access_token");
            const expires_inString = params.get("expires_in");
            
            if (!token) return reject(new Error("Access token not found in redirect URL"));
            if (!expires_inString) return reject(new Error("Expires in not found in redirect URL"));
            
            const expiry = Date.now() + Number.parseInt(expires_inString, 10) * 1000; // ms
    
            const updatedStorage: BackgroundStorageItems = {
                googleAccessToken: token,
                googleTokenExpiry: expiry,
            };
    
            await ext.storage.local.set(updatedStorage);
            resolve(token);
        });
        
    })
}