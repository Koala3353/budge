import { useState } from "react";
import { formatMoney, formatTime, dayLabel } from "./budget.js";
import { fitMoney } from "./ringFormat.js";
import EditSheet from "./EditSheet.jsx";

/** Group transactions (newest first) into day buckets keyed by label. */
function groupByDay(transactions) {
  const sorted = [...transactions].sort((a, b) => b.ts - a.ts);
  const groups = [];
  let current = null;
  for (const t of sorted) {
    const label = dayLabel(t.ts);
    if (!current || current.label !== label) {
      current = { label, items: [] };
      groups.push(current);
    }
    current.items.push(t);
  }
  return groups;
}

export default function History({ categories, transactions, settings, onSave, onDelete }) {
  const symbol = settings.currencySymbol;
  const [selected, setSelected] = useState(null);
  const catById = (id) => categories.find((c) => c.id === id);
  const groups = groupByDay(transactions);

  return (
    <div className="min-h-full px-4 pb-4">
      <header className="pt-[calc(1.5rem+env(safe-area-inset-top))] pb-2">
        <h1 className="text-[40px] font-semibold">History</h1>
        <p className="mt-1 text-[15px] text-mute">
          {transactions.length === 0
            ? "Everything you log lands here."
            : `${transactions.length.toLocaleString("en-US")} ${transactions.length === 1 ? "entry" : "entries"}. Tap one to change it.`}
        </p>
      </header>

      {transactions.length === 0 ? (
        <div className="py-12 text-center text-[15px] text-mute">
          No transactions yet. Logged expenses will appear here.
        </div>
      ) : (
        <div className="space-y-3 pt-2">
          {groups.map((g) => (
            <section key={g.label}>
              {/* Sticky date header */}
              <h2 className="sticky top-0 z-10 -mx-4 flex items-baseline justify-between bg-page px-4 pb-1.5 pt-[calc(0.625rem+env(safe-area-inset-top))] text-[17px] font-bold">
                <span>{g.label}</span>
                <span>{fitMoney(g.items.reduce((n, t) => n + t.amount, 0), symbol, 11)}</span>
              </h2>
              <div className="space-y-1">
                {g.items.map((t) => {
                  const c = catById(t.categoryId);
                  return (
                    <button
                      key={t.id}
                      onClick={() => setSelected(t)}
                      className="flex min-h-[62px] w-full items-center gap-3 py-2.5 text-left active:opacity-60"
                    >
                      <span
                        className="cat-ico"
                        style={{ "--cat": c?.color || "#B9C3CC" }}
                      >
                        {c?.icon || "💸"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold text-gray-900 dark:text-gray-50">
                          {c?.name || "Uncategorized"}
                        </div>
                        {t.note && (
                          <div className="truncate text-sm text-gray-500 dark:text-gray-400">
                            {t.note}
                          </div>
                        )}
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="font-semibold tabular-nums text-gray-900 dark:text-gray-50">
                          {fitMoney(t.amount, symbol, 10)}
                        </div>
                        <div className="text-sm text-mute">{formatTime(t.ts)}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {selected && (
        <EditSheet
          key={selected.id}
          tx={selected}
          categories={categories}
          symbol={symbol}
          weekStartDay={settings.weekStartDay}
          onClose={() => setSelected(null)}
          onSave={(tx) => {
            onSave?.(tx);
            setSelected(null);
          }}
          onDelete={(tx) => {
            onDelete?.(tx);
            setSelected(null);
          }}
        />
      )}
    </div>
  );
}
