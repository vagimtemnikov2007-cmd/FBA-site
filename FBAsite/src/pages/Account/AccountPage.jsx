import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Header from "../../components/Header/Header.jsx";
import { useAccount } from "../../auth/account-context.js";
import { authCallbackUrl, signIn, signUp } from "../../service/accounts.js";
import { readNewPassword } from "../../auth/password.js";
import AccountSubmissions from "./AccountSubmissions.jsx";
import TurnstileChallenge from "./TurnstileChallenge.jsx";
import "./Account.css";

function readEmail(form) {
    const email = form.get("email").trim().toLowerCase();
    if (email.endsWith("@users.fba.invalid")) throw new Error("Enter a real email address.");
    return email;
}

function UsernameField() {
    return (
        <label>
            Username
            <input name="username" autoComplete="username" minLength={3} maxLength={24}
                pattern="[A-Za-z0-9_]{3,24}" autoCapitalize="none" spellCheck={false} required />
            <small>Use 3–24 letters, numbers or underscores.</small>
        </label>
    );
}

function CredentialsForm({ mode, client, google, turnstileSiteKey }) {
    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState("");
    const [error, setError] = useState("");
    const [captchaToken, setCaptchaToken] = useState(null);
    const [captchaAttempt, setCaptchaAttempt] = useState(0);
    const register = mode === "register";
    const recovery = mode === "reset";
    const needsCaptcha = Boolean(turnstileSiteKey && !captchaToken);

    async function handleSubmit(event) {
        event.preventDefault();
        if (busy || needsCaptcha) return;
        const form = new FormData(event.currentTarget);
        const verifiedToken = captchaToken ?? undefined;
        setBusy(true);
        setError("");
        setStatus("");
        try {
            if (recovery) {
                const { error } = await client.auth.resetPasswordForEmail(readEmail(form), {
                    redirectTo: authCallbackUrl(), captchaToken: verifiedToken,
                });
                if (error) throw error;
                setStatus("If an account uses that email, you’ll receive a reset link.");
            } else if (register) {
                const data = await signUp(client, {
                    username: form.get("username").trim().toLowerCase(),
                    email: readEmail(form),
                    password: readNewPassword(form),
                    captchaToken: verifiedToken,
                });
                if (!data.session) setStatus("Check your inbox for the confirmation link.");
            } else {
                await signIn(client, form.get("identifier").trim(), form.get("password"), verifiedToken);
            }
        } catch (error) {
            setError(error.message);
        } finally {
            setBusy(false);
            if (turnstileSiteKey) {
                setCaptchaToken(null);
                setCaptchaAttempt(value => value + 1);
            }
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
                {register && <UsernameField />}
                {register || recovery ? (
                    <label key="email">
                        Email
                        <input name="email" type="email" autoComplete={register ? "email" : "username"} maxLength={254} required />
                    </label>
                ) : (
                    <label key="identifier">
                        Email or username
                        <input name="identifier" autoComplete="username" maxLength={254}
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
                {turnstileSiteKey && (
                    <TurnstileChallenge key={captchaAttempt} siteKey={turnstileSiteKey} onToken={setCaptchaToken} />
                )}
                <button disabled={busy || needsCaptcha}>{recovery ? "Send reset link" : register ? "Create account" : "Sign in"}</button>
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

function UsernameSetup({ chooseUsername }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event) {
        event.preventDefault();
        if (busy) return;
        const username = new FormData(event.currentTarget).get("username");
        setBusy(true);
        setError("");
        try {
            await chooseUsername(username);
        } catch (error) {
            setError(error.message);
            setBusy(false);
        }
    }

    return (
        <form className="account-form" onSubmit={handleSubmit}>
            <h2>Choose a username</h2>
            <UsernameField />
            <button disabled={busy}>{busy ? "Saving…" : "Save username"}</button>
            {error && <p className="account-error" role="alert">{error}</p>}
        </form>
    );
}

function AccountDetails({ account, profileError, client, token, chooseUsername }) {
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
                    {account.username && <><dt>Username</dt><dd>{account.username}</dd></>}
                    {account.email && <><dt>Email</dt><dd>{account.email}</dd></>}
                    {account.admin && <><dt>Role</dt><dd>Administrator</dd></>}
                </dl>
            ) : profileError ? <p className="account-error" role="alert">{profileError}</p> : <p role="status">Loading account…</p>}
            {account && !account.username && <UsernameSetup chooseUsername={chooseUsername} />}
            <button type="button" disabled={busy} onClick={handleSignOut}>Sign out</button>
            {error && <p className="account-error" role="alert">{error}</p>}
            {account && <AccountSubmissions key={account.id} token={token} />}
        </>
    );
}

export default function AccountPage() {
    const { client, google, turnstileSiteKey, session, account, connectionError, profileError, chooseUsername } = useAccount();
    const [params] = useSearchParams();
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
                    <AccountDetails account={account} profileError={profileError} client={client} token={session.access_token} chooseUsername={chooseUsername} />
                ) : (
                    <>
                        <h1>{login ? "Sign in" : mode === "register" ? "Create an account" : "Reset your password"}</h1>
                        <div className="account-links">
                            {!login && <Link to="/account">Sign in</Link>}
                            {mode !== "register" && <Link to="/account?mode=register">Create an account</Link>}
                        </div>
                        <CredentialsForm key={mode ?? "login"} mode={mode} client={client} google={google} turnstileSiteKey={turnstileSiteKey} />
                    </>
                )}
            </main>
        </>
    );
}
