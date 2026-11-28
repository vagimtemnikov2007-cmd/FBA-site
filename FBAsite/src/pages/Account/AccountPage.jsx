import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Header from "../../components/Header/Header.jsx";
import { useAccount } from "../../auth/account-context.js";
import { authCallbackUrl, signIn, signUpWithUsername } from "../../service/accounts.js";
import { readNewPassword } from "../../auth/password.js";
import "./Account.css";

function readEmail(form) {
    const email = form.get("email").trim().toLowerCase();
    if (email.endsWith("@users.fba.invalid")) throw new Error("Enter a real email address.");
    return email;
}

function CredentialsForm({ mode, client, google, onLogin, createdUsername }) {
    const [method, setMethod] = useState("email");
    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState("");
    const [error, setError] = useState("");
    const register = mode === "register";
    const recovery = mode === "reset";
    const username = register && method === "username";

    async function handleSubmit(event) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        setBusy(true);
        setError("");
        setStatus("");
        try {
            if (recovery) {
                const { error } = await client.auth.resetPasswordForEmail(readEmail(form), { redirectTo: authCallbackUrl() });
                if (error) throw error;
                setStatus("If an account uses that email, you’ll receive a reset link.");
            } else if (register && username) {
                const result = await signUpWithUsername(form.get("username"), readNewPassword(form));
                onLogin(result.username);
            } else if (register) {
                const { data, error } = await client.auth.signUp({
                    email: readEmail(form),
                    password: readNewPassword(form),
                    options: { emailRedirectTo: authCallbackUrl() },
                });
                if (error) throw error;
                if (!data.session) setStatus("Check your inbox for the confirmation link.");
            } else {
                await signIn(client, form.get("identifier").trim(), form.get("password"));
            }
        } catch (error) {
            setError(error.message);
        } finally {
            setBusy(false);
        }
    }

    async function handleGoogle() {
        setBusy(true);
        setError("");
        try {
            const { error } = await client.auth.signInWithOAuth({
                provider: "google",
                options: { redirectTo: authCallbackUrl() },
            });
            if (error) throw error;
        } catch (error) {
            setError(error.message);
            setBusy(false);
        }
    }

    return (
        <>
            <form className="account-form" onSubmit={handleSubmit}>
                {register && (
                    <fieldset className="account-method">
                        <legend>Sign up with</legend>
                        <label><input type="radio" name="method" checked={!username} disabled={busy} onChange={() => setMethod("email")} /> Email</label>
                        <label><input type="radio" name="method" checked={username} disabled={busy} onChange={() => setMethod("username")} /> Username</label>
                    </fieldset>
                )}
                {username ? (
                    <label key="username">
                        Username
                        <input name="username" autoComplete="username" minLength={3} maxLength={24}
                            pattern="[A-Za-z0-9_]{3,24}" autoCapitalize="none" spellCheck={false} required />
                        <small>Use 3–24 letters, numbers or underscores. A username-only account has no email recovery.</small>
                    </label>
                ) : register || recovery ? (
                    <label key="email">
                        Email
                        <input name="email" type="email" autoComplete={register ? "email" : "username"} maxLength={254} required />
                    </label>
                ) : (
                    <label key="identifier">
                        Email or username
                        <input name="identifier" autoComplete="username" maxLength={254} defaultValue={createdUsername}
                            autoCapitalize="none" spellCheck={false} required />
                    </label>
                )}
                {!recovery && (
                    <label>
                        Password
                        <input name="password" type="password" autoComplete={register ? "new-password" : "current-password"}
                            minLength={register ? 8 : undefined} maxLength={register ? 72 : undefined} required />
                        {register && <small>At least 8 characters.</small>}
                    </label>
                )}
                <button disabled={busy}>{recovery ? "Send reset link" : register ? "Create account" : "Sign in"}</button>
                {status && <p role="status">{status}</p>}
                {error && <p className="account-error" role="alert">{error}</p>}
            </form>
            {google && !recovery && (
                <button type="button" className="account-secondary" disabled={busy} onClick={handleGoogle}>
                    Continue with Google
                </button>
            )}
            {!register && !recovery && <Link to="/account?mode=reset">Forgot password?</Link>}
        </>
    );
}

function AccountDetails({ account, profileError, client }) {
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    async function handleSignOut() {
        setBusy(true);
        setError("");
        try {
            const { error } = await client.auth.signOut({ scope: "local" });
            if (error) throw error;
        } catch (error) {
            setError(error.message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <>
            <h1>Your account</h1>
            {account ? (
                <dl className="account-details">
                    <dt>{account.username ? "Username" : "Email"}</dt>
                    <dd>{account.username || account.email}</dd>
                    {account.admin && <><dt>Role</dt><dd>Administrator</dd></>}
                </dl>
            ) : profileError ? <p className="account-error" role="alert">{profileError}</p> : <p role="status">Loading account…</p>}
            <button type="button" disabled={busy} onClick={handleSignOut}>Sign out</button>
            {error && <p className="account-error" role="alert">{error}</p>}
        </>
    );
}

export default function AccountPage() {
    const { client, google, session, account, connectionError, profileError } = useAccount();
    const [params, setParams] = useSearchParams();
    const [createdUsername, setCreatedUsername] = useState("");
    const mode = params.get("mode");
    const login = mode !== "register" && mode !== "reset";

    return (
        <>
            <Header />
            <main className="account-card">
                {connectionError ? (
                    <>
                        <h1>Account</h1>
                        <p className="account-error" role="alert">{connectionError}</p>
                        <button type="button" onClick={() => window.location.reload()}>Try again</button>
                    </>
                ) : session === undefined ? (
                    <p role="status">Loading account…</p>
                ) : session ? (
                    <AccountDetails account={account} profileError={profileError} client={client} />
                ) : (
                    <>
                        <h1>{login ? "Sign in" : mode === "register" ? "Create an account" : "Reset your password"}</h1>
                        <div className="account-links">
                            {!login && <Link to="/account">Sign in</Link>}
                            {mode !== "register" && <Link to="/account?mode=register">Create an account</Link>}
                        </div>
                        {login && createdUsername && <p role="status">Account <strong>{createdUsername}</strong> created. Sign in with your username.</p>}
                        <CredentialsForm key={mode ?? "login"} mode={mode} client={client} google={google} createdUsername={createdUsername} onLogin={value => {
                            setCreatedUsername(value);
                            setParams({}, { replace: true });
                        }} />
                    </>
                )}
            </main>
        </>
    );
}
