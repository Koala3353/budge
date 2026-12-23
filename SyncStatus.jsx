import { useEffect, useRef, useState } from "react";

/**
 * Compact sync indicator for the main screens. Stays silent when everything is
 * synced (no clutter); shows "Saving…" while a push is in flight, a brief
 * "Saved" confirmation, and a persistent "Offline" when a push failed — in
 * which case the change is still safe locally and will sync on reconnect.
 *
 * `inherit` takes the surrounding text colour (for the bright hero card).
 * `sync` comes from App: "idle" | "saving" | "saved" | "error".
 */
export default function SyncStatus({ sync, inherit = false }) {
  const prev = useRef(sync);
  const [savedVisible, setSavedVisible] = useState(false);

  useEffect(() => {
    let t;
    if (sync === "saved" && prev.current !== "saved") {
      setSavedVisible(true);
      t = setTimeout(() => setSavedVisible(false), 2000); // confirm, then fade out
    }
    prev.current = sync;
    return () => t && clearTimeout(t);
  }, [sync]);

  let dot, label, cls, pulse;
  if (sync === "saving") {
    dot = "var(--mute)"; label = "Saving…"; cls = "text-mute"; pulse = true;
  } else if (sync === "error") {
    dot = "var(--warn)"; label = "Offline"; cls = "text-warn";
  } else if (sync === "saved" && savedVisible) {
    dot = "var(--good)"; label = "Saved"; cls = "text-good";
  } else {
    return null; // idle / long-since-synced → show nothing
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium ${inherit ? "" : cls}`}
      role="status"
      aria-live="polite"
      title={sync === "error" ? "Offline — your changes are saved and will sync when you reconnect" : label}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${pulse ? "animate-pulse" : ""}`}
        style={{ backgroundColor: inherit ? "currentColor" : dot }}
      />
      {label}
    </span>
  );
}
