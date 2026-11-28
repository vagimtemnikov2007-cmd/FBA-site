import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Header from "../../components/Header/Header.jsx";
import { useAccount } from "../../auth/account-context.js";
import { readNewPassword } from "../../auth/password.js";
import "./Account.css";

function readCallback({ search, hash }) {
    const query = new URLSearchParams(search);
    const fragment = new URLSearchParams(hash.slice(1));
    return {
        code: query.get("code"),
        error: query.has("error") || fragment.has("error"),
        tokenHash: fragment.get("token_hash") ?? query.get("token_hash"),
        type: fragment.get("type") ?? query.get("type"),
    };
}

function NewPasswordForm({ client, onSuccess }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function updatePassword(event) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        setBusy(true);
        setError("");
        try {
            const password = readNewPassword(form);
            if (password !== form.get("confirmation")) throw new Error("The passwords do not match.");
            const { error } = await client.auth.updateUser({ password });
            if (error) throw error;
            onSuccess();
        } catch (error) {
            setError(error.message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <form className="account-form" onSubmit={updatePassword}>
            <label>
                New password
                <input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required />
            </label>
            <label>
                Confirm new password
                <input name="confirmation" type="password" autoComplete="new-password" minLength={8} maxLength={72} required />
            </label>
            <button disabled={busy}>Save password</button>
            {error && <p className="account-error" role="alert">{error}</p>}
        </form>
    );
}

export default function AuthCallback() {
    const { client, connectionError } = useAccount();
    const navigate = useNavigate();
    const location = useLocation();
    const [callback] = useState(() => readCallback(location));
    const [phase, setPhase] = useState("verify");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [passwordChanged, setPasswordChanged] = useState(false);
    const recovery = callback.type === "recovery";
    const hasEmailLink = callback.tokenHash && (callback.type === "email" || recovery);

    useEffect(() => {
        if (!client || !callback.code || callback.error) return;
        let cancelled = false;

        // The SDK consumes the one-time code. Start after effect setup so a
        // React Strict Mode setup/cleanup replay cannot exchange it twice.
        queueMicrotask(async () => {
            if (cancelled) return;
            try {
                const { data, error } = await client.auth.exchangeCodeForSession(callback.code);
                if (error) throw error;
                if (cancelled) return;
                if (data.redirectType === "recovery") setPhase("password");
                navigate(data.redirectType === "recovery" ? "/auth/callback" : "/account", { replace: true });
            } catch {
                if (!cancelled) {
                    setError("This sign-in link has expired or was opened in a different browser. Try signing in again.");
                    navigate("/auth/callback", { replace: true });
                }
            }
        });

        return () => { cancelled = true; };
    }, [callback, client, navigate]);

    async function verifyLink() {
        setBusy(true);
        setError("");
        try {
            const { error } = await client.auth.verifyOtp({ token_hash: callback.tokenHash, type: callback.type });
            if (error) throw error;
            if (recovery) setPhase("password");
            navigate(recovery ? "/auth/callback" : "/account", { replace: true });
        } catch (error) {
            setError(error.message);
        } finally {
            setBusy(false);
        }
    }

    const linkError = callback.error || (!callback.code && !hasEmailLink)
        ? "This sign-in link is incomplete or the provider cancelled the request."
        : "";

    return (
        <>
            <Header />
            <main className="account-card">
                <h1>{phase === "password" || recovery ? "Reset your password" : hasEmailLink ? "Confirm your email" : "Complete sign-in"}</h1>
                {connectionError || linkError ? (
                    <p className="account-error" role="alert">{connectionError || linkError}</p>
                ) : phase === "password" ? (
                    passwordChanged ? <p role="status">Your password has been updated.</p>
                        : <NewPasswordForm client={client} onSuccess={() => setPasswordChanged(true)} />
                ) : hasEmailLink ? (
                    <button type="button" disabled={!client || busy} onClick={verifyLink}>
                        {recovery ? "Continue to reset password" : "Confirm email"}
                    </button>
                ) : !error ? <p role="status">Completing sign-in…</p> : null}
                {error && <p className="account-error" role="alert">{error}</p>}
                <Link to="/account">Back to account</Link>
            </main>
        </>
    );
}
