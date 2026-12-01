import { useEffect, useState } from "react";
import { useStore } from "../lib/store";
import {
  DEFAULT_THEME,
  FONTS,
  THEME_PRESETS,
  buildTheme,
  contrastRatio,
  isDarkSurface,
  isHexColor,
  normalizeHex,
  type FontId,
} from "../lib/theme";
import { Icon } from "../components/ui";

export default function Appearance() {
  const { state, setTheme, updateSettings } = useStore();
  const theme = state.settings.theme;
  const [surfaceDraft, setSurfaceDraft] = useState(theme.surface);
  const [accentDraft, setAccentDraft] = useState(theme.accent);

  useEffect(() => {
    setSurfaceDraft(theme.surface);
    setAccentDraft(theme.accent);
  }, [theme.surface, theme.accent]);

  const vars = buildTheme(theme);
  const dark = isDarkSurface(theme);
  const bodyContrast = contrastRatio(vars["--ink"], vars["--card"]);
  const accentContrast = contrastRatio(vars["--on-accent"], vars["--accent"]);
  const font = FONTS.find((option) => option.id === theme.font) ?? FONTS[0];

  const commitColor = (key: "surface" | "accent", raw: string, setDraft: (v: string) => void) => {
    setDraft(raw);
    if (isHexColor(raw)) setTheme({ [key]: normalizeHex(raw) });
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Style editor</p>
          <h1>Appearance</h1>
          <p className="page-sub">
            Choose the paper, the ink and the typeface. Every shade in the interface is derived from
            these three choices and saved in this browser.
          </p>
        </div>
        <div className="head-actions">
          <button className="btn btn-quiet" onClick={() => setTheme(DEFAULT_THEME)}>
            <Icon name="close" size={15} /> Reset to default
          </button>
        </div>
      </header>

      <div className="appearance-grid">
        <div className="appearance-controls">
          <section className="card side-card">
            <h3>Presets</h3>
            <p className="side-hint">A starting point — then adjust anything below.</p>
            <div className="preset-grid">
              {THEME_PRESETS.map((preset) => {
                const active =
                  preset.theme.surface.toLowerCase() === theme.surface.toLowerCase() &&
                  preset.theme.accent.toLowerCase() === theme.accent.toLowerCase() &&
                  preset.theme.font === theme.font;
                return (
                  <button
                    key={preset.id}
                    className={`preset ${active ? "active" : ""}`}
                    onClick={() => setTheme(preset.theme)}
                    aria-pressed={active}
                  >
                    <span
                      className="preset-swatch"
                      style={{ background: preset.theme.surface, borderColor: "rgba(0,0,0,0.12)" }}
                    >
                      <span style={{ background: preset.theme.accent }} />
                      <span style={{ background: preset.theme.surface }} className="preset-ink" />
                    </span>
                    <span className="preset-name">{preset.name}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="card side-card">
            <h3>Theme color</h3>
            <p className="side-hint">
              The paper everything sits on. Text flips between dark and light automatically —
              currently a <strong>{dark ? "dark" : "light"}</strong> surface.
            </p>
            <div className="color-row">
              <input
                type="color"
                className="color-input"
                value={normalizeHex(theme.surface)}
                onChange={(event) => commitColor("surface", event.target.value, setSurfaceDraft)}
                aria-label="Theme color"
              />
              <input
                className={`input mono ${!isHexColor(surfaceDraft) ? "invalid" : ""}`}
                value={surfaceDraft}
                spellCheck={false}
                onChange={(event) => commitColor("surface", event.target.value, setSurfaceDraft)}
                onBlur={() => setSurfaceDraft(theme.surface)}
                aria-label="Theme color hex"
              />
            </div>
          </section>

          <section className="card side-card">
            <h3>Accent color</h3>
            <p className="side-hint">
              Buttons, links, review flags and the active state in the sidebar.
            </p>
            <div className="color-row">
              <input
                type="color"
                className="color-input"
                value={normalizeHex(theme.accent)}
                onChange={(event) => commitColor("accent", event.target.value, setAccentDraft)}
                aria-label="Accent color"
              />
              <input
                className={`input mono ${!isHexColor(accentDraft) ? "invalid" : ""}`}
                value={accentDraft}
                spellCheck={false}
                onChange={(event) => commitColor("accent", event.target.value, setAccentDraft)}
                onBlur={() => setAccentDraft(theme.accent)}
                aria-label="Accent color hex"
              />
            </div>
            <div className="swatch-row">
              {["#b4452c", "#2f4a6b", "#4d6b4a", "#8a3d6b", "#d0a44c", "#2f6f6b", "#1f2933"].map(
                (swatch) => (
                  <button
                    key={swatch}
                    className="swatch"
                    style={{ background: swatch }}
                    onClick={() => setTheme({ accent: swatch })}
                    aria-label={`Use accent ${swatch}`}
                  />
                ),
              )}
            </div>
          </section>

          <section className="card side-card">
            <h3>Font</h3>
            <p className="side-hint">
              Sets headings, passages and interface text. Only fonts already installed on this
              device are used — nothing is downloaded.
            </p>
            <div className="font-grid">
              {FONTS.map((option) => (
                <button
                  key={option.id}
                  className={`font-option ${theme.font === option.id ? "active" : ""}`}
                  onClick={() => setTheme({ font: option.id as FontId })}
                  aria-pressed={theme.font === option.id}
                >
                  <span className="font-sample" style={{ fontFamily: option.stack }}>
                    Aa
                  </span>
                  <span>
                    <strong style={{ fontFamily: option.stack }}>{option.name}</strong>
                    <em>{option.note}</em>
                  </span>
                </button>
              ))}
            </div>
            <label className="field">
              <span className="field-label">Name in settings</span>
              <input
                className="input"
                value={state.settings.displayName}
                onChange={(event) => updateSettings({ displayName: event.target.value })}
                placeholder="You"
              />
            </label>
          </section>
        </div>

        <aside className="appearance-preview">
          <section className="card preview-card">
            <div className="preview-top">
              <p className="eyebrow">Live preview</p>
              <span className="badge">{font.name}</span>
            </div>
            <h2>Sonnet 18</h2>
            <p className="preview-meta">Shakespeare · 14 lines · Part 1 of 2</p>
            <div className="passage preview-passage">
              Shall I compare thee to a <span className="word hit">summer&apos;s</span> day?
              <br />
              Thou art more lovely and more <span className="word hidden">temperate</span>:
              <br />
              Rough winds do shake the darling buds of May,
              <br />
              And summer&rsquo;s lease hath all too <span className="word blank">short</span> a date;
            </div>
            <div className="preview-block">
              <div className="chips">
                <button className="chip active">Learn</button>
                <button className="chip">Practice</button>
                <button className="chip">Test</button>
              </div>
              <div className="preview-buttons">
                <button className="btn btn-primary btn-sm">Reveal next word</button>
                <button className="btn btn-ghost btn-sm">Another game</button>
                <button className="btn btn-quiet btn-sm">Settings</button>
              </div>
              <div className="memo-meta">
                <span className="due due-now">Due today</span>
                <span>Level 2 of 6</span>
                <span className="badge">Mastered 70%</span>
              </div>
            </div>
          </section>

          <section className="card side-card">
            <h3>Readability</h3>
            <div className="contrast-row">
              <span>Body text on cards</span>
              <strong className={bodyContrast >= 4.5 ? "ok" : "warn"}>
                {bodyContrast.toFixed(1)}:1
              </strong>
            </div>
            <div className="contrast-row">
              <span>Button label on accent</span>
              <strong className={accentContrast >= 4.5 ? "ok" : "warn"}>
                {accentContrast.toFixed(1)}:1
              </strong>
            </div>
            <p className="side-hint">
              {bodyContrast >= 7
                ? "Comfortable, high-contrast reading."
                : bodyContrast >= 4.5
                  ? "Meets the usual 4.5:1 body-text target."
                  : "Low contrast — a lighter or darker surface will read better."}
            </p>
            <p className="side-hint">
              Explicit hex values work too, so a palette can be pasted in from elsewhere.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
