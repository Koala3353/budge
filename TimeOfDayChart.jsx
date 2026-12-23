import { formatMoney } from "./budget.js";
import { fitMoney } from "./ringFormat.js";

/**
 * When in the day money leaves. Horizontal bars because the block names are
 * long — reading them sideways under a vertical bar is worse than reading them
 * in a row. The value sits at the end of its own bar, so there's no legend and
 * no hover to discover: everything is on the page at rest.
 */
export default function TimeOfDayChart({ data, symbol }) {
  const { rows, total, max, top } = data;

  if (total === 0) {
    return (
      <div className="rounded-2xl px-4 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
        No spending in this range yet.
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {rows.map((r) => {
        const isTop = top && r.key === top.key && r.amount > 0;
        return (
          <div key={r.key} className="flex items-center gap-3">
            <div className="w-[96px] shrink-0">
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {r.icon} {r.label}
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">{r.hint}</p>
            </div>
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <div className="h-5 flex-1 overflow-hidden rounded-full bg-fill">
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${Math.max((r.amount / max) * 100, r.amount > 0 ? 3 : 0)}%`,
                    backgroundColor: isTop ? "var(--bar)" : "var(--bar-quiet)",
                  }}
                />
              </div>
              <span className="w-[68px] shrink-0 text-right text-xs font-semibold tabular-nums text-gray-900 dark:text-gray-50">
                {fitMoney(r.amount, symbol, 9)}
              </span>
            </div>
          </div>
        );
      })}
      <p className="pt-1 text-xs text-gray-500 dark:text-gray-400">
        {top && top.amount > 0
          ? `Heaviest block: ${top.label.toLowerCase()} · ${Math.round((top.amount / total) * 100)}% of spend`
          : "—"}
      </p>
    </div>
  );
}
