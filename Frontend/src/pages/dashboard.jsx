import React, { useState, useEffect, useRef } from "react";
import {
    Keyboard,
    TrendingUp,
    TrendingDown,
    Crown,
    Medal,
    Flame,
    Minus,
    BarChart3,
    LineChart as LineChartIcon,
    LogOut,
    ArrowRight,
} from "lucide-react";
import {
    BarChart,
    Bar,
    LineChart,
    Line,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    CartesianGrid,
} from "recharts";
import axios from "axios";
import { useNavigate } from "react-router-dom";

/* ------------------------------------------------------------------ */
/*  Theme tokens — same palette family as the Type Master screen       */
/* ------------------------------------------------------------------ */

const T = {
    pageBg: "#000000",
    panelBg: "rgba(255,255,255,0.015)",
    panelBorder: "rgba(255,255,255,0.06)",
    cardBg: "rgba(255,255,255,0.045)",
    cardBorder: "rgba(255,255,255,0.09)",
    cardBgSoft: "rgba(255,255,255,0.03)",
    rowBg: "rgba(255,255,255,0.03)",
    rowBorder: "rgba(255,255,255,0.07)",
    textPrimary: "#ffffff",
    textSecondary: "rgba(255,255,255,0.6)",
    textMuted: "rgba(255,255,255,0.4)",
    textFaint: "rgba(255,255,255,0.26)",
};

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
    gold: "#fbbf24",
    silver: "#cbd5e1",
    bronze: "#f0995f",
};

/* ------------------------------------------------------------------ */
/*  Data                                                                */
/* ------------------------------------------------------------------ */

const CHART_DATA = {
    "7D": [
        { label: "Mon", wpm: 62 },
        { label: "Tue", wpm: 68 },
        { label: "Wed", wpm: 71 },
        { label: "Thu", wpm: 65 },
        { label: "Fri", wpm: 78 },
        { label: "Sat", wpm: 83 },
        { label: "Sun", wpm: 89 },
    ],
    "30D": [
        { label: "W1", wpm: 58 },
        { label: "W2", wpm: 64 },
        { label: "W3", wpm: 73 },
        { label: "W4", wpm: 81 },
    ],
};

const LEADERBOARD = [
    { rank: 1, name: "Aarav Sharma", initials: "AS", wpm: 128, accuracy: 98, trend: 4, isYou: false },
    { rank: 2, name: "Elena Voss", initials: "EV", wpm: 121, accuracy: 97, trend: 2, isYou: false },
    { rank: 3, name: "Kenji Watanabe", initials: "KW", wpm: 115, accuracy: 96, trend: -1, isYou: false },
    { rank: 4, name: "You", initials: "YO", wpm: 92, accuracy: 96, trend: 8, isYou: true },
    { rank: 5, name: "Maya Chen", initials: "MC", wpm: 88, accuracy: 94, trend: 1, isYou: false },
    { rank: 6, name: "Diego Ramirez", initials: "DR", wpm: 84, accuracy: 93, trend: 0, isYou: false },
    { rank: 7, name: "Priya Nair", initials: "PN", wpm: 79, accuracy: 92, trend: -3, isYou: false },
];

const rankVisual = (rank) => {
    if (rank === 1) return { icon: Crown, color: ACCENT.gold, glow: "rgba(251,191,36,0.35)" };
    if (rank === 2) return { icon: Medal, color: ACCENT.silver, glow: "rgba(203,213,225,0.25)" };
    if (rank === 3) return { icon: Medal, color: ACCENT.bronze, glow: "rgba(240,153,95,0.28)" };
    return null;
};

/* ------------------------------------------------------------------ */
/*  Small primitives                                                   */
/* ------------------------------------------------------------------ */

const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload || !payload.length) return null;
    return (
        <div
            className="rounded-lg px-3 py-2 text-xs font-medium"
            style={{
                background: "rgba(10,10,15,0.95)",
                border: `1px solid ${ACCENT.purple}55`,
                color: "#ffffff",
                boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
            }}
        >
            <p style={{ color: T.textMuted }}>{label}</p>
            <p className="mt-0.5" style={{ color: ACCENT.purple }}>
                {payload[0].value} WPM
            </p>
        </div>
    );
};

