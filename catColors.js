// ---------------------------------------------------------------------------
// Category colours for display. Accounts created before the 2026 redesign
// have the old, darker defaults saved in their synced data; those are shown as
// their brighter counterparts here instead of being rewritten, so nobody's
// data changes just because the design did. Any other colour passes through.
// Every colour below carries dark text and reads on a dark card.
// ---------------------------------------------------------------------------
export const CATEGORY_COLORS = [
  "#FF9D57", "#79B4FF", "#D2A582", "#4FD3BC", "#FF93C2",
  "#C3A6FF", "#9BCF8F", "#FF8F85", "#FFC65C", "#7FDDEB", "#B9C3CC",
];

const LEGACY = {
  "#F97316": "#FF9D57",
  "#3B82F6": "#79B4FF",
  "#8B5E34": "#D2A582",
  "#8B5CF6": "#C3A6FF",
  "#EC4899": "#FF93C2",
  "#5B8C5A": "#9BCF8F",
  "#EF4444": "#FF8F85",
  "#F59E0B": "#FFC65C",
  "#14B8A6": "#7FDDEB",
  "#6B7280": "#B9C3CC",
};

/** The colour to draw a category in. School moves to teal: its old purple was
 *  too close to Transport's blue to tell apart in a chart. */
export function displayColor(c) {
  const hex = (c.color || "").toUpperCase();
  if (c.id === "school" && hex === "#8B5CF6") return "#4FD3BC";
  return LEGACY[hex] || c.color || "#B9C3CC";
}

export const withDisplayColors = (categories) =>
  categories.map((c) => ({ ...c, color: displayColor(c) }));

/** Dark or white text, whichever reads better on this fill. */
export function inkOn(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return "#11161B";
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(m[1].slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? "#11161B" : "#FFFFFF";
}
