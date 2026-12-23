import { fitMoney } from "./ringFormat.js";

/**
 * The week at a glance, inside the Overview hero. Solid = what each day cost.
 * Faded = what each spend day still ahead can cost (the daily limit), so both
 * share one scale and "am I spending more than I have per day" is a comparison
 * you can see. Labels carry every value; colour carries none.
 */
export default function WeekBars({ days, symbol }) {
  const max = Math.max(1, ...days.map((d) => d.amount));
  return (
    <div className="mt-5 flex h-[9rem] items-end gap-1.5">
      {days.map((d, i) => (
        <div key={d.ts} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5 text-[13px] font-medium">
          <span className="whitespace-nowrap font-semibold">{d.amount > 0 ? fitMoney(d.amount, symbol, days.length > 5 ? 5 : 6) : d.ahead ? "" : "–"}</span>
          <div
            className="bar-in w-full rounded-[14px]"
            style={{
              height: d.amount > 0 ? `${Math.max((d.amount / max) * 66, 7)}%` : "7%",
              backgroundColor: "var(--hero-ink)",
              opacity: d.ahead ? 0.16 : d.amount > 0 ? 1 : 0.3,
              animationDelay: `${120 + i * 40}ms`,
            }}
          />
          <span className={d.isToday ? "font-bold" : ""}>{d.isToday ? "Today" : d.label}</span>
        </div>
      ))}
    </div>
  );
}
