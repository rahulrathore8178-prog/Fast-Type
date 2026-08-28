import { useState, useRef, useLayoutEffect } from "react";
import gsap from "gsap";
import axios from "axios";
import { useNavigate } from "react-router-dom";

// --- Icons -----------------------------------------------------------

function CloseIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
    );
}

function EyeIcon() {
    return (
        <svg width="17" height="17" viewBox="0 0 20 20" fill="none">
            <path d="M1 10s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6Z" stroke="currentColor" strokeWidth="1.4" />
            <circle cx="10" cy="10" r="2.6" stroke="currentColor" strokeWidth="1.4" />
        </svg>
    );
}

function EyeOffIcon() {
    return (
        <svg width="17" height="17" viewBox="0 0 20 20" fill="none">
            <path d="M2.5 2.5l15 15M8.3 8.4a2.6 2.6 0 0 0 3.3 3.3M6.2 5.1C3.4 6.4 1 10 1 10s3.5 6 9 6c1.5 0 2.9-.4 4-1M13.5 5.3C15.7 6.5 17 8.6 17 8.6s-3.5 6-9 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
    );
}

function SpinnerIcon() {
    return (
        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
            <path className="opacity-90" d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
    );
}

function GoogleIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 18 18">
            <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.9c1.7-1.56 2.7-3.87 2.7-6.62Z" />
            <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.9-2.26c-.8.54-1.84.86-3.06.86-2.35 0-4.34-1.59-5.05-3.72H.94v2.33A9 9 0 0 0 9 18Z" />
            <path fill="#FBBC05" d="M3.95 10.7a5.4 5.4 0 0 1 0-3.4V4.97H.94a9 9 0 0 0 0 8.06l3.01-2.33Z" />
            <path fill="#EA4335" d="M9 3.58c1.32 0 2.51.46 3.44 1.35l2.58-2.58C13.46.9 11.43 0 9 0A9 9 0 0 0 .94 4.97L3.95 7.3C4.66 5.17 6.65 3.58 9 3.58Z" />
        </svg>
    );
}

// Keyboard mark — nods to the typing-speed game rather than a generic logo
function KeyboardMark() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <rect x="2" y="6" width="20" height="13" rx="2.5" stroke="#7C97FF" strokeWidth="1.5" />
            {[5, 8.4, 11.8, 15.2, 18.6].map((x) => (
                <rect key={`t-${x}`} x={x} y="9" width="1.8" height="1.8" rx="0.4" fill="#5B7FFF" />
            ))}
            {[5, 8.4, 11.8, 15.2, 18.6].map((x) => (
                <rect key={`m-${x}`} x={x} y="12.4" width="1.8" height="1.8" rx="0.4" fill="#5B7FFF" opacity="0.75" />
            ))}
            <rect x="7.4" y="15.8" width="9.2" height="1.8" rx="0.9" fill="#5B7FFF" opacity="0.9" />
        </svg>
    );
}

// --- API client --------------------------------------------------------
// Kept outside the component so it's created once, not re-created on every
// render (your previous version rebuilt this — and re-registered the
// interceptor — on every single render).

const apiurl = import.meta.env.VITE_RENDERER_URL || import.meta.env.VITE_API_URL;
console.log("API URL:", apiurl);
console.log("VITE_API_URL:", import.meta.env.VITE_API_URL);
console.log("RENDERER_URL:", import.meta.env.VITE_RENDERER_URL);

const client = axios.create({
    baseURL: apiurl,
    headers: { "Content-Type": "application/json" },
});

