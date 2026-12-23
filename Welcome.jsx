import { useState } from "react";

/**
 * Auth gate shown when no account key is stored on the device.
 * The user either logs in with an existing key or creates a new account.
 * (We never auto-create — that would fill the database with empty rows.)
 */
export default function Welcome({ onSignIn, onCreate, error }) {
  const [mode, setMode] = useState(null); // null | "login"
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);

  async function submitLogin() {
    if (!key.trim() || busy) return;
    setBusy(true);
    await onSignIn(key.trim());
    setBusy(false);
  }
  async function create() {
    if (busy) return;
    setBusy(true);
    await onCreate();
    setBusy(false);
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
      <div className="hero mt-[calc(1rem+env(safe-area-inset-top))] flex flex-1 flex-col justify-between p-6" style={{ "--hero": "var(--hero-good)" }}>
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[color:var(--hero-ink)] text-3xl font-semibold text-[color:var(--hero-good)]">
            ₱
          </div>
          <div>
          <h1 className="text-[clamp(4rem,23vw,6.25rem)] font-semibold !leading-[0.95] tracking-tighter">
            budge·
          </h1>
          <p className="mt-4 text-[17px] font-medium">
            Make it to Friday. No email, no password, just an account key.
          </p>
          </div>
      </div>

      <div className="pt-6">

        {mode === "login" ? (
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-300">
              Account key
            </label>
            <input
              autoFocus
              value={key}
              onChange={(e) => setKey(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submitLogin()}
              placeholder="paste your key"
              className="field w-full px-3 py-3 font-mono text-sm"
            />
            {error && <p className="mt-2 text-sm text-bad">{error}</p>}
            <button
              disabled={!key.trim() || busy}
              onClick={submitLogin}
              className={`mt-4 w-full rounded-2xl py-3.5 text-base font-semibold transition ${
                key.trim() && !busy
                  ? "btn btn-go"
                  : "btn-off"
              }`}
            >
              {busy ? "Loading…" : "Log in"}
            </button>
            <button
              onClick={() => setMode(null)}
              className="mt-2 w-full rounded-2xl py-3 text-sm font-medium text-gray-500 dark:text-gray-400"
            >
              Back
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <button
              disabled={busy}
              onClick={create}
              className="btn btn-on w-full py-4 text-base font-semibold disabled:opacity-60"
            >
              {busy ? "Creating…" : "Create new account"}
            </button>
            <button
              disabled={busy}
              onClick={() => setMode("login")}
              className="btn w-full py-4 text-base font-semibold"
            >
              I have an account key
            </button>
            <p className="px-2 pt-2 text-center text-sm text-mute">
              Your key is the only way back into your data — you'll be able to copy and save it from
              Settings. There's no password recovery.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
