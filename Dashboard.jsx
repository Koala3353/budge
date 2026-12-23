import { useMemo, useState } from "react";
import {
  computeTotals,
  computeCategoryBreakdown,
  computeHistory,
  formatMoney,
  parseAmount,
  formatTime,
  getWeekRange,
  weekTransactions,
  weekKey,
  getAllowanceForWeek,
} from "./budget.js";
import {
  todaySpend,
  lastWeekDelta,
  biggest,
  monthTotal,
  noSpendDays,
  dowHeatmap,
  categoryTrend,
  streaks,
  lastWeekRecap,
  rangeBounds,
  budgetForRange,
  timeOfDay,
  categorySeries,
  categoryStats,
  savingsLedger,
  categoryMix,
  categoryCompare,
  topPurchases,
} from "./insights.js";
import RingAmount from "./RingAmount.jsx";
import WeekBars from "./WeekBars.jsx";
import SyncStatus from "./SyncStatus.jsx";
import ShareSheet from "./ShareSheet.jsx";
import CategoryBreakdown from "./CategoryBreakdown.jsx";
import HistoryChart from "./HistoryChart.jsx";
import TimeOfDayChart from "./TimeOfDayChart.jsx";
import CategoryDetail from "./CategoryDetail.jsx";
import SavingsView from "./SavingsView.jsx";
import CategoryMix from "./CategoryMix.jsx";
import CategoryCompare from "./CategoryCompare.jsx";
import Modal from "./Modal.jsx";
import { fitMoney } from "./ringFormat.js";
import { PlusIcon } from "./icons.jsx";

const DANGER = "var(--bad)";
const GOOD = "var(--good)";
const WARN = "var(--warn)";
const WEEK_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY = 86400000;
const WEEK_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const RANGES = [
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
  { key: "3m", label: "3 Months" },
  { key: "year", label: "1 Year" },
];

// How much a detail level shows. A tile declares the lowest level it appears at,
// so "simple" is a filter over one list rather than a second copy of the markup.
const LEVELS = { simple: 0, standard: 1, detailed: 2 };
const levelOf = (settings) => LEVELS[settings.dashboardDetail] ?? LEVELS.standard;

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "categories", label: "Categories" },
  { key: "trends", label: "Trends" },
  { key: "saved", label: "Saved" },
];

// "Today" / "Yesterday" stay, but an older entry gets a short date: the full
// weekday name is too wide for a compact list on a 320px phone.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function shortDay(ts) {
  const d = new Date(ts);
  const so = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((so(new Date()) - so(d)) / DAY);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** What each tab opens with: one label, one number, one line, then its chart. */
function Display({ label, status, cents, children, sub }) {
  return (
    <>
      <header className="px-1 pt-5">
        <div className="flex min-h-[24px] items-center justify-between gap-3">
          <h1 className="min-w-0 truncate text-[15px] font-medium tracking-normal text-mute">{label}</h1>
          {status}
        </div>
        <RingAmount cents={cents} symbol={sub.symbol} max={58} min={28} className="font-semibold tracking-tighter" />
        <p className="mt-1 text-[15px] text-mute">{sub.text}</p>
      </header>
      {children && <div className="sect !mt-5">{children}</div>}
    </>
  );
}

/** The bright card on Overview. Its colour is how the week is going; the badge
 *  says the same thing in words, so colour never carries it alone. */
function Hero({ tone, badge, label, cents, symbol, text, sync, children }) {
  return (
    <section className="hero mt-3 p-5 pb-4" style={{ "--hero": `var(--hero-${tone})` }}>
      <div className="flex min-h-[28px] items-center justify-between gap-3">
        <h1 className="min-w-0 truncate text-[15px] font-medium tracking-normal">{label}</h1>
        <span className="flex shrink-0 items-center gap-2.5">
          <SyncStatus sync={sync} inherit />
          <span className="rounded-full bg-[color:var(--hero-ink)] px-3 py-1 text-[13px] font-semibold" style={{ color: "var(--hero)" }}>{badge}</span>
        </span>
      </div>
      <div className="mt-2">
        <RingAmount cents={cents} symbol={symbol} max={64} min={30} className="font-semibold tracking-tighter" />
      </div>
      <p className="mt-1 text-pretty text-[15px] font-medium">{text}</p>
      {children}
    </section>
  );
}

