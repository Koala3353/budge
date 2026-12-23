import { formatMoney } from "./budget.js";
import { fitMoney } from "./ringFormat.js";

/** Tiny weekly-trend sparkline — shape only, the numbers live in the row. */
function Spark({ series }) {
  const n = series.length;
  if (n < 2) return null;
  const max = Math.max(1, ...series);
  const W = 41; // the end dot needs 3px of its own
  const H = 20;
  const pts = series
    .map((v, i) => `${(i / (n - 1)) * W},${H - (v / max) * (H - 2) - 1}`)
    .join(" ");
  return (
    <svg width={W + 3} height={H} viewBox={`0 0 ${W + 3} ${H}`} className="shrink-0 overflow-visible" aria-hidden="true">
      <polyline points={pts} fill="none" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" opacity="0.8" />
      <circle cx={W} cy={H - (series[n - 1] / max) * (H - 2) - 1} r="2.2" fill="var(--ink)" />
    </svg>
  );
}

/**
 * What's behind each category's total (the display above shows the totals): how
 * many purchases made it up, the average one, the direction of travel within
 * the range, and its shape over time.
 */
export default function CategoryDetail({ stats, series, seriesLabel, symbol }) {
  const { rows, total, count } = stats;

  if (!rows.length) {
    return (
      <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">
        Nothing logged in this range yet.
      </p>
    );
  }

  return (
    <div>
      <div className="space-y-1">
      {rows.map((r) => (
        <div key={r.categoryId} className="flex min-h-[62px] items-center gap-3 py-2">
          <span
            aria-hidden="true"
            className="cat-ico"
            style={{ "--cat": r.color }}
          >
            {r.icon}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{r.name}</p>
            <p className="truncate text-sm text-mute">{r.count}× · avg {fitMoney(r.avg, symbol, 8)}</p>
          </div>
          {r.change != null && (
            <span
              className="shrink-0 text-sm font-bold"
              style={{ color: r.change > 0 ? "var(--warn)" : "var(--good)" }}
              title={`${r.change >= 0 ? "Up" : "Down"} ${Math.abs(r.change)}% vs the first half of this range`}
            >
              {r.change >= 0 ? "↑" : "↓"}
              {Math.abs(r.change)}%
            </span>
          )}
          {series?.[r.categoryId] && (
            <span className="hidden min-[360px]:block">
              <Spark series={series[r.categoryId]} />
            </span>
          )}
        </div>
      ))}
      </div>

      <p className="border-t border-gray-100 pt-3 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
        {formatMoney(total, symbol)} across {count} purchase{count === 1 ? "" : "s"} ·{" "}
        {rows.length} categor{rows.length === 1 ? "y" : "ies"}
        {seriesLabel && <span>{" · "}line = {seriesLabel}</span>}
      </p>
    </div>
  );
}
