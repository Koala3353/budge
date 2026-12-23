/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./*.{js,jsx}"],
  // `dark` class on <html>, set before first paint by the script in index.html
  // (and by theme.js afterwards). See index.css.
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Green. The main action on a screen; use .btn-go for buttons.
        accent: {
          DEFAULT: "rgb(var(--accent) / <alpha-value>)",
          ink: "rgb(var(--accent-ink) / <alpha-value>)",
        },
        "on-accent": "rgb(var(--on-accent) / <alpha-value>)",
        page: "var(--page)",
        edge: "var(--edge)",
        card: "var(--card)",
        fill: "var(--fill)",
        mute: "var(--mute)",
        // Money status: under budget, over pace, over budget.
        good: "var(--good)",
        warn: "var(--warn)",
        bad: "var(--bad)",
        "good-soft": "var(--good-soft)",
        "warn-soft": "var(--warn-soft)",
        "bad-soft": "var(--bad-soft)",
        "on-status": "var(--on-status)",
        gray: Object.fromEntries(
          [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((k) => [k, `rgb(var(--g-${k}) / <alpha-value>)`])
        ),
      },
      borderColor: { DEFAULT: "var(--edge)" },
      divideColor: { DEFAULT: "var(--edge)" },
      fontFamily: {
        sans: ['"Geist"', "-apple-system", "BlinkMacSystemFont", "system-ui", '"Segoe UI"', "Roboto", "sans-serif"],
      },
      letterSpacing: { tight: "-0.035em", tighter: "-0.045em" },
      transitionDuration: { DEFAULT: "200ms" },
      transitionTimingFunction: {
        DEFAULT: "cubic-bezier(0.23, 1, 0.32, 1)", // strong ease-out
        out: "cubic-bezier(0.23, 1, 0.32, 1)",
        drawer: "cubic-bezier(0.32, 0.72, 0, 1)",
      },
    },
  },
  plugins: [],
};
