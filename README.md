<div align="center">

<img src="public/icon-192.png" width="88" alt="budge· app icon">

# budge·

**Make it to Friday.** A free weekly allowance tracker for students.

[**Open the app →**](https://koala3353.github.io/budge/)

<img src="docs/hero.webp" width="900" alt="Three budge· screens: logging ₱185 for food, the Overview dashboard in light mode, and the same dashboard in dark mode">

</div>

budge· opens straight to a keypad. Type an amount, tap a category, press Save. The dashboard then tells you what's left this week and how much you can spend per day until it resets.

There's no email or password, no bank link and no ads. It installs to your home screen and works offline.

## Screens

| Log | Overview | Categories |
| :---: | :---: | :---: |
| <img src="docs/log.webp" width="250" alt="Log screen with the amount ₱185, category chips, a note field and a number pad"> | <img src="docs/overview.webp" width="250" alt="Overview showing ₱1,201.10 left this week, on track, with a bar for each day"> | <img src="docs/categories.webp" width="250" alt="Categories showing spending over five weeks ranked from Food to Other"> |
| Amount, category, Save. | What's left, and your daily limit. | Where the money goes. |

| Trends | Saved | History |
| :---: | :---: | :---: |
| <img src="docs/trends.webp" width="250" alt="Trends showing weekly totals against the budget line, and average spend by weekday"> | <img src="docs/saved.webp" width="250" alt="Saved showing ₱1,503.15 net kept over nine completed weeks"> | <img src="docs/history.webp" width="250" alt="History listing entries grouped by day with daily totals"> |
| Spending over time, by weekday and time of day. | Whether you're up or down overall. | Every entry. Tap one to edit it. |

<sub>Screenshots use demo data.</sub>

## Features

- **Weekly budget that adapts.** Your daily limit is what's left divided by the spend days you have left. Spend days are the days you actually spend on, such as 5 school days.
- **Status you can read at a glance.** The Overview card is green when you're on track, amber when you're over pace and red when you're over budget. A label always says the same in words.
- **One-off weeks.** Change the budget or spend days for a single week without touching your defaults.
- **Honest savings.** Weeks you went over are subtracted from weeks you came in under, so the total can be negative.
- **Offline logging.** Entries are saved on your device and sync when you're back online. Changes from two devices are combined, so neither overwrites the other.
- **Your setup.** Custom categories, currency symbol, week start, light or dark mode, and how much detail the dashboard shows.
- **Shareable recap** of last week, plus JSON export and import for backups.

## Install it on your phone

- **iPhone:** open the [app](https://koala3353.github.io/budge/) in Safari, then Share → **Add to Home Screen**.
- **Android:** open it in Chrome, then menu → **Add to Home screen** or **Install app**.

> [!IMPORTANT]
> Your account is a private key, found in **Settings → Account**. Save a copy. It's how you sign in on another device, and there is no way to recover it. Anyone who has it can open your data.

## Privacy

budge· can't touch your money: every amount is something you typed in. It doesn't ask for your name, email or any contact details.

Data is encrypted in transit and at rest, but it is **not** end-to-end encrypted. Treat it as a spending log, not a vault.

## Run it locally

```bash
npm install
npm run dev
```

Then open the address Vite prints. `npm run build` writes the production app to `dist/`, and `npm run preview` serves that build. The service worker only exists in the production build, so test offline behaviour with `preview`.

> [!WARNING]
> `supabaseClient.js` points at the live database. For your own copy or for development, use your own Supabase project.

### Use your own database

1. Create a [Supabase](https://supabase.com) project.
2. Run [`supabase-schema.sql`](supabase-schema.sql) in its SQL editor.
3. Put your project URL and publishable key in [`supabaseClient.js`](supabaseClient.js).
4. Optional: run [`supabase-admin.sql`](supabase-admin.sql) for app-wide usage totals. It returns counts and sums only, and only to keys you add to the `admins` table.

### Deploy

Every push to `main` builds the app and publishes it to GitHub Pages through [`deploy.yml`](.github/workflows/deploy.yml). Asset paths are relative, so it also works under a different repo name.

## How it's built

React 18, Vite and Tailwind CSS, with Supabase for sync. Charts are drawn by hand, with no chart library.

| File | What it does |
| --- | --- |
| `App.jsx` | App state, sync and navigation |
| `QuickAdd.jsx` | The log screen |
| `Dashboard.jsx` | Overview, Categories, Trends and Saved |
| `budget.js`, `insights.js` | Budget maths and statistics |
| `store.js` | Local cache, offline queue, merging and server calls |
| `sw.template.js` | Service worker, filled in at build time by `vite.config.js` |

Two things to know before changing the code:

- Money is stored as whole **centavos**, never decimals, and formatted only when shown.
- The database table can't be read or written directly with the public key. All access goes through two functions that require the account key.

## Credits

Type is set in [Geist](https://github.com/vercel/geist-font), bundled under the [SIL Open Font License](fonts/OFL.txt).