/* Renders only 3 dots along the line — hollow at the start, a small glowing
   dot partway through, and a larger pulsing glowing dot at the latest value —
   matching the premium reference look instead of a dot on every point. */
const makePremiumDot = (dataLength) => {
    const midIndex = dataLength > 2 ? Math.round((dataLength - 1) * 0.6) : Math.max(1, dataLength - 2);
    const PremiumDot = (props) => {
        const { cx, cy, index } = props;
        if (cx == null || cy == null) return null;

        if (index === 0) {
            return (
                <circle
                    key="dot-start"
                    cx={cx}
                    cy={cy}
                    r={5}
                    fill={T.panelBg}
                    stroke="#ffffff"
                    strokeWidth={2}
                    style={{ opacity: 0.9 }}
                />
            );
        }
        if (index === midIndex && index !== dataLength - 1) {
            return (
                <circle
                    key="dot-mid"
                    cx={cx}
                    cy={cy}
                    r={5}
                    fill={ACCENT.blue}
                    stroke="#ffffff"
                    strokeWidth={1.5}
                    filter="url(#dotGlowSmall)"
                />
            );
        }
        if (index === dataLength - 1) {
            return (
                <g key="dot-end">
                    <circle cx={cx} cy={cy} r={7} fill="none" stroke={ACCENT.purple} strokeWidth={2} opacity={0.6}>
                        <animate attributeName="r" values="7;15;7" dur="2s" repeatCount="indefinite" />
                        <animate attributeName="opacity" values="0.55;0;0.55" dur="2s" repeatCount="indefinite" />
                    </circle>
                    <circle cx={cx} cy={cy} r={6.5} fill={ACCENT.purple} stroke="#ffffff" strokeWidth={2} filter="url(#dotGlowLarge)" />
                </g>
            );
        }
        return null;
    };
    return PremiumDot;
};

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */

