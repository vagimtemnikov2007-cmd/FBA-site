import { API_URL } from "./config.js";

let authClientRequest;

export async function accountRequest(path, options = {}) {
    const { data, token, ...init } = options;
    const headers = new Headers();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    if (data && !(data instanceof FormData)) headers.set("Content-Type", "application/json");

    const response = await fetch(`${API_URL}${path}`, {
        ...init,
        headers,
        body: data instanceof FormData || data == null ? data : JSON.stringify(data),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) {
        const error = new Error(result?.error || `Account request failed (${response.status})`);
        error.status = response.status;
        throw error;
    }
    if (!result) throw new Error("The server returned an invalid account response.");
    return result;
}

export function getAuthClient() {
    authClientRequest ??= Promise.all([accountRequest("/auth/config"), import("@supabase/supabase-js")])
        .then(([config, { createClient }]) => ({
            client: createClient(config.url, config.publishableKey, {
                auth: { flowType: "pkce", detectSessionInUrl: false },
            }),
            google: config.google,
        }))
        .catch(error => {
            authClientRequest = undefined;
            throw error;
        });

    return authClientRequest;
}

export async function signIn(client, identifier, password) {
    const tokens = await accountRequest("/auth/login", {
        method: "POST",
        data: { identifier, password },
    });
    const { error } = await client.auth.setSession(tokens);
    if (error) throw error;
}

export function signUpWithUsername(username, password) {
    return accountRequest("/auth/register", { method: "POST", data: { username, password } });
}

export const authCallbackUrl = () => new URL(`${import.meta.env.BASE_URL}auth/callback`, window.location.origin).href;
