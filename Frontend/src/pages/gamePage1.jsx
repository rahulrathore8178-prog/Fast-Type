import React, { useState, useEffect, useRef, useCallback } from "react";
import gsap from "gsap";
import {
    Shield,
    Crown,
    Flame,
    Settings,
    Target,
    Trophy,
    Pause,
    Play,
    Flag,
    Monitor,
    BarChart3,
    Volume2,
    VolumeX,
    Gem,
    RotateCcw,
} from "lucide-react";
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    ResponsiveContainer,
    CartesianGrid,
} from "recharts";
/* ------------------------------------------------------------------ */
/*  Theme tokens                                                       */
/* ------------------------------------------------------------------ */

const THEMES = {
    dark: {
        pageBg: "#000000",
        cardBg: "rgba(255,255,255,0.035)",
        cardBorder: "rgba(255,255,255,0.09)",
        innerBg: "rgba(255,255,255,0.02)",
        trackBg: "rgba(255,255,255,0.08)",
        textPrimary: "#ffffff",
        textSecondary: "rgba(255,255,255,0.55)",
        textMuted: "rgba(255,255,255,0.38)",
        textFaint: "rgba(255,255,255,0.25)",
    },
    light: {
        pageBg: "#ffffff",
        cardBg: "rgba(0,0,0,0.025)",
        cardBorder: "rgba(0,0,0,0.10)",
        innerBg: "rgba(0,0,0,0.02)",
        trackBg: "rgba(0,0,0,0.08)",
        textPrimary: "#0a0a0f",
        textSecondary: "rgba(10,10,15,0.6)",
        textMuted: "rgba(10,10,15,0.42)",
        textFaint: "rgba(10,10,15,0.3)",
    },
};

/* Accent palette stays constant across both themes */
const ACCENT = {
    purple: "#8b5cf6",
    purpleDeep: "#7c3aed",
    indigo: "#6366f1",
    cyan: "#22d3ee",
    blue: "#38bdf8",
    green: "#22c55e",
    greenText: "#4ade80",
    red: "#f43f5e",
    redText: "#fb7185",
    orange: "#f97316",
    amber: "#f59e0b",
    gold: "#fbbf24",
};

/* ------------------------------------------------------------------ */
/*  Small reusable primitives                                          */
/* ------------------------------------------------------------------ */

const Bar = ({ value, from, to, track, height = 6 }) => (
    <div
        className="w-full rounded-full overflow-hidden"
        style={{ height, background: track }}
    >
        <div
            className="h-full rounded-full transition-all duration-500"
            style={{
                width: `${Math.min(100, Math.max(0, value))}%`,
                background: `linear-gradient(90deg, ${from}, ${to})`,
            }}
        />
    </div>
);

const Card = ({ children, t, className = "", style = {} }) => (
    <div
        className={`reveal rounded-2xl border ${className}`}
        style={{ background: t.cardBg, borderColor: t.cardBorder, ...style }}
    >
        {children}
    </div>
);

/* ------------------------------------------------------------------ */
/*  Performance chart data                                             */
/* ------------------------------------------------------------------ */

const CHART_DATA = [
    { t: "0s", v: 8 },
    { t: "", v: 20 },
    { t: "15s", v: 16 },
    { t: "", v: 32 },
    { t: "30s", v: 40 },
    { t: "", v: 34 },
    { t: "", v: 50 },
    { t: "45s", v: 58 },
    { t: "", v: 74 },
    { t: "", v: 68 },
    { t: "", v: 83 },
    { t: "", v: 79 },
    { t: "60s", v: 93 },
];

const CustomDot = (props) => {
    const { cx, cy, index } = props;
    if (index === 7) {
        return (
            <circle cx={cx} cy={cy} r={4.5} fill={ACCENT.blue} stroke="#fff" strokeWidth={1.5} />
        );
    }
    if (index === 12) {
        return (
            <circle cx={cx} cy={cy} r={5.5} fill={ACCENT.purple} stroke="#fff" strokeWidth={1.5} />
        );
    }
    return null;
};

