import { useEffect, useState } from "react";
import { accountRequest, getAuthClient } from "../service/accounts.js";
import { AccountContext } from "./account-context.js";

export default function AccountProvider({ children }) {
    const [connection, setConnection] = useState(null);
    const [session, setSession] = useState(undefined);
    const [profile, setProfile] = useState(null);
    const [profileRevision, setProfileRevision] = useState(0);
    const token = session?.access_token;

    useEffect(() => {
        let cancelled = false;
        let subscription;

        getAuthClient().then(({ client, google, turnstileSiteKey }) => {
            if (cancelled) return;
            setConnection({ client, google, turnstileSiteKey });
            subscription = client.auth.onAuthStateChange((_event, nextSession) => {
                if (!cancelled) setSession(nextSession);
            }).data.subscription;
        }).catch(() => {
            if (!cancelled) setConnection({ error: "Sign-in is unavailable right now." });
        });

        return () => {
            cancelled = true;
            subscription?.unsubscribe();
        };
    }, []);

    useEffect(() => {
        if (!token) return;
        let pending;

        function loadProfile() {
            pending?.abort();
            const controller = new AbortController();
            pending = controller;
            accountRequest("/auth/session", { token, signal: controller.signal })
                .then(({ account }) => {
                    if (!controller.signal.aborted) setProfile({ token, account });
                })
                .catch(error => {
                    if (!controller.signal.aborted) setProfile({ token, error: error.message });
                });
        }

        loadProfile();
        window.addEventListener("focus", loadProfile);
        return () => {
            window.removeEventListener("focus", loadProfile);
            pending?.abort();
        };
    }, [token, profileRevision]);

    async function chooseUsername(username) {
        await accountRequest("/auth/username", { method: "POST", token, data: { username } });
        setProfileRevision(value => value + 1);
    }

    const currentProfile = token && profile?.token === token ? profile : null;

    return (
        <AccountContext.Provider value={{
            client: connection?.client,
            google: connection?.google,
            turnstileSiteKey: connection?.turnstileSiteKey,
            chooseUsername,
            connectionError: connection?.error,
            session,
            account: currentProfile?.account,
            profileError: currentProfile?.error,
        }}>
            {children}
        </AccountContext.Provider>
    );
}
