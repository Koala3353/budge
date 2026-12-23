import { HomeIcon, PlusIcon, ClockIcon, GearIcon, HelpIcon } from "./icons.jsx";

// Add sits dead-center, flanked by two tabs on each side.
const TABS = [
  { key: "dashboard", label: "Dashboard", Icon: HomeIcon },
  { key: "history", label: "History", Icon: ClockIcon },
  { key: "add", label: "Add", Icon: PlusIcon, emphasized: true },
  { key: "settings", label: "Settings", Icon: GearIcon },
  { key: "help", label: "Help", Icon: HelpIcon },
];

/**
 * Floating glass tab bar, clear of the home indicator. Add is a green disc;
 * the active tab is marked by a capsule that slides between slots on a
 * transform, so moving between tabs reads as one object travelling.
 */
export default function BottomNav({ view, onChange }) {
  const index = TABS.findIndex((t) => t.key === view);
  const onAdd = TABS[index]?.emphasized;

  return (
    <nav
      aria-label="Main"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-4
                 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[calc(4.75rem+env(safe-area-inset-bottom))]"
        style={{ background: "linear-gradient(to top, var(--page) 10%, transparent)" }}
      />
      <div
        className="pointer-events-auto relative flex w-full max-w-[26rem] items-stretch rounded-full p-[5px]"
        style={{
          backgroundColor: "var(--nav)",
          boxShadow: "var(--shadow-nav)",
          backdropFilter: "blur(24px) saturate(1.8)",
          WebkitBackdropFilter: "blur(24px) saturate(1.8)",
        }}
      >
        {/* Sliding active capsule: one slot wide, moved by transform only. */}
        <span
          aria-hidden="true"
          className="absolute inset-y-[5px] left-[5px] rounded-full transition-[transform,opacity] duration-[380ms] ease-out"
          style={{
            backgroundColor: "var(--fill)",
            width: "calc((100% - 10px) / 5)",
            transform: `translateX(${Math.max(index, 0) * 100}%)`,
            opacity: index < 0 || onAdd ? 0 : 1,
          }}
        />
        {TABS.map(({ key, label, Icon, emphasized }) => {
          const active = view === key;
          if (emphasized) {
            return (
              <button
                key={key}
                onClick={() => onChange(key)}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className="relative flex flex-1 items-center justify-center"
              >
                <span
                  className={`flex h-[52px] w-[52px] items-center justify-center rounded-full bg-accent text-on-accent active:scale-90`}
                >
                  <Icon size={26} />
                </span>
              </button>
            );
          }
          return (
            <button
              key={key}
              onClick={() => onChange(key)}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full active:scale-95
                ${active ? "" : "text-mute"}`}
            >
              <Icon size={22} />
              <span className={`text-[clamp(10px,3vw,12px)] font-medium leading-none tracking-[-0.01em]`}>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
