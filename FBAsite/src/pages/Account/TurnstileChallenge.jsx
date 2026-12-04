import { useEffect, useRef, useState } from "react";

let scriptRequest;

function loadTurnstile() {
    if (window.turnstile?.render) return Promise.resolve(window.turnstile);

    scriptRequest ??= new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.addEventListener("load", () => {
            if (window.turnstile?.render) {
                resolve(window.turnstile);
            } else {
                script.remove();
                reject(new Error("The CAPTCHA service did not load."));
            }
        }, { once: true });
        script.addEventListener("error", () => {
            script.remove();
            reject(new Error("Could not load CAPTCHA. Check your connection and try again."));
        }, { once: true });
        document.head.append(script);
    }).catch(error => {
        scriptRequest = undefined;
        throw error;
    });

    return scriptRequest;
}

export default function TurnstileChallenge({ siteKey, onToken }) {
    const ref = useRef(null);
    const [error, setError] = useState("");
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let active = true;
        let widget;
        let turnstile;

        loadTurnstile().then(api => {
            if (!active) return;
            turnstile = api;
            widget = api.render(ref.current, {
                sitekey: siteKey,
                theme: "auto",
                size: window.matchMedia("(max-width: 370px)").matches ? "compact" : "flexible",
                callback: token => {
                    if (!active) return;
                    setError("");
                    onToken(token);
                },
                "expired-callback": () => { if (active) onToken(null); },
                "error-callback": () => {
                    if (active) {
                        onToken(null);
                        setError("CAPTCHA could not be completed.");
                    }
                    return true;
                },
            });
        }).catch(error => {
            if (active) setError(error.message);
        });

        return () => {
            active = false;
            if (widget !== undefined) turnstile.remove(widget);
        };
    }, [siteKey, onToken, attempt]);

    return (
        <div className="account-captcha">
            <div ref={ref} />
            {error && (
                <>
                    <p className="account-error" role="alert">{error}</p>
                    <button type="button" className="account-secondary" onClick={() => {
                        setError("");
                        onToken(null);
                        setAttempt(value => value + 1);
                    }}>Retry CAPTCHA</button>
                </>
            )}
        </div>
    );
}
