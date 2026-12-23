import { useState } from "react";
import { formatMoney } from "./budget.js";
import { fitMoney } from "./ringFormat.js";
import RingAmount from "./RingAmount.jsx";
import { cumulativeNet, weekOutcomes } from "./insights.js";

const GOOD = "var(--good)";
const BAD = "var(--bad)";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const short = (ts) => {
  const d = new Date(ts);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
};

/**
 * Week-by-week budget minus spend, as a diverging chart: kept above the line,
 * overspent below it. Polarity is the whole point of this view, so the zero
 * baseline is drawn solid and sits wherever the data puts it — bars are never
 * rescaled to hide which side of it you're on.
 */
function DivergingWeeks({ rows, symbol }) {
  const n = rows.length;
  const [sel, setSel] = useState(null);
  const selIdx = sel != null && sel < n ? sel : n - 1;
  const picked = rows[selIdx];

  const VBW = 340;
  const VBH = 170;
  const AXIS_B = 20;
  const plotH = VBH - AXIS_B;
  const maxUp = Math.max(0, ...rows.map((r) => r.net));
  const maxDown = Math.max(0, ...rows.map((r) => -r.net));
  const span = Math.max(1, maxUp + maxDown);
  // Zero sits proportionally, so a run of only-good weeks doesn't fake a baseline
  // halfway up the chart.
  const zeroY = (maxUp / span) * plotH;
  const slot = VBW / n;
  const bw = Math.min(slot * 0.6, 26);

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold text-gray-900 dark:text-gray-50">
          Week of {short(picked.start)}
          <span
            className="ml-2 whitespace-nowrap tabular-nums"
            style={{ color: picked.net >= 0 ? GOOD : BAD }}
          >
            {picked.net >= 0 ? "+" : "−"}
            {fitMoney(Math.abs(picked.net), symbol, 10)}
          </span>
        </span>
        <span className="shrink-0 text-xs font-medium text-gray-500 dark:text-gray-400">
          {fitMoney(picked.spent, symbol, 9)} of {fitMoney(picked.allowance, symbol, 9)}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${VBW} ${VBH}`}
        width="100%"
        role="img"
        aria-label={`Kept or overspent each week. Week of ${short(picked.start)}: ${
          picked.net >= 0 ? "kept" : "over by"
        } ${formatMoney(Math.abs(picked.net), symbol)}`}
      >
        {rows.map((r, i) => {
          const slotX = i * slot;
          const x = slotX + (slot - bw) / 2;
          const h = Math.max((Math.abs(r.net) / span) * plotH, r.net === 0 ? 0 : 2);
          const up = r.net >= 0;
          const y = up ? zeroY - h : zeroY;
          const isSel = i === selIdx;
          return (
            <g key={r.start} onClick={() => setSel(i)} style={{ cursor: "pointer" }}>
              <rect x={slotX} y={0} width={slot} height={plotH} fill="transparent" />
              <title>
                {short(r.start)}: {up ? "kept" : "over by"} {formatMoney(Math.abs(r.net), symbol)}
              </title>
              <rect
                x={x}
                y={y}
                width={bw}
                height={h}
                // Rounded at the data end only; the baseline end stays square.
                rx={3}
                fill={up ? GOOD : BAD}
                opacity={isSel ? 1 : 0.35}
              />
              {/* square off the baseline end again */}
              <rect x={x} y={up ? zeroY - 3 : zeroY} width={bw} height={3} fill={up ? GOOD : BAD} opacity={isSel ? 1 : 0.35} />
              {isSel && (
                <text
                  x={x + bw / 2}
                  y={VBH - 6}
                  textAnchor="middle"
                  className="fill-gray-900 dark:fill-gray-50"
                  style={{ fontSize: 10.5, fontWeight: 700 }}
                >
                  {short(r.start)}
                </text>
              )}
            </g>
          );
        })}
        {/* zero baseline, drawn last so it sits on top of every bar */}
        <line x1="0" x2={VBW} y1={zeroY} y2={zeroY} className="stroke-gray-400 dark:stroke-gray-500" strokeWidth="1" />
      </svg>
      <p className="mt-1 text-center text-xs text-gray-500 dark:text-gray-400">Tap a week to read it</p>
    </div>
  );
}

/**
 * The "am I actually up?" view. The headline is all-time and deliberately nets
 * overspending off savings — counting only the good weeks is what made the old
 * "Saved so far" number flattering and wrong.
 */
export default function SavingsView({ ledger, symbol, rangeRows, rangeLabel, rangeTabs, status }) {
  const { saved, overspent, net, weeks, best, worst, current } = ledger;
  const up = net >= 0;

  if (!weeks) {
    return (
      <section className="sect !mt-5">
        <h1 className="text-[15px] font-medium tracking-normal text-mute">Saved</h1>
        <p className="mt-1 text-[17px]">
          No completed weeks yet. Once your first week wraps up, what you kept (or went over)
          starts adding up here.
        </p>
      </section>
    );
  }

  return (
    <>
      <header className="px-1 pt-5">
        <div className="flex min-h-[24px] items-center justify-between gap-3">
          <h1 className="min-w-0 truncate text-[15px] font-medium tracking-normal text-mute">
            {up ? "Net kept" : "Net down"}, {weeks} completed week{weeks === 1 ? "" : "s"}
          </h1>
          {status}
        </div>
        <div className="w-full">
          <RingAmount cents={Math.abs(net)} symbol={symbol} max={58} min={28} className="font-semibold tracking-tighter" style={{ color: up ? GOOD : BAD }} />
        </div>
        <p className="mt-1 text-[15px] text-mute">
          {up
            ? "Budget minus spending, every week so far. You're ahead."
            : "Budget minus spending, every week so far. Over-budget weeks outweigh what you kept."}
        </p>
      </header>
      <section className="sect !mt-5">
        {rangeRows.length > 0 ? (
          <DivergingWeeks rows={rangeRows} symbol={symbol} />
        ) : (
          <p className="text-[15px]">Nothing to plot: {rangeLabel} holds no completed weeks yet. Pick a longer range.</p>
        )}
      </section>
      {rangeTabs}

      <section className="sect">
        <div className="space-y-1">
          <Row label="Put aside" hint="on under-budget weeks" value={fitMoney(saved, symbol, 9)} color={GOOD} />
          <Row label="Spent over" hint="on over-budget weeks" value={fitMoney(overspent, symbol, 9)} color={BAD} />
          {current && current.count > 0 && (
            <Row
              label="This week so far"
              hint="not counted until it ends"
              value={`${current.net >= 0 ? "+" : "−"}${fitMoney(Math.abs(current.net), symbol, 10)}`}
              color={current.net >= 0 ? GOOD : BAD}
            />
          )}
        </div>
      </section>

      {rangeRows.length > 1 && (
        <section className="sect">
          <h2 className="text-[19px] font-semibold">Running total</h2>
          <p className="mb-4 text-xs text-gray-500 dark:text-gray-400">
            Where the net has been heading, week by week · {rangeLabel}
          </p>
          <RunningTotal rows={rangeRows} symbol={symbol} />
        </section>
      )}

      {rangeRows.length > 0 && (
        <section className="sect">
          <h2 className="text-[19px] font-semibold">How your weeks went</h2>
          <p className="mb-4 text-xs text-gray-500 dark:text-gray-400">
            {rangeRows.length} completed week{rangeRows.length === 1 ? "" : "s"} · {rangeLabel}
          </p>
          <Outcomes rows={rangeRows} symbol={symbol} />
        </section>
      )}

      <section className="sect">
        <h2 className="mb-3 text-[19px] font-semibold">Your extremes</h2>
        <div className="space-y-1">
          {[
            ["Best week", short(best.start), best.net],
            ["Worst week", short(worst.start), worst.net],
            ["Average week", null, Math.round(net / weeks)],
          ].map(([label, hint, v]) => (
            <Row key={label} label={label} hint={hint} value={`${v >= 0 ? "+" : "−"}${fitMoney(Math.abs(v), symbol, 10)}`} color={v >= 0 ? GOOD : BAD} />
          ))}
        </div>
      </section>
    </>
  );
}

/**
 * The running total, which the per-week bars can't show: a run of small
 * overspends and one big saving look similar bar-by-bar but land in completely
 * different places. The zero line is drawn solid — crossing it is the event
 * this chart exists to make obvious.
 */
function RunningTotal({ rows, symbol }) {
  const { points, min, max, final, peak, fromPeak } = cumulativeNet(rows);
  const VBW = 340;
  const VBH = 132;
  const PAD_B = 18;
  const plotH = VBH - PAD_B;
  const span = Math.max(1, max - min);
  const y = (v) => plotH - ((v - min) / span) * plotH;
  const x = (i) => (points.length === 1 ? VBW / 2 : (i / (points.length - 1)) * VBW);
  const zeroY = y(0);
  const up = final >= 0;
  const line = points.map((p, i) => `${i ? "L" : "M"} ${x(i).toFixed(1)} ${y(p.cum).toFixed(1)}`).join(" ");
  const area = `${line} L ${x(points.length - 1).toFixed(1)} ${zeroY.toFixed(1)} L ${x(0).toFixed(1)} ${zeroY.toFixed(1)} Z`;

  return (
    <div>
      <svg
        viewBox={`0 0 ${VBW} ${VBH}`}
        width="100%"
        className="overflow-visible"
        role="img"
        aria-label={`Running total, ending at ${formatMoney(final, symbol)}`}
      >
        <path d={area} fill={up ? GOOD : BAD} opacity="0.12" />
        <line x1="0" x2={VBW} y1={zeroY} y2={zeroY} className="stroke-gray-400 dark:stroke-gray-500" strokeWidth="1" />
        <path d={line} fill="none" stroke={up ? GOOD : BAD} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(points.length - 1)} cy={y(final)} r="5" fill={up ? GOOD : BAD} />
        <text x="2" y={zeroY + 12 > plotH ? zeroY - 5 : zeroY + 12} style={{ fontSize: 10.5, paintOrder: "stroke", stroke: "var(--card)", strokeWidth: 4 }} className="fill-gray-500 dark:fill-gray-400">
          break even
        </text>
        <text x={VBW} y={VBH - 5} textAnchor="end" style={{ fontSize: 10.5, fontWeight: 700 }} className="fill-gray-900 dark:fill-gray-50">
          {short(points[points.length - 1].start)}
        </text>
        <text x="0" y={VBH - 5} style={{ fontSize: 10.5 }} className="fill-gray-500 dark:fill-gray-400">
          {short(points[0].start)}
        </text>
      </svg>
      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        ends at{" "}
        <span style={{ color: up ? GOOD : BAD }}>
          {up ? "+" : "−"}{fitMoney(Math.abs(final), symbol, 10)}
        </span>
        {fromPeak < 0 && (
          <> · {fitMoney(Math.abs(fromPeak), symbol, 9)} below its peak of {fitMoney(peak, symbol, 9)}</>
        )}
      </p>
    </div>
  );
}

/** Under vs over at a glance, plus the longest run of each and a typical week. */
function Outcomes({ rows, symbol }) {
  const o = weekOutcomes(rows);
  const bar = (n) => (o.total ? (n / o.total) * 100 : 0);
  return (
    <div>
      <div className="flex h-7 overflow-hidden rounded-full">
        {o.under > 0 && (
          <div className="flex items-center justify-center" style={{ width: `${bar(o.under)}%`, backgroundColor: GOOD }}>
            <span className="px-1 text-[11px] font-bold text-on-status">{o.under}</span>
          </div>
        )}
        {o.over > 0 && (
          <div className="flex items-center justify-center" style={{ width: `${bar(o.over)}%`, backgroundColor: BAD }}>
            <span className="px-1 text-[11px] font-bold text-on-status">{o.over}</span>
          </div>
        )}
      </div>
      <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
        <span className="font-semibold" style={{ color: GOOD }}>{o.pctUnder}%</span> of your weeks
        finished under budget — {o.under} under, {o.over} over.
      </p>
      <div className="space-y-1 mt-3">
        <Row label="Longest run under" value={`${o.bestRun} wk`} color={GOOD} />
        {o.worstRun > 0 && <Row label="Longest run over" value={`${o.worstRun} wk`} color={BAD} />}
        <Row
          label="Typical week"
          value={`${o.median >= 0 ? "+" : "−"}${fitMoney(Math.abs(o.median), symbol, 10)}`}
          color={o.median >= 0 ? GOOD : BAD}
          hint="median"
        />
      </div>
    </div>
  );
}

function Row({ label, value, color, hint }) {
  return (
    <div className="flex min-h-[52px] items-center justify-between gap-4 py-2">
      <span className="min-w-0">
        <span className="block font-medium">{label}</span>
        {hint && <span className="block text-sm text-mute">{hint}</span>}
      </span>
      <span className="shrink-0 text-lg font-semibold tracking-tight" style={{ color }}>
        {value}
      </span>
    </div>
  );
}