export default function DashboardScreen() {
    const [period, setPeriod] = useState("7D");
    const [chartType, setChartType] = useState("bar"); // "bar" | "line"
    const [showChart, setShowChart] = useState(false);
    const [chartKey, setChartKey] = useState(0);
    const [user, setUser] = useState(null);
    const panelRef = useRef(null);
    const navigate = useNavigate();

    const data = CHART_DATA[period];
    const latest = data[data.length - 1].wpm;
    const first = data[0].wpm;
    const deltaPct = Math.round(((latest - first) / first) * 100);
    const isUp = deltaPct >= 0;
    const PremiumDot = makePremiumDot(data.length);
    const apiurl = import.meta.env.VITE_RENDERER_URL || import.meta.env.VITE_API_URL;

    const client = axios.create({
        baseURL: apiurl,
        headers: { "Content-Type": "application/json" },
    });

    client.interceptors.request.use((config) => {
        const token = localStorage.getItem("accessToken");
        if (token) config.headers.Authorization = `Bearer ${token}`;
        return config;
    });

    async function apiGetMe() {
        const ME_QUERY = `
    query Me {
        me {
            id
            username
            bestTime
            createdAt
        }
    }
`;

        const { data } = await client.post("/graphql", { query: ME_QUERY });

        if (data.errors) throw new Error(data.errors[0].message);
        console.log("data all", data);
        console.log("data", data.data.me);
        setUser(data.data.me);
        return data.data.me;
    }

    async function apiGetAllUsers() {
        const ALL_USERS_QUERY = `
    query AllUsers {
        allUsers {
            id
            username
            bestTime
            createdAt
        }
    }
`;

        const { data } = await client.post("/graphql", { query: ALL_USERS_QUERY });

        if (data.errors) throw new Error(data.errors[0].message);
        console.log("data all users", data);
        return data.data.allUsers;
    }

    useEffect(() => {
        apiGetMe()
        apiGetAllUsers()
    }, []);

    /* ---------------- GSAP opening animation ---------------- */
    useEffect(() => {
        let ctx;
        let chartTimer;

        const runAnimation = () => {
            const gsap = window.gsap;
            if (!gsap) return;
            ctx = gsap.context(() => {
                gsap.set(".reveal-glow", { opacity: 0 });
                gsap.set(".reveal-panel", { opacity: 0, y: 18, scale: 0.985 });
                gsap.set(".reveal-logo", { opacity: 0, scale: 0.6, rotate: -12 });
                gsap.set(".reveal-welcome", { opacity: 0, x: -14 });
                gsap.set(".reveal-card", { opacity: 0, y: 26 });
                gsap.set(".reveal-row", { opacity: 0, x: -10 });

                const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
                tl.to(".reveal-glow", { opacity: 1, duration: 1 })
                    .to(".reveal-panel", { opacity: 1, y: 0, scale: 1, duration: 0.6 }, "-=0.8")
                    .to(
                        ".reveal-logo",
                        { opacity: 1, scale: 1, rotate: 0, duration: 0.55, ease: "back.out(2)" },
                        "-=0.35"
                    )
                    .to(".reveal-welcome", { opacity: 1, x: 0, duration: 0.45 }, "-=0.35")
                    .to(".reveal-card", { opacity: 1, y: 0, duration: 0.55, stagger: 0.14 }, "-=0.25")
                    .to(".reveal-row", { opacity: 1, x: 0, duration: 0.35, stagger: 0.05 }, "-=0.35");
            }, panelRef);
        };

        if (window.gsap) {
            runAnimation();
        } else {
            let script = document.querySelector('script[data-gsap-cdn="true"]');
            if (!script) {
                script = document.createElement("script");
                script.src = "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js";
                script.async = true;
                script.dataset.gsapCdn = "true";
                document.head.appendChild(script);
            }
            script.addEventListener("load", runAnimation);
        }

        // mount the chart slightly after the card reveals so it animates in
        // (bars rising, or the line drawing rapidly across) right as the panel settles
        chartTimer = setTimeout(() => {
            setShowChart(true);
            setChartKey((k) => k + 1);
        }, 550);

        return () => {
            if (ctx) ctx.revert();
            clearTimeout(chartTimer);
        };
    }, []);

    // re-trigger the fast grow-in / draw-in animation whenever the period changes
    const handlePeriodChange = (p) => {
        if (p === period) return;
        setPeriod(p);
        setChartKey((k) => k + 1);
    };

    // switching between Bars and Chart replays the same rapid entrance animation
    const handleChartTypeChange = (type) => {
        if (type === chartType) return;
        setChartType(type);
        setChartKey((k) => k + 1);
    };

    return (
        <div
            className="min-h-screen w-full flex items-center justify-center relative overflow-hidden p-3 sm:p-6 md:p-10"
            style={{ background: T.pageBg }}
        >
            <style>{`
        .performance-line-glow .recharts-line-curve {
        filter: drop-shadow(0 0 6px rgba(139,92,246,0.55)) drop-shadow(0 0 14px rgba(56,189,248,0.22));
        }
        `}</style>

            {/* decorative ambient glows */}
            <div
                className="reveal-glow pointer-events-none absolute -top-24 -left-24 w-72 h-72 sm:w-96 sm:h-96 rounded-full"
                style={{ background: "radial-gradient(circle, rgba(139,92,246,0.22), transparent 70%)", filter: "blur(10px)" }}
            />
            <div
                className="reveal-glow pointer-events-none absolute -bottom-24 -right-16 w-72 h-72 sm:w-96 sm:h-96 rounded-full"
                style={{ background: "radial-gradient(circle, rgba(56,189,248,0.16), transparent 70%)", filter: "blur(10px)" }}
            />

            <div
                ref={panelRef}
                className="reveal-panel relative w-full max-w-7xl rounded-3xl border flex flex-col overflow-hidden"
                style={{
                    background: T.panelBg,
                    borderColor: T.panelBorder,
                    minHeight: "min(88vh, 760px)",
                    boxShadow: "0 30px 80px rgba(0,0,0,0.55)",
                }}
            >
                <div className="flex flex-col flex-1 p-4 sm:p-7 md:p-9 gap-5 sm:gap-7 overflow-y-auto">
                    {/* Header: keyboard logo + welcome */}
                    <div className="flex items-center gap-3 sm:gap-4">
                        <div
                            className="reveal-logo w-10 h-10 sm:w-12 sm:h-12 shrink-0 rounded-xl flex items-center justify-center"
                            style={{
                                background: `linear-gradient(135deg, ${ACCENT.purple}, ${ACCENT.indigo})`,
                                boxShadow: `0 0 24px rgba(139,92,246,0.5)`,
                            }}
                        >
                            <Keyboard className="w-5 h-5 sm:w-6 sm:h-6 text-white" strokeWidth={2} />
                        </div>
                        <div className="reveal-welcome">
                            <p className="text-lg sm:text-xl font-bold" style={{ color: T.textPrimary }}>
                                Welcome {user?.username || "User"}!
                            </p>
                            <p className="text-xs sm:text-sm mt-0.5" style={{ color: T.textMuted }}>
                                Here's how your typing has been trending
                            </p>
                        </div>
                    </div>

                    {/* Card: User Chart Performance */}
                    <div
                        className="reveal-card rounded-2xl border p-4 sm:p-6 flex flex-col gap-4"
                        style={{ background: T.cardBg, borderColor: T.cardBorder }}
                    >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <p className="text-base sm:text-lg font-semibold" style={{ color: T.textPrimary }}>
                                    Your Performance
                                </p>
                                <div className="flex items-baseline gap-2 mt-1">
                                    <span className="text-2xl sm:text-3xl font-bold" style={{ color: T.textPrimary }}>
                                        {latest}
                                    </span>
                                    <span className="text-xs sm:text-sm" style={{ color: T.textMuted }}>
                                        WPM
                                    </span>
                                    <span
                                        className="flex items-center gap-1 text-xs sm:text-sm font-semibold ml-1"
                                        style={{ color: isUp ? ACCENT.greenText : ACCENT.redText }}
                                    >
                                        {isUp ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                                        {Math.abs(deltaPct)}%
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 flex-wrap">
                                {/* chart type toggle */}
                                <div
                                    className="flex items-center gap-1 rounded-lg p-1"
                                    style={{ background: T.rowBg, border: `1px solid ${T.rowBorder}` }}
                                >
                                    {[
                                        { key: "bar", label: "Bars", Icon: BarChart3 },
                                        { key: "line", label: "Chart", Icon: LineChartIcon },
                                    ].map(({ key, label, Icon }) => (
                                        <button
                                            key={key}
                                            onClick={() => handleChartTypeChange(key)}
                                            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors"
                                            style={{
                                                background: chartType === key ? ACCENT.purple : "transparent",
                                                color: chartType === key ? "#ffffff" : T.textMuted,
                                            }}
                                        >
                                            <Icon className="w-3.5 h-3.5" />
                                            {label}
                                        </button>
                                    ))}
                                </div>

                                {/* period toggle */}
                                <div
                                    className="flex items-center gap-1 rounded-lg p-1"
                                    style={{ background: T.rowBg, border: `1px solid ${T.rowBorder}` }}
                                >
                                    {["7D", "30D"].map((p) => (
                                        <button
                                            key={p}
                                            onClick={() => handlePeriodChange(p)}
                                            className="px-2.5 py-1 rounded-md text-xs font-semibold transition-colors"
                                            style={{
                                                background: period === p ? ACCENT.purple : "transparent",
                                                color: period === p ? "#ffffff" : T.textMuted,
                                            }}
                                        >
                                            {p}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div
                            style={{ width: "100%", height: 180 }}
                            className={`sm:h-56 ${chartType === "line" ? "performance-line-glow" : ""}`}
                        >
                            {showChart && (
                                <ResponsiveContainer width="100%" height="100%">
                                    {chartType === "bar" ? (
                                        <BarChart key={`bar-${chartKey}`} data={data} margin={{ top: 6, right: 4, bottom: 0, left: -22 }}>
                                            <defs>
                                                <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="0%" stopColor={ACCENT.purple} />
                                                    <stop offset="100%" stopColor={ACCENT.indigo} stopOpacity={0.55} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid vertical={false} stroke={T.rowBorder} strokeDasharray="3 3" />
                                            <XAxis
                                                dataKey="label"
                                                tick={{ fill: T.textFaint, fontSize: 10 }}
                                                axisLine={{ stroke: T.rowBorder }}
                                                tickLine={false}
                                            />
                                            <YAxis
                                                tick={{ fill: T.textFaint, fontSize: 10 }}
                                                axisLine={false}
                                                tickLine={false}
                                                width={30}
                                            />
                                            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(139,92,246,0.08)" }} />
                                            <Bar
                                                dataKey="wpm"
                                                fill="url(#barGradient)"
                                                radius={[6, 6, 0, 0]}
                                                isAnimationActive
                                                animationDuration={550}
                                                animationEasing="ease-out"
                                                maxBarSize={44}
                                            />
                                        </BarChart>
                                    ) : (
                                        <LineChart key={`line-${chartKey}`} data={data} margin={{ top: 20, right: 12, bottom: 0, left: -22 }}>
                                            <defs>
                                                <linearGradient id="lineGradientPremium" x1="0" y1="0" x2="1" y2="0">
                                                    <stop offset="0%" stopColor={ACCENT.purple} />
                                                    <stop offset="100%" stopColor={ACCENT.blue} />
                                                </linearGradient>
                                                <filter id="dotGlowSmall" x="-100%" y="-100%" width="300%" height="300%">
                                                    <feGaussianBlur stdDeviation="2.2" result="blur" />
                                                    <feMerge>
                                                        <feMergeNode in="blur" />
                                                        <feMergeNode in="SourceGraphic" />
                                                    </feMerge>
                                                </filter>
                                                <filter id="dotGlowLarge" x="-100%" y="-100%" width="300%" height="300%">
                                                    <feGaussianBlur stdDeviation="3.5" result="blur" />
                                                    <feMerge>
                                                        <feMergeNode in="blur" />
                                                        <feMergeNode in="SourceGraphic" />
                                                    </feMerge>
                                                </filter>
                                            </defs>
                                            <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.14)" strokeDasharray="1 6" />
                                            <XAxis
                                                dataKey="label"
                                                tick={{ fill: T.textFaint, fontSize: 10 }}
                                                axisLine={false}
                                                tickLine={false}
                                            />
                                            <YAxis hide domain={["dataMin - 8", "dataMax + 8"]} />
                                            <Tooltip
                                                content={<CustomTooltip />}
                                                cursor={{ stroke: ACCENT.purple, strokeDasharray: "4 4", strokeOpacity: 0.4 }}
                                            />
                                            <Line
                                                type="monotone"
                                                dataKey="wpm"
                                                stroke="url(#lineGradientPremium)"
                                                strokeWidth={3}
                                                dot={PremiumDot}
                                                activeDot={{ r: 6, fill: ACCENT.purple, stroke: "#ffffff", strokeWidth: 2 }}
                                                isAnimationActive
                                                animationDuration={900}
                                                animationEasing="ease-out"
                                            />
                                        </LineChart>
                                    )}
                                </ResponsiveContainer>
                            )}
                        </div>
                    </div>

                    {/* Card: Global Leaderboard */}
                    <div
                        className="reveal-card rounded-2xl border p-4 sm:p-6 flex flex-col gap-4 flex-1 min-h-0"
                        style={{ background: T.cardBg, borderColor: T.cardBorder }}
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-base sm:text-lg font-semibold" style={{ color: T.textPrimary }}>
                                    Global
                                </p>
                                <p className="text-base sm:text-lg font-semibold -mt-1" style={{ color: T.textPrimary }}>
                                    Leaderboard
                                </p>
                            </div>
                            <div className="flex items-center gap-1.5" style={{ color: ACCENT.gold }}>
                                <Flame className="w-4 h-4" style={{ color: ACCENT.orange || "#f97316" }} />
                                <span className="text-xs font-medium" style={{ color: T.textMuted }}>
                                    Live rankings
                                </span>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2 overflow-y-auto pr-1" style={{ maxHeight: "340px" }}>
                            {LEADERBOARD.map((entry) => {
                                const visual = rankVisual(entry.rank);
                                const TrendIcon = entry.trend > 0 ? TrendingUp : entry.trend < 0 ? TrendingDown : Minus;
                                const trendColor =
                                    entry.trend > 0 ? ACCENT.greenText : entry.trend < 0 ? ACCENT.redText : T.textFaint;

                                return (
                                    <div
                                        key={entry.rank}
                                        className="reveal-row flex items-center gap-3 sm:gap-4 rounded-xl px-3 sm:px-4 py-2.5 sm:py-3"
                                        style={{
                                            background: entry.isYou ? "rgba(139,92,246,0.12)" : T.rowBg,
                                            border: `1px solid ${entry.isYou ? "rgba(139,92,246,0.5)" : T.rowBorder}`,
                                            boxShadow: entry.isYou ? "0 0 20px rgba(139,92,246,0.2)" : "none",
                                        }}
                                    >
                                        {/* rank */}
                                        <div className="w-7 flex items-center justify-center shrink-0">
                                            {visual ? (
                                                <visual.icon
                                                    className="w-5 h-5"
                                                    style={{ color: visual.color, filter: `drop-shadow(0 0 6px ${visual.glow})` }}
                                                    strokeWidth={2}
                                                />
                                            ) : (
                                                <span className="text-sm font-semibold" style={{ color: T.textMuted }}>
                                                    {entry.rank}
                                                </span>
                                            )}
                                        </div>

                                        {/* avatar */}
                                        <div
                                            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0 text-xs font-bold"
                                            style={{
                                                background: entry.isYou
                                                    ? `linear-gradient(135deg, ${ACCENT.purple}, ${ACCENT.indigo})`
                                                    : "rgba(255,255,255,0.08)",
                                                color: entry.isYou ? "#ffffff" : T.textSecondary,
                                                border: entry.isYou ? "none" : `1px solid ${T.rowBorder}`,
                                            }}
                                        >
                                            {entry.initials}
                                        </div>

                                        {/* name */}
                                        <div className="flex-1 min-w-0">
                                            <p
                                                className="text-sm font-semibold truncate"
                                                style={{ color: entry.isYou ? ACCENT.purple : T.textPrimary }}
                                            >
                                                {entry.name}
                                                {entry.isYou && (
                                                    <span
                                                        className="ml-2 text-xs font-bold px-1.5 py-0.5 rounded-full align-middle"
                                                        style={{ background: "rgba(139,92,246,0.25)", color: "#ddd6fe" }}
                                                    >
                                                        YOU
                                                    </span>
                                                )}
                                            </p>
                                            <p className="text-xs" style={{ color: T.textMuted }}>
                                                {entry.accuracy}% accuracy
                                            </p>
                                        </div>

                                        {/* wpm + trend */}
                                        <div className="text-right shrink-0">
                                            <p className="text-sm sm:text-base font-bold" style={{ color: T.textPrimary }}>
                                                {entry.wpm}{" "}
                                                <span className="text-xs font-normal" style={{ color: T.textMuted }}>
                                                    wpm
                                                </span>
                                            </p>
                                            <span
                                                className="flex items-center justify-end gap-0.5 text-xs font-medium"
                                                style={{ color: trendColor }}
                                            >
                                                <TrendIcon className="w-3 h-3" />
                                                {entry.trend !== 0 ? Math.abs(entry.trend) : "-"}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Footer actions: Log-out (red) / Start new game (purple, matches theme) */}
                    <div className="reveal-card flex items-center justify-between gap-3">
                        <button
                            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-transform hover:scale-105"
                            style={{
                                background: "rgba(244,63,94,0.1)",
                                borderColor: "rgba(244,63,94,0.4)",
                                color: ACCENT.redText,
                            }}
                        >
                            <LogOut className="w-4 h-4" />
                            Log-out
                        </button>

                        <button
                            onClick={() => navigate("/gamePage")}
                            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-transform hover:scale-105"
                            style={{
                                background: `linear-gradient(135deg, ${ACCENT.purple}, ${ACCENT.indigo})`,
                                color: "#ffffff",
                                boxShadow: "0 0 20px rgba(139,92,246,0.35)",
                            }}
                        >
                            Start new game
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}