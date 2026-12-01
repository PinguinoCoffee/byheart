export type FontId = "literary" | "modern" | "humanist" | "grotesque" | "mono" | "system";

export type Theme = {
  surface: string;
  accent: string;
  font: FontId;
};

export type FontOption = { id: FontId; name: string; stack: string; note: string };

export const FONTS: FontOption[] = [
  {
    id: "literary",
    name: "Literary",
    stack: '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif',
    note: "Warm old-style serif",
  },
  {
    id: "modern",
    name: "Modern serif",
    stack: 'Charter, "Bitstream Charter", "Sitka Text", Cambria, Georgia, serif',
    note: "Contemporary book face",
  },
  {
    id: "humanist",
    name: "Humanist",
    stack: 'Optima, Candara, "Gill Sans", "Gill Sans MT", "Trebuchet MS", sans-serif',
    note: "Soft, calligraphic sans",
  },
  {
    id: "grotesque",
    name: "Grotesque",
    stack: '"Helvetica Neue", Helvetica, Arial, "Liberation Sans", sans-serif',
    note: "Clean and neutral",
  },
  {
    id: "mono",
    name: "Monospace",
    stack: '"SF Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    note: "Typewriter feel",
  },
  {
    id: "system",
    name: "System UI",
    stack: '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif',
    note: "Your operating system's font",
  },
];

export const DEFAULT_THEME: Theme = {
  surface: "#f7f2e8",
  accent: "#b4452c",
  font: "literary",
};

export const THEME_PRESETS: Array<{ id: string; name: string; theme: Theme }> = [
  { id: "paper", name: "Paper & Rust", theme: DEFAULT_THEME },
  { id: "slate", name: "Slate & Harbour", theme: { surface: "#eef1f4", accent: "#2f4a6b", font: "modern" } },
  { id: "sage", name: "Sage & Clay", theme: { surface: "#f0f2e8", accent: "#4d6b4a", font: "humanist" } },
  { id: "midnight", name: "Midnight & Gold", theme: { surface: "#171b1f", accent: "#d0a44c", font: "literary" } },
  { id: "blush", name: "Blush & Plum", theme: { surface: "#fbf0ee", accent: "#8a3d6b", font: "modern" } },
  { id: "parchment", name: "Parchment", theme: { surface: "#f2e6cf", accent: "#7a4b21", font: "grotesque" } },
];

type RGB = [number, number, number];

export function isHexColor(value: string): boolean {
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim());
}

export function normalizeHex(value: string): string {
  const raw = value.trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(raw)) {
    return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`;
  }
  if (/^#[0-9a-f]{6}$/.test(raw)) return raw;
  return "#000000";
}

function hexToRgb(hex: string): RGB {
  const clean = normalizeHex(hex).slice(1);
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex([r, g, b]: RGB): string {
  const part = (value: number) =>
    Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, "0");
  return `#${part(r)}${part(g)}${part(b)}`;
}

function rgbToHsl([r, g, b]: RGB): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return { h, s, l };
}