/** The shared range switcher. Categories, Trends and Saved read the same selection. */
function RangeTabs({ mode, setMode }) {
  return (
    <div className="seg mt-3">
      {RANGES.map((r) => (
        <button
          key={r.key}
          onClick={() => setMode(r.key)}
          aria-pressed={mode === r.key}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}

/** One fact, as a tile. */
function Fact({ label, value, sub, subColor, accent, onClick, action }) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp onClick={onClick} className={`card flex min-w-0 flex-col p-4 text-left ${onClick ? "active:scale-[0.98]" : ""}`}>
      <span className="flex min-h-[1.75rem] w-full items-center justify-between gap-1 text-sm font-medium text-mute">
        <span className="min-w-0 leading-tight">{label}</span>
        {action && <span className="chip-btn -mr-1.5 shrink-0 !px-2.5 text-gray-900 dark:text-gray-50">{action}</span>}
      </span>
      <span className="mt-1.5 whitespace-nowrap text-[clamp(1.125rem,5.6vw,1.4rem)] font-semibold leading-tight tracking-tight" style={accent ? { color: accent } : undefined}>
        {value}
      </span>
      {sub && <span className="mt-0.5 w-full truncate text-[13px] text-mute" style={subColor ? { color: subColor } : undefined}>{sub}</span>}
    </Comp>
  );
}

export default function Dashboard({
  categories,
  transactions,
  settings,
  weekOverrides,
  weekSpendDays,
  sync,
  onSetWeekAllowance,
  onSetWeekSpendDays,
  onAdd,
  onViewAll,
}) {
  const symbol = settings.currencySymbol;
  const now = Date.now();

  const range = getWeekRange(now, settings.weekStartDay);
  const curKey = weekKey(now, settings.weekStartDay);
  const weekTx = weekTransactions(transactions, range);
  const allowance = getAllowanceForWeek(curKey, settings, weekOverrides);
  const { spent, remaining, pct, isOver } = computeTotals(weekTx, allowance);
  const breakdown = computeCategoryBreakdown(weekTx, categories);
  const isEmpty = weekTx.length === 0;
  const hasOverride = weekOverrides[curKey] != null;
  const pctSpent = Math.round(pct * 100);

  // spend-days pacing (over days still left)
  const defaultSpendDays = settings.spendDaysPerWeek || 7;
  const spendDays = weekSpendDays?.[curKey] ?? defaultSpendDays;
  const hasDaysOverride = weekSpendDays?.[curKey] != null;
  const todayStart0 = new Date();
  todayStart0.setHours(0, 0, 0, 0);
  const daysElapsed = Math.max(0, Math.floor((todayStart0.getTime() - range.start) / DAY));
  const calDaysLeft = Math.max(1, Math.round((range.end - todayStart0.getTime()) / DAY));
  const spendDaysLeft = Math.min(calDaysLeft, Math.max(1, spendDays - daysElapsed));
  const dailyLimit = Math.max(0, Math.floor(remaining / spendDaysLeft));

  // --- insights ---
  const today = todaySpend(transactions, now);
  const lwd = lastWeekDelta(transactions, settings, weekOverrides, now);

  // Pacing stats are based on SPEND DAYS (the setting / per-week override),
  // not the 7-day calendar week — so they line up with the daily limit.
  const spendDaysUsed = Math.min(spendDays, Math.max(1, spendDays - spendDaysLeft + 1));
  const avg = Math.round(spent / spendDaysUsed);
  const projectedTotal = Math.round((spent * spendDays) / spendDaysUsed);
  const projOver = projectedTotal - allowance;
  const expectedByNow = Math.round((allowance * spendDaysUsed) / spendDays);
  const paceDiff = expectedByNow - spent; // > 0 = under pace

  const big = biggest(weekTx);
  const month = monthTotal(transactions, now);
  const noSpend = noSpendDays(transactions, settings, now);

  const trend = categoryTrend(transactions, categories, settings, now);
  const stk = streaks(transactions, settings, weekOverrides, now);
  const recap = lastWeekRecap(transactions, settings, weekOverrides, categories, now);
  const catById = (id) => categories.find((c) => c.id === id);
  // One column per spend day (more if you spent outside them), for the display.
  const lastCol = Math.min(7, Math.max(spendDays, daysElapsed + spendDaysLeft, daysElapsed + 1));
  const weekDays = Array.from({ length: lastCol }, (_, i) => {
    const day = new Date(range.start);
    day.setDate(day.getDate() + i);
    const next = new Date(day);
    next.setDate(next.getDate() + 1);
    const ahead = i > daysElapsed;
    const cost = weekTx.reduce((n, t) => (t.ts >= day.getTime() && t.ts < next.getTime() ? n + t.amount : n), 0);
    return {
      ts: day.getTime(), label: WEEK_SHORT[day.getDay()], isToday: i === daysElapsed,
      ahead: ahead && cost === 0,
      amount: cost || (ahead && i < daysElapsed + spendDaysLeft ? dailyLimit : 0),
    };
  });
  const recent = [...transactions].sort((a, b) => b.ts - a.ts).slice(0, 3);

  const detail = levelOf(settings);
  const [tab, setTab] = useState(() =>
    TABS.some((t) => t.key === settings.defaultTab) ? settings.defaultTab : "overview"
  );
  // Each tab opens on its display, not wherever the last one was scrolled to.
  function openTab(key) {
    setTab(key);
    window.scrollTo(0, 0);
  }
  const [mode, setMode] = useState(() =>
    RANGES.some((r) => r.key === settings.defaultRange) ? settings.defaultRange : "month"
  );
  const history = computeHistory(transactions, mode, settings, weekOverrides, now);
  const rangeTotal = history.buckets.reduce((s, b) => s + b.spent, 0);

  // Everything the Categories / Trends tabs show is scoped to the SAME range as
  // the trend chart, so switching "Month → 1 Year" moves all three views at once.
  const bounds = rangeBounds(mode, settings, now);
  const rangeBudget = budgetForRange(settings, weekOverrides, bounds.start, bounds.end);
  const catStats = useMemo(
    () => categoryStats(transactions, categories, bounds.start, bounds.end),
    [transactions, categories, bounds.start, bounds.end]
  );
  // The sparkline follows the range switcher: one point per day on Week, per
  // week on Month / 3 Months, per month on 1 Year.
  const catSeries = useMemo(
    () => categorySeries(transactions, categories.map((c) => c.id), mode, settings, now),
    [transactions, categories, mode, settings.weekStartDay]
  );
  const tod = useMemo(
    () => timeOfDay(transactions, bounds.start, bounds.end),
    [transactions, bounds.start, bounds.end]
  );
  const heat = useMemo(
    () => dowHeatmap(transactions, settings, bounds.start, bounds.end, now),
    [transactions, settings.weekStartDay, settings.countZeroSpendDays, bounds.start, bounds.end]
  );
  const rangeOver = rangeTotal - rangeBudget;
  const budgetLine = rangeOver > 0
    ? `${formatMoney(rangeOver, symbol)} over a ${formatMoney(rangeBudget, symbol)} budget`
    : `${formatMoney(-rangeOver, symbol)} under a ${formatMoney(rangeBudget, symbol)} budget`;

  const mix = useMemo(
    () => categoryMix(transactions, categories, mode, settings, now),
    [transactions, categories, mode, settings.weekStartDay]
  );
  const compare = useMemo(
    () => categoryCompare(transactions, categories, bounds.start, bounds.end),
    [transactions, categories, bounds.start, bounds.end]
  );
  const purchases = useMemo(
    () => topPurchases(transactions, categories, bounds.start, bounds.end, 6),
    [transactions, categories, bounds.start, bounds.end]
  );

  const ledger = useMemo(
    () => savingsLedger(transactions, settings, weekOverrides, now),
    [transactions, settings, weekOverrides, settings.countCurrentWeekInSaved]
  );
  // The headline is all-time; the week-by-week chart honours the range switcher.
  const ledgerRows = ledger.rows.filter((r) => r.start >= bounds.start && r.start < bounds.end);

  const [adjustOpen, setAdjustOpen] = useState(false);
  const [draft, setDraft] = useState((allowance / 100).toString());
  const [daysOpen, setDaysOpen] = useState(false);
  const [daysDraft, setDaysDraft] = useState(spendDays);
  const [hideNudge, setHideNudge] = useState(false);

  const paceText = paceDiff >= 0
    ? `${formatMoney(paceDiff, symbol)} under pace`
    : `${formatMoney(-paceDiff, symbol)} over pace`;
  const deltaText = lwd.hasPrev
    ? `${lwd.delta <= 0 ? "↓" : "↑"}${fitMoney(Math.abs(lwd.delta), symbol, 6)} vs last week`
    : "first week";

  // --- shareable recap: options sheet -> image + message ---
  const [shareOpen, setShareOpen] = useState(false);
  const shareData = useMemo(() => {
    if (!recap) return null;
    const lastTx = transactions.filter((t) => t.ts >= recap.start && t.ts < recap.end);
    const byCat = computeCategoryBreakdown(lastTx, categories).rows.map((r) => ({
      name: r.name,
      icon: r.icon,
      amount: r.amount,
    }));
    const purchases = [...lastTx]
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5)
      .map((t) => ({
        label: t.note?.trim() || catById(t.categoryId)?.name || "Expense",
        amount: t.amount,
      }));
    return { recap, categories: byCat, purchases, streak: stk.current };
  }, [recap, transactions, categories, stk.current]);

  return (
    <div className="min-h-full px-4 pb-4">
      {/* Sub-tabs stay while you scroll */}
      <div
        role="tablist"
        aria-label="Dashboard views"
        className="sticky top-0 z-10 -mx-4 flex justify-between gap-1 bg-page px-3 pb-1.5 pt-[calc(0.625rem+env(safe-area-inset-top))]"
      >
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => openTab(t.key)}
            className={`min-h-[42px] whitespace-nowrap rounded-full px-[clamp(0.625rem,3.4vw,1rem)] text-[clamp(13px,3.9vw,15px)] font-semibold ${
              tab === t.key ? "bg-gray-900 text-page dark:bg-white" : "text-mute active:bg-fill"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="stagger">
          <Hero
            tone={isOver ? "bad" : paceDiff < 0 ? "warn" : "good"}
            badge={isOver ? "Over budget" : paceDiff < 0 ? "Over pace" : "On track"}
            label={isOver ? "Over this week by" : "Left this week"}
            cents={isOver ? Math.abs(remaining) : remaining}
            symbol={symbol}
            sync={sync}
            text={isOver
              ? `Over for now. Your budget resets ${WEEK_DAYS[settings.weekStartDay]} 🌱`
              : `${formatMoney(dailyLimit, symbol)} a day for ${spendDaysLeft} spend day${spendDaysLeft === 1 ? "" : "s"}. Resets ${WEEK_DAYS[settings.weekStartDay]}.`}
          >
            <WeekBars days={weekDays} symbol={symbol} />
          </Hero>

          {/* gentle reminder if nothing logged today */}
          {today === 0 && transactions.length > 0 && !hideNudge && (
            <div className="card mt-3 flex items-center justify-between pl-4 dark:bg-transparent">
              <span className="py-3 text-[15px] font-medium">Nothing logged today. Got any spends?</span>
              <button onClick={() => setHideNudge(true)} aria-label="Dismiss" className="flex h-11 w-11 shrink-0 items-center justify-center text-mute">✕</button>
            </div>
          )}

          {/* Budget: step it by 100, or tap Adjust to type one */}
          <div className="card mt-3 flex items-center justify-between gap-2 p-4 pr-3">
            <span className="min-w-0">
              <span className="block text-sm font-medium text-mute">Budget{hasOverride ? ", adjusted" : ""}</span>
              <span className="mt-0.5 block whitespace-nowrap text-[1.4rem] font-semibold leading-tight tracking-tight">{fitMoney(allowance, symbol, 9)}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              <button
                onClick={() => { setDraft((allowance / 100).toString()); setAdjustOpen(true); }}
                className="btn h-11 px-4 text-sm font-semibold"
              >
                Adjust
              </button>
              <button
                onClick={() => onSetWeekAllowance(curKey, Math.max(0, allowance - 10000))}
                aria-label={`Lower this week's budget by ${symbol}100`}
                className="btn h-11 w-11 text-2xl font-medium leading-none"
              >−</button>
              <button
                onClick={() => onSetWeekAllowance(curKey, allowance + 10000)}
                aria-label={`Raise this week's budget by ${symbol}100`}
                className="btn h-11 w-11 text-2xl font-medium leading-none"
              >+</button>
            </span>
          </div>

          {/* Facts — filtered by the detail level in Settings → Advanced */}
          <div className="mt-3 grid grid-cols-2 gap-3">
            {[
              { lvl: 0, label: "Today", value: fitMoney(today, symbol),
                sub: isOver ? undefined : paceText, subColor: paceDiff >= 0 ? GOOD : WARN },
              { lvl: 0, label: `Spent, ${pctSpent}%`, value: fitMoney(spent, symbol),
                sub: deltaText,
                subColor: lwd.hasPrev && lwd.delta > 0 ? "var(--warn)" : "var(--mute)" },
              { lvl: 0, label: "Net saved", value: fitMoney(ledger.net, symbol),
                sub: `${ledger.weeks} week${ledger.weeks === 1 ? "" : "s"}`,
                accent: ledger.net >= 0 ? undefined : DANGER,
                subColor: ledger.net >= 0 ? "var(--good)" : DANGER,
                action: "View", onClick: () => openTab("saved") },
              { lvl: 1, label: "Spend days", value: `${spendDays} / wk`,
                sub: hasDaysOverride ? "this week" : "default",
                action: "Edit", onClick: () => { setDaysDraft(spendDays); setDaysOpen(true); } },
              { lvl: 1, label: "Projected end", value: fitMoney(projectedTotal, symbol),
                sub: projOver > 0 ? `${fitMoney(projOver, symbol, 9)} over` : `${fitMoney(-projOver, symbol, 9)} under`,
                subColor: projOver > 0 ? "var(--bad)" : "var(--good)" },
              { lvl: 1, label: "Avg / spend day", value: fitMoney(avg, symbol), sub: "this week" },
              { lvl: 1, label: "This month", value: fitMoney(month, symbol), sub: "all weeks" },
              { lvl: 1, label: "No-spend days", value: `${noSpend}`, sub: "this week" },
              { lvl: 1, label: "Biggest spend", value: big ? fitMoney(big.amount, symbol) : "—",
                sub: big ? `${catById(big.categoryId)?.icon || "💸"} ${big.note || catById(big.categoryId)?.name || ""}` : "nothing yet" },
              { lvl: 2, label: "Pace", value: fitMoney(Math.abs(paceDiff), symbol),
                sub: paceDiff >= 0 ? "under pace" : "over pace",
                accent: paceDiff >= 0 ? "var(--good)" : "var(--warn)",
                subColor: paceDiff >= 0 ? "var(--good)" : "var(--warn)" },
              { lvl: 2, label: "Purchases", value: `${weekTx.length}`,
                sub: weekTx.length ? `avg ${fitMoney(Math.round(spent / weekTx.length), symbol, 9)}` : "none yet" },
              ...(stk.current >= 1 ? [{ lvl: 0, label: "Under-budget streak", value: `🔥 ${stk.current} wk`,
                sub: stk.longest > stk.current ? `best ${stk.longest}` : "your best yet" }] : []),
              { lvl: 2, label: "Best streak", value: `${stk.longest} wk`,
                sub: stk.current ? `${stk.current} now` : "none now", subColor: "var(--good)" },
              { lvl: 2, label: "Week progress", value: `${Math.round((spendDaysUsed / spendDays) * 100)}%`,
                sub: `${spendDaysLeft} spend day${spendDaysLeft === 1 ? "" : "s"} left` },
            ]
              .filter((t) => t.lvl <= detail)
              .map((t) => <Fact key={t.label} {...t} />)}
          </div>

          {/* This week's categories, with the full view one tap away */}
          <section className="sect">
            <div className="mb-1 flex items-baseline justify-between">
              <h2 className="text-[19px] font-semibold">Expense by Category</h2>
              {breakdown.top && (
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Top: {breakdown.top.icon} {breakdown.top.name}</span>
              )}
            </div>
            {trend && trend.pct != null && (
              <p className="mb-3 text-xs font-medium" style={{ color: trend.pct > 0 ? "var(--warn)" : "var(--good)" }}>
                {trend.cat?.icon} {trend.cat?.name} {trend.pct >= 0 ? "↑" : "↓"}{Math.abs(trend.pct)}% vs 4-wk avg
              </p>
            )}
            {isEmpty ? (
              <div className="py-6 text-center">
                <p className="text-sm text-gray-500 dark:text-gray-400">Nothing logged yet this week.</p>
                <button onClick={onAdd} className="btn btn-go mt-4 inline-flex items-center gap-2 px-5 py-3 font-semibold">
                  <PlusIcon size={20} /> Add an expense
                </button>
              </div>
            ) : (
              <>
                <CategoryBreakdown breakdown={breakdown} symbol={symbol} />
                <button
                  onClick={() => openTab("categories")}
                  className="btn mt-5 w-full py-2.5 text-[15px] font-semibold"
                >
                  See every category →
                </button>
              </>
            )}
          </section>

          {/* Last week recap + share — hidden at the Simple detail level */}
          {recap && detail >= LEVELS.standard && (
            <section className="sect">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-[19px] font-semibold">Last week recap</h2>
                <button onClick={() => setShareOpen(true)} className="btn min-h-[40px] px-4 text-sm font-semibold">Share</button>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Spent <span className="font-semibold text-gray-900 dark:text-gray-50">{formatMoney(recap.spent, symbol)}</span> of {formatMoney(recap.allowance, symbol)} —{" "}
                <span className="font-semibold" style={{ color: recap.over > 0 ? "var(--bad)" : "var(--good)" }}>
                  {recap.over > 0 ? `${formatMoney(recap.over, symbol)} over` : `${formatMoney(-recap.over, symbol)} under 🌱`}
                </span>
              </p>
              {recap.top && (
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Top: {recap.top.icon} {recap.top.name} · {formatMoney(recap.topAmt, symbol)}</p>
              )}
            </section>
          )}

          {/* Recent */}
          <section className="sect">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[19px] font-semibold">Recent</h2>
              <button onClick={() => onViewAll?.()} className="btn -my-2 min-h-[40px] px-4 text-sm font-semibold">View all</button>
            </div>
            {recent.length === 0 ? (
              <p className="py-4 text-center text-sm text-gray-500 dark:text-gray-400">No transactions yet.</p>
            ) : (
              <div className="space-y-1">
                {recent.map((t) => {
                  const c = catById(t.categoryId);
                  return (
                    <div key={t.id} className="flex items-center gap-3 py-2">
                      <div className="cat-ico" style={{ "--cat": c?.color || "#B9C3CC" }}>
                        {c?.icon || "💸"}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-50">{t.note || c?.name || "Expense"}</p>
                        <p className="text-xs text-gray-400">{c?.name || "Uncategorized"} · {formatTime(t.ts)}</p>
                      </div>
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-gray-900 dark:text-gray-50">{formatMoney(t.amount, symbol)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === "categories" && (
        <div className="stagger">
          <Display label={`Spent, ${bounds.label}`} cents={catStats.total} status={<SyncStatus sync={sync} />} sub={{ symbol, text: budgetLine }}>
            {catStats.rows.length > 0 && (
              <div className="space-y-4">
                {catStats.rows.map((c) => (
                  <div key={c.categoryId}>
                    <div className="mb-1 flex items-baseline justify-between gap-3">
                      <span className="min-w-0 truncate font-semibold">{c.icon} {c.name}</span>
                      <span className="shrink-0 font-bold">
                        {fitMoney(c.amount, symbol, 11)}
                        <span className="ml-2 text-sm font-medium text-mute">{Math.round(c.pct * 100)}%</span>
                      </span>
                    </div>
                    <div
                      className="cat-mark h-3 rounded-full"
                      style={{ width: `${Math.max((c.amount / catStats.rows[0].amount) * 100, 1.5)}%`, "--cat": c.color }}
                    />
                  </div>
                ))}
              </div>
            )}
          </Display>
          <RangeTabs mode={mode} setMode={setMode} />

          <section className="sect">
            <h2 className="mb-1 text-[19px] font-semibold">Purchase by purchase</h2>
            <p className="mb-2 text-sm text-mute">How often you buy, and what one costs · {bounds.label}</p>
            <CategoryDetail
              stats={catStats}
              series={settings.showSparklines === false ? null : catSeries.series}
              seriesLabel={settings.showSparklines === false ? null : catSeries.label}
              symbol={symbol}
            />
          </section>

          {trend && trend.pct != null && (
            <section className="sect">
              <h2 className="mb-1 text-[19px] font-semibold">Watch this one</h2>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {trend.cat?.icon} <span className="font-semibold">{trend.cat?.name}</span> is{" "}
                <span className="font-semibold" style={{ color: trend.pct > 0 ? "var(--warn)" : "var(--good)" }}>
                  {Math.abs(trend.pct)}% {trend.pct >= 0 ? "above" : "below"}
                </span>{" "}
                its 4-week average — {formatMoney(trend.thisAmt, symbol)} this week vs{" "}
                {formatMoney(trend.avg, symbol)} typical.
              </p>
            </section>
          )}

          {/* How the split has been moving, not just what it is today */}
          <section className="sect">
            <h2 className="text-[19px] font-semibold">Mix over time</h2>
            <p className="mb-4 text-xs text-gray-500 dark:text-gray-400">
              Each bar is one {mix.label.includes("day") ? "day" : mix.label.includes("month") ? "month" : "week"},
              split by category · tap to read it
            </p>
            <CategoryMix data={mix} symbol={symbol} />
          </section>

          {/* Against the previous equal-length period */}
          <section className="sect">
            <h2 className="text-[19px] font-semibold">
              Compared with before
            </h2>
            <p className="mb-4 text-xs text-gray-500 dark:text-gray-400">
              This period vs the one right before it, same length
            </p>
            <CategoryCompare data={compare} symbol={symbol} rangeLabel={bounds.label} />
          </section>

          {/* The actual purchases behind the totals */}
          {purchases.length > 0 && (
            <section className="sect">
              <h2 className="text-[19px] font-semibold">Biggest purchases</h2>
              <p className="mb-4 text-xs text-gray-500 dark:text-gray-400">{bounds.label}</p>
              <div className="space-y-1">
                {purchases.map((pp) => (
                  <div key={pp.id} className="flex items-center gap-3 py-1.5">
                    <div
                      className="cat-ico"
                      style={{ "--cat": pp.color }}
                    >
                      {pp.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-50">
                        {pp.note || pp.name}
                      </p>
                      <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                        {pp.name} · {shortDay(pp.ts)}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-gray-900 dark:text-gray-50">
                      {fitMoney(pp.amount, symbol, 10)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {tab === "trends" && (
        <div className="stagger">
          <Display label={`Spent, ${bounds.label}`} cents={rangeTotal} status={<SyncStatus sync={sync} />} sub={{ symbol, text: budgetLine }}>
            <div>
              <HistoryChart data={history} symbol={symbol} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-mute">
              <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: "var(--bar)" }} /> within budget</span>
              <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: DANGER }} /> over budget</span>
              <span className="flex items-center gap-1.5">
                <svg width="16" height="6" aria-hidden="true"><line x1="0" y1="3" x2="16" y2="3" stroke="var(--mute)" strokeWidth="2" strokeDasharray="4 3" /></svg>
                budget
              </span>
            </div>
          </Display>
          <RangeTabs mode={mode} setMode={setMode} />

          {/* Spend by day — avg per weekday, over the selected range */}
          <section className="sect">
            <h2 className="mb-1 text-[19px] font-semibold">Spend by day</h2>
            <p className="mb-3 text-xs text-gray-500 dark:text-gray-400">
              Average of the days you actually spent · {bounds.label}
            </p>
            {heat.rows.length < 2 ? (
              <div className="rounded-2xl px-4 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
                Keep logging across more days — your weekly pattern shows up here.
              </div>
            ) : (
              <>
                <div className="flex items-end gap-2" style={{ height: 132 }}>
                  {heat.rows.map((r) => {
                    const h = (r.avg / heat.max) * 100;
                    const isMax = r.avg === heat.max;
                    return (
                      <div
                        key={r.off}
                        title={`${r.label}: ${formatMoney(r.avg, symbol)} average across ${r.days} spending day${r.days === 1 ? "" : "s"}`}
                        className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                      >
                        <span
                          className="mb-1 whitespace-nowrap text-[11px] font-semibold"
                          style={{ color: isMax ? "var(--ink)" : "var(--mute)" }}
                        >
                          {fitMoney(r.avg, symbol, heat.rows.length > 5 ? 6 : 8)}
                        </span>
                        <div className="bar-in w-full rounded-[10px]" style={{
                          height: `${Math.max(h, 8)}%`,
                          backgroundColor: isMax ? "var(--bar)" : "var(--bar-quiet)",
                        }} />
                        <span className="mt-1.5 text-[11px] font-semibold text-gray-500 dark:text-gray-400">{r.label}</span>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  {heat.spendingDays} spending day{heat.spendingDays === 1 ? "" : "s"} ·
                  {" "}days with nothing logged are left out
                </p>
              </>
            )}
          </section>

          {/* Time of day */}
          <section className="sect">
            <h2 className="mb-1 text-[19px] font-semibold">Time of day</h2>
            <p className="mb-4 text-xs text-gray-500 dark:text-gray-400">
              When money leaves · {bounds.label}
            </p>
            <TimeOfDayChart data={tod} symbol={symbol} />
          </section>

          {/* Range summary */}
          <section className="mt-6">
            <h2 className="mb-3 px-1 text-[19px] font-semibold">This range at a glance</h2>
            <div className="grid grid-cols-2 gap-3">
              <Fact label="Total spent" value={fitMoney(rangeTotal, symbol)} sub={bounds.label} />
              <Fact label="Budgeted" value={fitMoney(rangeBudget, symbol)} sub={bounds.label} />
              <Fact label={rangeOver > 0 ? "Over by" : "Under by"} value={fitMoney(Math.abs(rangeOver), symbol)}
                accent={rangeOver > 0 ? DANGER : "var(--good)"} sub="vs budget" />
              <Fact label="Purchases" value={`${catStats.count}`}
                sub={catStats.count ? `avg ${fitMoney(Math.round(catStats.total / catStats.count), symbol, 9)}` : "none yet"} />
            </div>
          </section>
        </div>
      )}

      {tab === "saved" && (
        <div className="stagger">
          <SavingsView
            rangeTabs={<RangeTabs mode={mode} setMode={setMode} />}
            status={<SyncStatus sync={sync} />}
            ledger={ledger}
            rangeRows={ledgerRows}
            rangeLabel={bounds.label}
            symbol={symbol}
          />
        </div>
      )}

      {/* Share options, shown before the system share sheet */}
      {shareOpen && shareData && (
        <ShareSheet data={shareData} symbol={symbol} onClose={() => setShareOpen(false)} />
      )}

      {/* Adjust this week's budget */}
      {adjustOpen && (
        <Modal title="Adjust this week's budget" onClose={() => setAdjustOpen(false)}>
          <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">
            Set a one-off allowance for this week. Other weeks keep the default of {formatMoney(settings.weeklyAllowance, symbol)}.
          </p>
          <div className="field flex items-center px-3">
            <span className="text-gray-400">{symbol}</span>
            <input autoFocus type="text" inputMode="decimal" value={draft} onChange={(e) => setDraft(e.target.value)}
              className="w-full bg-transparent px-2 py-3 text-right text-lg font-semibold tabular-nums text-gray-900 focus:outline-none dark:text-gray-50" />
          </div>
          <div className="mt-4 space-y-2">
            <button onClick={() => { onSetWeekAllowance(curKey, parseAmount(draft)); setAdjustOpen(false); }}
              className="btn btn-go w-full py-3.5 text-base font-semibold">Save this week's budget</button>
            {hasOverride && (
              <button onClick={() => { onSetWeekAllowance(curKey, null); setAdjustOpen(false); }}
                className="w-full rounded-2xl py-3 text-base font-medium text-gray-500 dark:text-gray-400">Reset to default</button>
            )}
          </div>
        </Modal>
      )}

      {/* Edit spend days */}
      {daysOpen && (
        <Modal title="Spend days this week" onClose={() => setDaysOpen(false)}>
          <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">
            How many days will you actually spend this week? Your daily limit splits the remaining budget across the days left. Default ({defaultSpendDays}/week) is in Settings.
          </p>
          <div className="flex items-center justify-center gap-6">
            <button onClick={() => setDaysDraft((dd) => Math.max(1, dd - 1))} className="btn flex h-12 w-12 items-center justify-center text-2xl font-bold">−</button>
            <div className="w-16 text-center">
              <div className="text-4xl font-extrabold tracking-tight text-gray-900 dark:text-gray-50">{daysDraft}</div>
              <div className="text-xs text-gray-400">days</div>
            </div>
            <button onClick={() => setDaysDraft((dd) => Math.min(7, dd + 1))} className="btn flex h-12 w-12 items-center justify-center text-2xl font-bold">+</button>
          </div>
          <div className="mt-5 space-y-2">
            <button onClick={() => { onSetWeekSpendDays(curKey, daysDraft); setDaysOpen(false); }}
              className="btn btn-go w-full py-3.5 text-base font-semibold">Save for this week</button>
            {hasDaysOverride && (
              <button onClick={() => { onSetWeekSpendDays(curKey, null); setDaysOpen(false); }}
                className="w-full rounded-2xl py-3 text-base font-medium text-gray-500 dark:text-gray-400">Use default ({defaultSpendDays})</button>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