client.interceptors.request.use((config) => {
    const token = localStorage.getItem("accessToken");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// --- GraphQL calls -------------------------------------------------------

// --- Component ---------------------------------------------------------

export default function Login({ onLogin, onClose }) {
    const [isSignup, setIsSignup] = useState(false);

    // Login mode uses this as "email" (your backend only accepts email).
    // Signup mode uses this as the real email address.
    const [emailOrUsername, setEmailOrUsername] = useState("");
    // Only used in signup mode — separate from the email field above.
    const [signupUsername, setSignupUsername] = useState("");
    const [password, setPassword] = useState("");

    const [showPassword, setShowPassword] = useState(false);
    const [focusedField, setFocusedField] = useState(null);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const cardRef = useRef(null);
    const errorRef = useRef(null);

    // GSAP entrance sequence — card rises + fades, form fields stagger in
    useLayoutEffect(() => {
        const ctx = gsap.context(() => {
            const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
            tl.from(cardRef.current, { opacity: 0, y: 22, duration: 0.55 }).from(
                cardRef.current.querySelectorAll("[data-stagger]"),
                { opacity: 0, y: 10, duration: 0.4, stagger: 0.06 },
                "-=0.25"
            );
        }, cardRef);
        return () => ctx.revert();
    }, []);

    // Shake the error banner whenever a new error arrives
    useLayoutEffect(() => {
        if (errorMsg && errorRef.current) {
            gsap.fromTo(
                errorRef.current,
                { x: 0 },
                {
                    keyframes: { x: [-1, 2, -3, 3, -3, 3, -1, 1, 0] },
                    duration: 0.4,
                    ease: "power1.inOut",
                }
            );
        }
    }, [errorMsg]);

    // Single source of truth for both signup and login — no more duplicate
    // "stray" buttons racing against the form's own submit handler.
    async function handleSubmit(event) {
        event.preventDefault();
        setErrorMsg("");
        setLoading(true);

        try {
            const result = isSignup
                ? await apiSignup(emailOrUsername, signupUsername, password)
                : await apiLogin(emailOrUsername, password);

            // onLogin(result.user);
            console.log("Login successful:", result);
        } catch (err) {
            setErrorMsg(err.message || "Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    function handleGoogleLogin() {
        // Wire this up to your backend's OAuth flow once it exists.
        // Left as a no-op placeholder so the button doesn't silently fail.
        setErrorMsg("Google sign-in isn't wired up yet.");
    }

    function handleForgotPassword() {
        if (!emailOrUsername) {
            setErrorMsg("Enter your email above first, then tap Forgot password.");
            return;
        }
        // Wire this up to a resetPassword mutation on your server once it exists.
        setErrorMsg("Password reset isn't wired up yet.");
    }

    function toggleMode() {
        setIsSignup((v) => !v);
        setErrorMsg("");
        setPassword("");
        setSignupUsername("");
    }

    const emailShrink = focusedField === "email" || emailOrUsername.length > 0;
    const usernameShrink = focusedField === "username" || signupUsername.length > 0;
    const passwordShrink = focusedField === "password" || password.length > 0;
    const googleEnabled = true;
    const navigate = useNavigate();
    async function apiSignup(email, username, password) {
        console.log("apiSignup called with:", { email, username, password });
        const SIGNUP_MUTATION = `
        mutation SignUp($email: String!, $username: String!, $password: String!) {
            signUp(email: $email, username: $username, password: $password) {
                accessToken
                refreshToken
                user {
                    id
                    username
                }
            }
        }
    `;

        const { data } = await client.post("/graphql", {
            query: SIGNUP_MUTATION,
            variables: { email, username, password },
        });

        if (data.errors) throw new Error(data.errors[0].message);

        localStorage.setItem("accessToken", data.data.signUp.accessToken);
        localStorage.setItem("refreshToken", data.data.signUp.refreshToken);
        navigate("/dashboard"); // Navigate to the dashboard after successful signup
        return data.data.signUp;
    }

    async function apiLogin(email, password) {
        const LOGIN_MUTATION = `
        mutation Login($email: String!, $password: String!) {
            login(email: $email, password: $password) {
                accessToken
                refreshToken
                user {
                    id
                    username
                }
            }
        }
    `;

        const { data } = await client.post("/graphql", {
            query: LOGIN_MUTATION,
            variables: { email, password }, // must match $email — not emailOrUsername
        });

        if (data.errors) throw new Error(data.errors[0].message);

        localStorage.setItem("accessToken", data.data.login.accessToken);
        localStorage.setItem("refreshToken", data.data.login.refreshToken);
        navigate("./dashboard");
        return data.data.login;
    }

    return (
        <div className="font-body relative min-h-screen overflow-hidden bg-[#0A0D12] px-4 py-10 sm:px-6 sm:py-12 flex items-center justify-center">
            <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap');
        .font-display { font-family: 'Space Grotesk', ui-sans-serif, system-ui, sans-serif; }
        .font-body { font-family: 'Inter', ui-sans-serif, system-ui, sans-serif; }

        @keyframes ambientBreathe { 0%, 100% { opacity: .35; transform: scale(1); } 50% { opacity: .55; transform: scale(1.06); } }
        .ambient-glow { animation: ambientBreathe 7s ease-in-out infinite; }

        @media (prefers-reduced-motion: reduce) {
          .ambient-glow { animation: none !important; }
        }
      `}</style>

            {/* Ambient background glow */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div
                    className="ambient-glow absolute -top-32 -left-24 h-96 w-80 rounded-full blur-3xl"
                    style={{ background: "radial-gradient(circle, rgba(91,127,255,0.35), transparent 70%)" }}
                />
                <div
                    className="absolute -bottom-40 -right-24 h-96 w-96 rounded-full opacity-30 blur-3xl"
                    style={{ background: "radial-gradient(circle, rgba(91,127,255,0.25), transparent 70%)" }}
                />
            </div>

            <div
                ref={cardRef}
                className="relative w-full max-w-[420px] rounded-2xl border border-white/[0.06] bg-[#12161D]/90 p-6 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-8"
            >
                {/* Top row: close + sign up/login toggle */}
                <div data-stagger className="mb-7 flex items-center justify-between">
                    <button
                        onClick={() => onClose && onClose()}
                        aria-label="Close"
                        className="flex h-8 w-8 items-center justify-center rounded-full text-[#8891A0] transition-colors hover:bg-white/5 hover:text-[#E7EAEF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B7FFF]/50"
                    >
                        <CloseIcon />
                    </button>
                    <button
                        type="button"
                        onClick={toggleMode}
                        className="rounded-full border border-white/10 px-3.5 py-1.5 text-[11px] font-semibold tracking-wide text-[#8891A0] transition-colors hover:border-white/20 hover:text-[#E7EAEF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B7FFF]/50"
                    >
                        {isSignup ? "LOG IN" : "SIGN UP"}
                    </button>
                </div>

                {/* Wordmark + keyboard mark */}
                <div data-stagger className="mb-7 flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#151B24] ring-1 ring-white/5">
                        <KeyboardMark />
                    </div>
                    <h1 className="font-display font-semibold tracking-tight text-[#E7EAEF]">
                        {isSignup ? "Join the race" : "Welcome back"}
                    </h1>
                </div>

                {/* Error */}
                {errorMsg && (
                    <div
                        ref={errorRef}
                        role="alert"
                        className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-500/20 bg-red-500/[0.08] px-3.5 py-2.5 text-[13px] font-medium leading-snug text-[#F2939A]"
                    >
                        <svg className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" viewBox="0 0 16 16" fill="none">
                            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.4" />
                            <path d="M8 4.8v3.6M8 11.2h.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                        </svg>
                        <span>{errorMsg}</span>
                    </div>
                )}

                {/* Form */}
                <form className="flex w-full flex-col gap-4" onSubmit={handleSubmit}>
                    {/* Email (signup) / Email or username (login) — floating label */}
                    <div data-stagger className="relative">
                        <input
                            id="emailOrUsername"
                            type="text"
                            value={emailOrUsername}
                            onChange={(e) => setEmailOrUsername(e.target.value)}
                            onFocus={() => setFocusedField("email")}
                            onBlur={() => setFocusedField(null)}
                            required
                            className="peer w-full rounded-xl border border-white/10 bg-[#0D1117] px-4 pb-2 pt-5 text-[15px] font-medium text-[#E7EAEF] outline-none transition-colors focus:border-[#5B7FFF]/60 focus:ring-2 focus:ring-[#5B7FFF]/15"
                        />
                        <label
                            htmlFor="emailOrUsername"
                            className={`pointer-events-none absolute left-4 font-medium transition-all duration-150 ${focusedField === "email" ? "text-[#7C97FF]" : "text-[#5B6472]"
                                } ${emailShrink ? "top-3.5 text-[11px]" : "top-1/2 -translate-y-1/2 text-[15px]"}`}
                        >
                            {isSignup ? "Email" : "Email or username"}
                        </label>
                    </div>

                    {/* Username — signup only */}
                    {isSignup && (
                        <div data-stagger className="relative">
                            <input
                                id="signupUsername"
                                type="text"
                                value={signupUsername}
                                onChange={(e) => setSignupUsername(e.target.value)}
                                onFocus={() => setFocusedField("username")}
                                onBlur={() => setFocusedField(null)}
                                required
                                minLength={3}
                                className="peer w-full rounded-xl border border-white/10 bg-[#0D1117] px-4 pb-2 pt-5 text-[15px] font-medium text-[#E7EAEF] outline-none transition-colors focus:border-[#5B7FFF]/60 focus:ring-2 focus:ring-[#5B7FFF]/15"
                            />
                            <label
                                htmlFor="signupUsername"
                                className={`pointer-events-none absolute left-4 font-medium transition-all duration-150 ${focusedField === "username" ? "text-[#7C97FF]" : "text-[#5B6472]"
                                    } ${usernameShrink ? "top-3.5 text-[11px]" : "top-1/2 -translate-y-1/2 text-[15px]"}`}
                            >
                                Username
                            </label>
                        </div>
                    )}

                    {/* Password — floating label + show/hide toggle */}
                    <div data-stagger className="relative">
                        <input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            onFocus={() => setFocusedField("password")}
                            onBlur={() => setFocusedField(null)}
                            required
                            className="peer w-full rounded-xl border border-white/10 bg-[#0D1117] px-4 pb-2 pt-5 pr-11 text-[15px] font-medium text-[#E7EAEF] outline-none transition-colors focus:border-[#5B7FFF]/60 focus:ring-2 focus:ring-[#5B7FFF]/15"
                        />
                        <label
                            htmlFor="password"
                            className={`pointer-events-none absolute left-4 font-medium transition-all duration-150 ${focusedField === "password" ? "text-[#7C97FF]" : "text-[#5B6472]"
                                } ${passwordShrink ? "top-3.5 text-[11px]" : "top-1/2 -translate-y-1/2 text-[15px]"}`}
                        >
                            Password
                        </label>
                        <button
                            type="button"
                            tabIndex={-1}
                            onClick={() => setShowPassword((s) => !s)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#5B6472] transition-colors hover:text-[#8891A0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B7FFF]/50"
                        >
                            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                        </button>
                    </div>

                    {!isSignup && (
                        <div data-stagger className="-mt-1.5 flex justify-end">
                            <button
                                className="text-[12.5px] font-semibold text-[#5B7FFF] transition-colors hover:text-[#7C97FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B7FFF]/50 rounded"
                                type="button"
                                tabIndex={-1}
                                onClick={handleForgotPassword}
                            >
                                Forgot password?
                            </button>
                        </div>
                    )}

                    {/* Single submit button — this is the ONLY thing that triggers
                        signup/login. There are no other buttons calling apiLogin/apiSignup
                        directly, so there's no risk of a double-submit race. */}
                    <button
                        data-stagger
                        className="group relative mt-1 flex h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#5B7FFF] text-[14.5px] font-semibold text-white transition-all hover:bg-[#6C8CFF] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B7FFF]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12161D]"
                        type="submit"
                        disabled={loading}
                    >
                        {loading && <SpinnerIcon />}
                        {loading ? (isSignup ? "Creating account…" : "Logging in…") : isSignup ? "Sign up" : "Log in"}
                    </button>
                </form>

                {/* Separator */}
                <div data-stagger className="my-6 flex w-full items-center">
                    <div className="flex-1 border-t border-white/10" />
                    <span className="mx-3 text-[11px] font-medium uppercase tracking-wider text-[#5B6472]">or continue with</span>
                    <div className="flex-1 border-t border-white/10" />
                </div>

                {/* Social login */}
                <div data-stagger className="flex w-full gap-4">
                    <button
                        type="button"
                        onClick={() => {
                            if (googleEnabled) handleGoogleLogin();
                        }}
                        disabled={!googleEnabled}
                        className={`flex h-[46px] flex-1 items-center justify-center gap-2.5 rounded-xl border text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B7FFF]/50 ${googleEnabled
                                ? "border-white/10 bg-[#0D1117] text-[#E7EAEF] hover:border-white/20 hover:bg-[#151B24]"
                                : "cursor-not-allowed border-white/5 bg-[#0D1117]/60 text-[#5B6472]"
                            }`}
                    >
                        <GoogleIcon />
                        Continue with Google
                    </button>
                </div>

                {/* Terms */}
                <p data-stagger className="mb-2 mt-6 text-center text-[12px] font-medium leading-5 text-[#5B6472]">
                    By signing in, you agree to our{" "}
                    <span className="text-[#8891A0] underline decoration-white/20 underline-offset-2">Terms</span> and{" "}
                    <span className="text-[#8891A0] underline decoration-white/20 underline-offset-2">Privacy Policy</span>.
                </p>
            </div>
        </div>
    );
}