function hslToRgb(h: number, s: number, l: number): RGB {
  if (s === 0) {
    const value = Math.round(l * 255);
    return [value, value, value];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const channel = (t: number) => {
    let temp = t;
    if (temp < 0) temp += 1;
    if (temp > 1) temp -= 1;
    if (temp < 1 / 6) return p + (q - p) * 6 * temp;
    if (temp < 1 / 2) return q;
    if (temp < 2 / 3) return p + (q - p) * (2 / 3 - temp) * 6;
    return p;
  };
  return [
    Math.round(channel(h + 1 / 3) * 255),
    Math.round(channel(h) * 255),
    Math.round(channel(h - 1 / 3) * 255),
  ];
}

function hslToHex(h: number, s: number, l: number): string {
  return rgbToHex(hslToRgb(h, s, Math.max(0, Math.min(1, l))));
}

function shift(hex: string, deltaLightness: number, deltaSaturation = 0): string {
  const { h, s, l } = rgbToHsl(hexToRgb(hex));
  return hslToHex(h, Math.max(0, Math.min(1, s + deltaSaturation)), l + deltaLightness);
}

export function mix(a: string, b: string, amount: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const t = Math.max(0, Math.min(1, amount));
  return rgbToHex([ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t]);
}

function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** WCAG relative luminance. */
export function luminance(hex: string): number {
  const channel = (value: number) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const bright = Math.max(la, lb);
  const dark = Math.min(la, lb);
  return (bright + 0.05) / (dark + 0.05);
}

export function isDarkSurface(theme: Theme): boolean {
  return luminance(safeHex(theme.surface, DEFAULT_THEME.surface)) <= 0.42;
}

function safeHex(value: string, fallback: string): string {
  return isHexColor(value) ? normalizeHex(value) : fallback;
}

/** Everything the stylesheet reads, derived from three choices. */
export function buildTheme(theme: Theme): Record<string, string> {
  const surface = safeHex(theme.surface, DEFAULT_THEME.surface);
  const accent = safeHex(theme.accent, DEFAULT_THEME.accent);
  const font = FONTS.find((option) => option.id === theme.font) ?? FONTS[0];
  const light = luminance(surface) > 0.42;

  const ink = light ? "#1d1a16" : "#f4efe4";
  const card = light ? mix(surface, "#ffffff", 0.62) : shift(surface, 0.045);
  const field = light ? mix(surface, "#ffffff", 0.85) : shift(surface, 0.07);
  const cardSoft = light ? mix(surface, "#ffffff", 0.4) : shift(surface, 0.03);
  const paperDeep = light ? shift(surface, -0.035) : shift(surface, 0.05);
  const line = mix(surface, ink, light ? 0.1 : 0.16);
  const lineStrong = mix(surface, ink, light ? 0.2 : 0.26);
  const inkSoft = mix(ink, surface, light ? 0.34 : 0.32);
  const inkFaint = mix(ink, surface, light ? 0.52 : 0.5);
  const hover = light ? mix(surface, ink, 0.05) : mix(surface, ink, 0.09);

  const accentDark = light ? shift(accent, -0.09) : shift(accent, 0.1);
  const accentHover = light ? shift(accent, 0.03) : shift(accent, 0.05);
  const accentSoft = mix(card, accent, light ? 0.16 : 0.2);
  // Pick whichever label colour actually reads on this accent, rather than guessing by lightness.
  const darkLabel = "#1f1a14";
  const lightLabel = "#fff8ef";
  const onAccent =
    contrastRatio(darkLabel, accent) >= contrastRatio(lightLabel, accent) ? darkLabel : lightLabel;

  const accentHsl = rgbToHsl(hexToRgb(accent));
  const surfaceHsl = rgbToHsl(hexToRgb(surface));
  const forest = light
    ? hslToHex(accentHsl.h, Math.min(0.26, Math.max(0.12, accentHsl.s * 0.5)), 0.12)
    : hslToHex(surfaceHsl.h, surfaceHsl.s, Math.max(0.05, surfaceHsl.l - 0.055));
  const forest2 = light ? shift(forest, 0.05) : shift(forest, -0.02);
  const sideGlow = light ? shift(forest, 0.08) : shift(forest, 0.03);
  const sideInk = light ? "#e9e2d3" : mix("#ffffff", surface, 0.12);
  const sideInkStrong = light ? "#fffdf6" : "#ffffff";
  const sideMuted = mix(sideInk, forest, 0.42);
  const sideNote = light ? "#c8b991" : mix(sideInk, accent, 0.55);
  const sideLine = mix(forest, sideInk, 0.12);
  const sideHover = mix(forest, sideInk, 0.08);
  const sideActive = mix(forest, sideInk, 0.14);

  const sage = light ? "#3f6b53" : "#8fc0a0";
  const gold = light ? "#9a7327" : "#d8b264";
  const danger = light ? "#a12f2f" : "#f09b8b";
  const hitSoft = mix(card, sage, light ? 0.1 : 0.16);
  const missSoft = mix(card, danger, light ? 0.09 : 0.16);
  const dangerInk = light ? "#7d3420" : "#f6b3a4";
  const dangerLine = mix(card, danger, light ? 0.3 : 0.4);

  const wordHidden = light ? mix(surface, ink, 0.085) : mix(card, ink, 0.1);
  const wordHiddenHover = light ? mix(surface, ink, 0.13) : mix(card, ink, 0.15);
  const wordHiddenLine = light ? mix(surface, ink, 0.18) : mix(card, ink, 0.2);
  const ringTrack = light ? mix(surface, ink, 0.1) : mix(card, ink, 0.14);
  const shadowColor = light ? "rgba(60, 42, 20, 0.55)" : "rgba(0, 0, 0, 0.62)";
  const paperGlow = light ? mix(surface, "#ffffff", 0.55) : shift(surface, 0.04);
  const paperGlow2 = light ? mix(surface, accent, 0.05) : mix(surface, accent, 0.1);

  return {
    "--paper": surface,
    "--paper-deep": paperDeep,
    "--card": card,
    "--card-soft": cardSoft,
    "--field": field,
    "--ink": ink,
    "--ink-soft": inkSoft,
    "--ink-faint": inkFaint,
    "--line": line,
    "--line-strong": lineStrong,
    "--hover": hover,
    "--accent": accent,
    "--accent-dark": accentDark,
    "--accent-hover": accentHover,
    "--accent-soft": accentSoft,
    "--accent-shadow": withAlpha(accent, 0.45),
    "--on-accent": onAccent,
    "--forest": forest,
    "--forest-2": forest2,
    "--side-bg": forest,
    "--side-bg-2": forest2,
    "--side-glow": sideGlow,
    "--side-ink": sideInk,
    "--side-ink-strong": sideInkStrong,
    "--side-muted": sideMuted,
    "--side-note": sideNote,
    "--side-line": sideLine,
    "--side-hover": sideHover,
    "--side-active": sideActive,
    "--on-forest": light ? "#f4ecdd" : "#ffffff",
    "--sage": sage,
    "--gold": gold,
    "--danger": danger,
    "--danger-ink": dangerInk,
    "--danger-line": dangerLine,
    "--hit-soft": hitSoft,
    "--miss-soft": missSoft,
    "--word-hidden": wordHidden,
    "--word-hidden-hover": wordHiddenHover,
    "--word-hidden-line": wordHiddenLine,
    "--ring-track": ringTrack,
    "--shadow-color": shadowColor,
    "--shadow-lift": `0 18px 36px -28px ${shadowColor}`,
    "--paper-glow": paperGlow,
    "--paper-glow-2": paperGlow2,
    "--sans": font.stack,
    "--serif": font.stack,
  };
}

export function applyTheme(theme: Theme): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const vars = buildTheme(theme);
  for (const [name, value] of Object.entries(vars)) {
    root.style.setProperty(name, value);
  }
  root.style.colorScheme = isDarkSurface(theme) ? "dark" : "light";
}