/* ------------------------------------------------------------------ */
/*  Timer ring geometry                                                 */
/*  The ring's SVG uses a 0 0 120 120 viewBox but is rendered inside    */
/*  a 160x160 (w-40 h-40) box, so the moving dot must be positioned     */
/*  in that same 160x160 pixel space (not the raw viewBox units) or     */
/*  it drifts out of sync with the stroke arc.                          */
/* ------------------------------------------------------------------ */
const RING_VIEWBOX = 120;
const RING_PX_SIZE = 160; // matches Tailwind's w-40 / h-40 (10rem)
const RING_RADIUS_VB = 54; // radius in viewBox units
const RING_SCALE = RING_PX_SIZE / RING_VIEWBOX;
const RING_PX_CENTER = RING_PX_SIZE / 2;
const RING_RADIUS_PX = RING_RADIUS_VB * RING_SCALE;

const INITIAL_SECONDS = 60;

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */

function GamePage1() {
    const [theme, setTheme] = useState("dark");
    const t = THEMES[theme];

    const [isPaused, setIsPaused] = useState(false);
    const [isSurrendered, setIsSurrendered] = useState(false);
    const [secondsLeft, setSecondsLeft] = useState(INITIAL_SECONDS);
    const totalSeconds = 60;

    const [soundOn, setSoundOn] = useState(true);
    const [currentInput, setCurrentInput] = useState("");
    const [completedWords, setCompletedWords] = useState([]);
    const inputRef = useRef(null);

    const targetLine1 = ["The", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog."];
    const targetLine2 = ["Pack", "my", "box", "with", "five", "dozen", "liquor", "jugs."];
    const targetWords = [...targetLine1, ...targetLine2];

    const isGameOver = secondsLeft === 0 || isSurrendered;

    /* ---------------- countdown timer ---------------- */
    useEffect(() => {
        if (isPaused || isSurrendered || secondsLeft === 0) return undefined;
        const id = setInterval(() => {
            setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
        }, 1000);
        return () => clearInterval(id);
    }, [isPaused, isSurrendered, secondsLeft]);

    useEffect(() => {
        const handleEscape = (event) => {
            if (event.key === "Escape" && !isSurrendered && secondsLeft > 0) {
                setIsPaused((paused) => !paused);
            }
        };
        window.addEventListener("keydown", handleEscape);
        return () => window.removeEventListener("keydown", handleEscape);
    }, [isSurrendered, secondsLeft]);

    const fmt = (s) => {
        const m = Math.floor(s / 60);
        const sec = s % 60;
        return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
    };

    const timeFraction = secondsLeft / totalSeconds;
    const circumference = 2 * Math.PI * RING_RADIUS_VB;
    const dashOffset = circumference * (1 - timeFraction);

    /* ---------------- restart ---------------- */
    const handleRestart = useCallback(() => {
        setIsPaused(false);
        setIsSurrendered(false);
        setSecondsLeft(INITIAL_SECONDS);
        setCurrentInput("");
        setCompletedWords([]);
        // give focus back to the typing input once the ring swaps back
        requestAnimationFrame(() => inputRef.current?.focus());
    }, []);

    /* ---------------- gsap opening animation ---------------- */
    useEffect(() => {
        const ctx = gsap.context(() => {
            gsap.set(".reveal", { opacity: 0, y: 22 });
            gsap.set(".reveal-title", { opacity: 0, y: -18, scale: 0.92 });
            gsap.set(".reveal-ring", { opacity: 0, scale: 0.7 });
            gsap.set(".reveal-surrender", { opacity: 0, y: 16 });

            const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
            tl.to(".reveal-title", { opacity: 1, y: 0, scale: 1, duration: 0.7 })
                .to(".reveal-ring", { opacity: 1, scale: 1, duration: 0.8, ease: "back.out(1.6)" }, "-=0.45")
                .to(".reveal", { opacity: 1, y: 0, duration: 0.55, stagger: 0.055 }, "-=0.55")
                .to(".reveal-surrender", { opacity: 1, y: 0, duration: 0.5 }, "-=0.15");
        });
        return () => ctx.revert();
    }, []);

    const focusTyping = useCallback(() => {
        inputRef.current?.focus();
    }, []);

    const handleTypingChange = (event) => {
        const value = event.target.value;
        if (!value.endsWith(" ")) {
            setCurrentInput(value);
            return;
        }

        const typedWord = value.trim();
        if (!typedWord || completedWords.length >= targetWords.length) return;
        setCompletedWords((words) => [
            ...words,
            { value: typedWord, correct: typedWord === targetWords[words.length] },
        ]);
        setCurrentInput("");
    };

    const renderWord = (word, i, key) => {
        const result = completedWords[i];
        const isCorrect = result?.correct;
        const isError = result && !result.correct;
        let style = { color: t.textSecondary };
        let cls = "px-1.5 py-0.5 rounded-md";
        if (isCorrect) {
            style = { color: ACCENT.greenText, background: "rgba(34,197,94,0.14)" };
        } else if (isError) {
            style = { color: ACCENT.redText, background: "rgba(244,63,94,0.14)" };
        } else {
            cls = "";
        }
        return (
            <span key={key} className={cls} style={style}>
                {word}
            </span>
        );
    };

    return (
        <div
            className="min-h-screen w-full flex flex-col transition-colors duration-500"
            style={{ backgroundImage: "url('/assets/BG.png')", backgroundSize: "cover", backgroundPosition: "center", backgroundRepeat: "no-repeat" }}
        >
            {/* <style>{`
        @keyframes blinkCursor { 0%, 45% { opacity: 1; } 50%, 95% { opacity: 0; } 100% { opacity: 1; } }
        .typing-cursor { animation: blinkCursor 1.1s steps(1) infinite; }
        .octagon {
          clip-path: polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%);
        }
        .hexagon {
          clip-path: polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%);
        }
        .no-caret::selection { background: transparent; }
      `}</style> */}

            <div
                className="flex flex-col flex-1 w-full mx-auto px-6 md:px-10 py-6 md:py-8 gap-5"
                style={{ maxWidth: "1600px" }}
            >
                {/* ============================= HEADER ============================= */}
                <div className="grid grid-cols-3 items-center gap-4">
                    {/* Rank card */}
                    <div className="justify-self-start">
                        <Card t={t} className="flex items-center gap-4 p-4 w-72">
                            <div
                                className="relative w-14 h-14 shrink-0 rounded-xl flex items-center justify-center"
                                style={{
                                    background:
                                        "linear-gradient(135deg, rgba(139,92,246,0.28), rgba(99,102,241,0.06))",
                                    border: "1px solid rgba(139,92,246,0.45)",
                                    boxShadow: "0 0 22px rgba(139,92,246,0.35)",
                                }}
                            >
                                <Shield className="w-8 h-8" style={{ color: ACCENT.purple }} strokeWidth={1.5} />
                                <Crown
                                    className="w-4 h-4 absolute"
                                    style={{ color: "#ddd6fe", top: "16px" }}
                                    strokeWidth={2}
                                />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p
                                    className="text-xs tracking-widest uppercase font-medium"
                                    style={{ color: t.textMuted }}
                                >
                                    Rank
                                </p>
                                <p className="text-xl font-bold mt-0.5" style={{ color: t.textPrimary }}>
                                    Expert
                                </p>
                                <div className="mt-2">
                                    <Bar value={(2450 / 3000) * 100} from={ACCENT.indigo} to={ACCENT.purple} track={t.trackBg} />
                                </div>
                                <p className="text-xs mt-1.5" style={{ color: t.textMuted }}>
                                    2,450 / 3,000 XP
                                </p>
                            </div>
                        </Card>
                    </div>

                    {/* Title */}
                    <div className="reveal-title justify-self-center flex flex-col items-center">
                        <div className="flex items-center gap-4">
                            <span
                                className="text-2xl md:text-3xl font-bold tracking-widest"
                                style={{ color: t.textPrimary }}
                            >
                                TYPE
                            </span>
                            <div
                                className="hexagon w-12 h-12 md:w-14 md:h-14 flex items-center justify-center shrink-0"
                                style={{
                                    background: `linear-gradient(135deg, ${ACCENT.purple}, ${ACCENT.indigo})`,
                                    boxShadow: `0 0 28px rgba(139,92,246,0.55)`,
                                }}
                            >
                                <Crown className="w-6 h-6 text-white" strokeWidth={2} />
                            </div>
                            <span
                                className="text-2xl md:text-3xl font-bold tracking-widest"
                                style={{ color: t.textPrimary }}
                            >
                                MASTER
                            </span>
                        </div>
                        <p
                            className="text-xs tracking-widest uppercase mt-2 font-medium"
                            style={{ color: t.textMuted, letterSpacing: "0.25em" }}
                        >
                            Focus &middot; Speed &middot; Precision
                        </p>
                    </div>

                    {/* Streak + settings */}
                    <div className="justify-self-end flex items-center gap-4">
                        <Card t={t} className="flex items-center gap-4 p-4 w-64">
                            <div
                                className="w-12 h-12 shrink-0 rounded-full flex items-center justify-center"
                                style={{
                                    background: "linear-gradient(135deg, rgba(249,115,22,0.25), rgba(239,68,68,0.08))",
                                    border: "1px solid rgba(249,115,22,0.4)",
                                }}
                            >
                                <Flame className="w-6 h-6" style={{ color: ACCENT.orange }} strokeWidth={1.75} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-xs tracking-widest uppercase font-medium" style={{ color: t.textMuted }}>
                                    Streak
                                </p>
                                <p className="text-2xl font-bold" style={{ color: t.textPrimary }}>
                                    12
                                </p>
                                <div className="mt-2">
                                    <Bar value={38} from={ACCENT.blue} to={ACCENT.purple} track={t.trackBg} height={5} />
                                </div>
                            </div>
                        </Card>
                        <Card
                            t={t}
                            className="w-14 h-14 flex items-center justify-center cursor-pointer hover:scale-105 transition-transform"
                        >
                            <Settings className="w-5 h-5" style={{ color: t.textSecondary }} />
                        </Card>
                    </div>
                </div>

                {/* ============================= MAIN ROW ============================= */}
                <div className="flex flex-1 gap-5 min-h-0">
                    {/* -------- Left column -------- */}
                    <div className="flex flex-col gap-4 w-64 shrink-0">
                        <Card t={t} className="p-4">
                            <p className="text-xs tracking-widest uppercase font-medium" style={{ color: t.textMuted }}>
                                WPM
                            </p>
                            <div className="flex items-baseline gap-2 mt-1">
                                <span className="text-4xl font-bold" style={{ color: t.textPrimary }}>
                                    78
                                </span>
                                <span className="text-sm font-semibold" style={{ color: ACCENT.greenText }}>
                                    +8
                                </span>
                            </div>
                        </Card>

                        <Card t={t} className="p-4">
                            <p className="text-xs tracking-widest uppercase font-medium" style={{ color: t.textMuted }}>
                                Accuracy
                            </p>
                            <div className="flex items-baseline gap-2 mt-1">
                                <span className="text-4xl font-bold" style={{ color: t.textPrimary }}>
                                    96%
                                </span>
                                <span className="text-sm font-semibold" style={{ color: ACCENT.greenText }}>
                                    +3%
                                </span>
                            </div>
                        </Card>

                        <Card t={t} className="p-4">
                            <p className="text-xs tracking-widest uppercase font-medium" style={{ color: t.textMuted }}>
                                Level
                            </p>
                            <span className="text-4xl font-bold block mt-1" style={{ color: t.textPrimary }}>
                                07
                            </span>
                            <div className="mt-3">
                                <Bar value={(2450 / 3000) * 100} from={ACCENT.indigo} to={ACCENT.purple} track={t.trackBg} />
                            </div>
                            <p className="text-xs mt-1.5" style={{ color: t.textMuted }}>
                                2,450 / 3,000 XP
                            </p>
                        </Card>
                    </div>

                    {/* -------- Center column -------- */}
                    <div className="flex-1 flex flex-col items-center gap-5 min-w-0">
                        {/* Timer ring */}
                        <div className="reveal-ring relative w-40 h-40 flex items-center justify-center shrink-0">
                            <svg className="w-full h-full -rotate-90" viewBox={`0 0 ${RING_VIEWBOX} ${RING_VIEWBOX}`}>
                                <circle cx="60" cy="60" r={RING_RADIUS_VB} fill="none" stroke={t.trackBg} strokeWidth="6" />
                                <defs>
                                    <linearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                        <stop offset="0%" stopColor={ACCENT.purple} />
                                        <stop offset="100%" stopColor={ACCENT.blue} />
                                    </linearGradient>
                                </defs>
                                <circle
                                    cx="60"
                                    cy="60"
                                    r={RING_RADIUS_VB}
                                    fill="none"
                                    stroke="url(#ringGradient)"
                                    strokeWidth="6"
                                    strokeLinecap="round"
                                    strokeDasharray={circumference}
                                    strokeDashoffset={dashOffset}
                                    style={{
                                        transition: "stroke-dashoffset 0.5s linear",
                                        filter: "drop-shadow(0 0 8px rgba(139,92,246,0.6))",
                                    }}
                                />
                            </svg>

                            {isGameOver ? (
                                <button
                                    onClick={handleRestart}
                                    className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 group cursor-pointer"
                                >
                                    <div
                                        className="w-11 h-11 rounded-full flex items-center justify-center transition-transform group-hover:scale-110 group-active:scale-95"
                                        style={{
                                            background: "rgba(139,92,246,0.14)",
                                            border: `1px solid ${ACCENT.purple}`,
                                            boxShadow: "0 0 16px rgba(139,92,246,0.4)",
                                        }}
                                    >
                                        <RotateCcw
                                            className="w-5 h-5 transition-transform duration-500 group-hover:-rotate-180"
                                            style={{ color: ACCENT.purple }}
                                            strokeWidth={2}
                                        />
                                    </div>
                                    <p
                                        className="text-xs font-bold tracking-widest uppercase"
                                        style={{ color: t.textPrimary }}
                                    >
                                        Restart
                                    </p>
                                    <p className="text-[10px]" style={{ color: t.textFaint }}>
                                        {isSurrendered ? "Try again" : "Time's up"}
                                    </p>
                                </button>
                            ) : (
                                <div className="absolute inset-0 flex flex-col items-center justify-center">
                                    <p className="text-xs tracking-widest uppercase font-medium" style={{ color: t.textMuted }}>
                                        Time Left
                                    </p>
                                    <p className="text-2xl font-bold font-mono mt-1" style={{ color: t.textPrimary }}>
                                        {fmt(secondsLeft)}
                                    </p>
                                    <p className="text-xs mt-0.5" style={{ color: t.textFaint }}>
                                        / 1:00
                                    </p>
                                </div>
                            )}

                            <div
                                className="absolute w-3 h-3 rounded-full"
                                style={{
                                    background: ACCENT.cyan,
                                    boxShadow: `0 0 10px ${ACCENT.cyan}`,
                                    top: `${RING_PX_CENTER - RING_RADIUS_PX * Math.cos(2 * Math.PI * timeFraction)}px`,
                                    left: `${RING_PX_CENTER + RING_RADIUS_PX * Math.sin(2 * Math.PI * timeFraction)}px`,
                                    transform: "translate(-50%, -50%)",
                                    display: isGameOver || secondsLeft === totalSeconds ? "none" : "block",
                                }}
                            />
                        </div>

                        {/* Typing card */}
                        <Card t={t} className="reveal w-full p-6 flex flex-col gap-5" style={{ minHeight: "180px" }}>
                            <div className="font-mono text-xl md:text-2xl leading-relaxed" style={{ color: t.textSecondary }}>
                                <p>
                                    {targetLine1.map((w, i) => (
                                        <React.Fragment key={`l1-${i}`}>
                                            {renderWord(w, i, `l1-${i}`)}
                                            {i < targetLine1.length - 1 && " "}
                                        </React.Fragment>
                                    ))}
                                </p>
                                <p className="mt-1">
                                    {targetLine2.map((w, i) => (
                                        <React.Fragment key={`l2-${i}`}>
                                            {renderWord(w, targetLine1.length + i, `l2-${i}`)}
                                            {i < targetLine2.length - 1 ? " " : ""}
                                        </React.Fragment>
                                    ))}
                                    <span
                                        className="typing-cursor inline-block w-0.5 h-6 align-middle ml-1"
                                        style={{ background: ACCENT.purple }}
                                    />
                                </p>
                            </div>

                            {/* Currently typing (live input) — one word wide, centered, since only a single word is checked at a time */}
                            <div
                                onClick={focusTyping}
                                className="w-32 md:w-40 mx-auto rounded-xl px-3 py-2.5 cursor-text font-mono text-base md:text-lg"
                                style={{ background: t.innerBg, border: `1px dashed ${t.cardBorder}` }}
                            >
                                <input
                                    ref={inputRef}
                                    value={currentInput}
                                    onChange={handleTypingChange}
                                    placeholder="type..."
                                    spellCheck={false}
                                    autoComplete="off"
                                    disabled={isPaused || isSurrendered || secondsLeft === 0}
                                    className="no-caret w-full bg-transparent outline-none border-none text-center"
                                    style={{ color: t.textPrimary, caretColor: ACCENT.purple }}
                                />
                            </div>

                            <div>
                                <div className="flex items-center gap-3">
                                    <div className="flex-1">
                                        <Bar
                                            value={(completedWords.length / targetWords.length) * 100}
                                            from={ACCENT.indigo}
                                            to={ACCENT.purple}
                                            track={t.trackBg}
                                            height={6}
                                        />
                                    </div>
                                    <div
                                        className="w-3 h-3 rounded-full -ml-3 shrink-0"
                                        style={{ background: "#ffffff", boxShadow: `0 0 8px ${ACCENT.purple}` }}
                                    />
                                </div>
                                <p className="text-xs text-right mt-2 tracking-wide" style={{ color: t.textMuted }}>
                                    {completedWords.length} / {targetWords.length} WORDS
                                </p>
                            </div>
                        </Card>

                        {/* Bottom action row */}
                        <div className="reveal w-full flex items-center justify-between gap-4">
                            <Card t={t} className="p-4 w-64 flex items-center gap-3">
                                <Target className="w-6 h-6 shrink-0" style={{ color: ACCENT.purple }} strokeWidth={1.75} />
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold" style={{ color: t.textPrimary }}>
                                        Daily Challenge
                                    </p>
                                    <p className="text-xs mt-0.5" style={{ color: t.textMuted }}>
                                        Complete to get 2x XP
                                    </p>
                                    <div className="mt-2">
                                        <Bar value={33} from={ACCENT.indigo} to={ACCENT.purple} track={t.trackBg} height={4} />
                                    </div>
                                    <p className="text-xs mt-1" style={{ color: t.textFaint }}>
                                        1 / 3
                                    </p>
                                </div>
                            </Card>

                            <button
                                onClick={() => setIsPaused((p) => !p)}
                                disabled={isSurrendered || secondsLeft === 0}
                                className="shrink-0 flex flex-col items-center gap-2 group"
                            >
                                <div
                                    className="octagon w-20 h-20 flex items-center justify-center transition-transform group-hover:scale-105"
                                    style={{
                                        background: "rgba(139,92,246,0.12)",
                                        border: `2px solid ${ACCENT.purple}`,
                                        boxShadow: "0 0 26px rgba(139,92,246,0.45)",
                                    }}
                                >
                                    {isPaused ? (
                                        <Play className="w-8 h-8 ml-1" style={{ color: ACCENT.purple }} fill={ACCENT.purple} />
                                    ) : (
                                        <Pause className="w-8 h-8" style={{ color: ACCENT.purple }} fill={ACCENT.purple} />
                                    )}
                                </div>
                                <p className="text-xs font-bold tracking-widest uppercase" style={{ color: t.textSecondary }}>
                                    {isPaused ? "Resume" : "Pause"}
                                </p>
                                <span
                                    className="text-xs px-2 py-0.5 rounded border"
                                    style={{ color: t.textFaint, borderColor: t.cardBorder }}
                                >
                                    ESC
                                </span>
                            </button>

                            <Card t={t} className="p-4 w-64 flex items-center gap-3">
                                <Trophy className="w-6 h-6 shrink-0" style={{ color: ACCENT.gold }} strokeWidth={1.75} />
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold" style={{ color: t.textPrimary }}>
                                        XP Boost
                                    </p>
                                    <p className="text-xs mt-0.5" style={{ color: t.textMuted }}>
                                        Use XP Boost
                                    </p>
                                    <div className="flex items-center gap-1.5 mt-2">
                                        <Gem className="w-3.5 h-3.5" style={{ color: ACCENT.purple }} />
                                        <span className="text-sm font-semibold" style={{ color: t.textPrimary }}>
                                            0
                                        </span>
                                    </div>
                                </div>
                            </Card>
                        </div>

                        {/* Surrender */}
                        <button
                            onClick={() => {
                                setIsSurrendered(true);
                                setIsPaused(false);
                            }}
                            disabled={isSurrendered || secondsLeft === 0}
                            className="reveal-surrender w-full rounded-2xl py-4 flex flex-col items-center gap-1 transition-transform hover:scale-105"
                            style={{
                                background: "rgba(244,63,94,0.08)",
                                border: `1px solid rgba(244,63,94,0.35)`,
                            }}
                        >
                            <span className="flex items-center gap-2 text-sm font-bold tracking-wide" style={{ color: ACCENT.redText }}>
                                <Flag className="w-4 h-4" style={{ color: ACCENT.redText }} />
                                {isSurrendered ? "CHALLENGE SURRENDERED" : "SURRENDER"}
                            </span>
                            <span className="text-xs" style={{ color: t.textMuted }}>
                                {isSurrendered ? "Typing is disabled" : "Give up this challenge"}
                            </span>
                        </button>
                    </div>

                    {/* -------- Right column -------- */}
                    <div className="flex flex-col gap-4 w-64 shrink-0">
                        <Card t={t} className="p-4">
                            <p className="text-xs tracking-widest uppercase font-medium" style={{ color: t.textMuted }}>
                                Performance
                            </p>
                            <div className="mt-2" style={{ width: "100%", height: 150 }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={CHART_DATA} margin={{ top: 6, right: 4, bottom: 0, left: -18 }}>
                                        <defs>
                                            <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
                                                <stop offset="0%" stopColor={ACCENT.purple} />
                                                <stop offset="100%" stopColor={ACCENT.blue} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid vertical={false} stroke={t.trackBg} strokeDasharray="3 3" />
                                        <XAxis
                                            dataKey="t"
                                            tick={{ fill: t.textFaint, fontSize: 9 }}
                                            axisLine={{ stroke: t.trackBg }}
                                            tickLine={false}
                                            interval={0}
                                        />
                                        <YAxis
                                            domain={[0, 100]}
                                            ticks={[0, 25, 50, 75, 100]}
                                            tick={{ fill: t.textFaint, fontSize: 9 }}
                                            axisLine={false}
                                            tickLine={false}
                                            width={26}
                                        />
                                        <Line
                                            type="monotone"
                                            dataKey="v"
                                            stroke="url(#lineGradient)"
                                            strokeWidth={2.5}
                                            dot={<CustomDot />}
                                            isAnimationActive={false}
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </Card>

                        <Card t={t} className="p-4 flex items-center">
                            <div className="flex-1 text-center">
                                <p className="text-xs tracking-widest uppercase font-medium" style={{ color: t.textMuted }}>
                                    Avg WPM
                                </p>
                                <p className="text-2xl font-bold mt-1" style={{ color: t.textPrimary }}>
                                    75
                                </p>
                            </div>
                            <div className="w-px h-10 shrink-0" style={{ background: t.cardBorder }} />
                            <div className="flex-1 text-center">
                                <p className="text-xs tracking-widest uppercase font-medium" style={{ color: t.textMuted }}>
                                    Best WPM
                                </p>
                                <p className="text-2xl font-bold mt-1" style={{ color: t.textPrimary }}>
                                    92
                                </p>
                            </div>
                        </Card>

                        <Card t={t} className="p-4 flex items-center gap-3">
                            <Crown className="w-6 h-6 shrink-0" style={{ color: ACCENT.gold }} strokeWidth={1.75} />
                            <div className="flex-1 min-w-0">
                                <p className="text-xs tracking-widest uppercase font-medium" style={{ color: t.textMuted }}>
                                    Global Rank
                                </p>
                                <p className="text-lg font-bold" style={{ color: t.textPrimary }}>
                                    Top 1%
                                </p>
                                <p className="text-xs font-semibold mt-1" style={{ color: ACCENT.purple }}>
                                    Skilled Typer
                                </p>
                            </div>
                            <div
                                className="w-11 h-11 shrink-0 rounded-lg flex items-center justify-center"
                                style={{
                                    background: "linear-gradient(135deg, rgba(139,92,246,0.28), rgba(99,102,241,0.06))",
                                    border: "1px solid rgba(139,92,246,0.4)",
                                }}
                            >
                                <Shield className="w-6 h-6" style={{ color: ACCENT.purple }} strokeWidth={1.5} />
                            </div>
                        </Card>
                    </div>
                </div>

                {/* ============================= FOOTER ============================= */}
                <div className="reveal flex items-center justify-between pt-1">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setTheme((p) => (p === "dark" ? "light" : "dark"))}
                            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border transition-transform hover:scale-105"
                            style={{ background: t.cardBg, borderColor: t.cardBorder }}
                        >
                            <Monitor className="w-4 h-4" style={{ color: t.textSecondary }} />
                            <span className="text-xs font-semibold tracking-widest uppercase" style={{ color: t.textSecondary }}>
                                Themes
                            </span>
                        </button>
                        <button
                            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border transition-transform hover:scale-105"
                            style={{ background: t.cardBg, borderColor: t.cardBorder }}
                        >
                            <BarChart3 className="w-4 h-4" style={{ color: t.textSecondary }} />
                            <span className="text-xs font-semibold tracking-widest uppercase" style={{ color: t.textSecondary }}>
                                Stats
                            </span>
                        </button>
                    </div>

                    <button
                        onClick={() => setSoundOn((p) => !p)}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl border transition-transform hover:scale-105"
                        style={{ background: t.cardBg, borderColor: t.cardBorder }}
                    >
                        {soundOn ? (
                            <Volume2 className="w-4 h-4" style={{ color: t.textSecondary }} />
                        ) : (
                            <VolumeX className="w-4 h-4" style={{ color: t.textSecondary }} />
                        )}
                        <span className="text-xs font-semibold tracking-widest uppercase" style={{ color: t.textSecondary }}>
                            Sound
                        </span>
                    </button>
                </div>
            </div>
        </div>
    );
}

export default GamePage1;