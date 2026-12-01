import { useEffect, useRef, useState } from "react";
import { useStore } from "../lib/store";
import { onVoicesReady, speechSupported } from "../lib/speech";
import { downloadFile, memosToCsv } from "../lib/export";
import { todayISO } from "../lib/srs";
import { Modal } from "../components/ui";

export default function SettingsPanel({ onClose }: { onClose: () => void }) {
  const { state, updateSettings, exportJSON, importJSON, resetAll } = useStore();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => onVoicesReady(setVoices), []);

  const restore = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const result = importJSON(text);
    setMessage(result.message);
  };

  return (
    <Modal
      title="Settings"
      subtitle="Everything is stored in this browser. No account, no subscription."
      onClose={onClose}
      wide
    >
      <div className="settings-block">
        <h3>Your name</h3>
        <p className="side-hint">Used on circle leaderboards and progress codes.</p>
        <input
          className="input"
          value={state.settings.displayName}
          onChange={(event) => updateSettings({ displayName: event.target.value })}
          placeholder="You"
        />
      </div>

      <div className="settings-block">
        <h3>Reading voice</h3>
        {speechSupported() ? (
          <>
            <p className="side-hint">
              Uses the best voices already installed on this device — including any enhanced or
              neural voices your system ships with.
            </p>
            <select
              className="select"
              value={state.settings.voiceURI ?? ""}
              onChange={(event) => updateSettings({ voiceURI: event.target.value || null })}
            >
              <option value="">Best available voice</option>
              {voices.map((voice) => (
                <option key={voice.voiceURI} value={voice.voiceURI}>
                  {voice.name} ({voice.lang})
                </option>
              ))}
            </select>
            <label className="field">
              <span className="field-label">Default speed · {state.settings.rate.toFixed(2)}×</span>
              <input
                type="range"
                className="range"
                min={0.5}
                max={1.6}
                step={0.05}
                value={state.settings.rate}
                onChange={(event) => updateSettings({ rate: Number(event.target.value) })}
              />
            </label>
          </>
        ) : (
          <p className="notice notice-warn">This browser cannot read text aloud.</p>
        )}
      </div>

      <div className="settings-block">
        <h3>Backup and export</h3>
        <p className="side-hint">
          Export is free, always. Keep the JSON if you want to move devices.
        </p>
        <div className="game-actions">
          <button
            className="btn btn-ghost btn-sm"
            onClick={() =>
              downloadFile(`by-heart-backup-${todayISO()}.json`, exportJSON(), "application/json")
            }
          >
            Download JSON backup
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() =>
              downloadFile(
                `by-heart-library-${todayISO()}.csv`,
                memosToCsv(state.memos, state.folders),
                "text/csv;charset=utf-8",
              )
            }
          >
            Export library as CSV
          </button>
          <button className="btn btn-quiet btn-sm" onClick={() => fileRef.current?.click()}>
            Restore from backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(event) => void restore(event.target.files?.[0])}
          />
        </div>
        {message && <p className="notice">{message}</p>}
      </div>

      <div className="settings-block about">
        <h3>About this edition</h3>
        <p>
          <strong>By Heart (free edition)</strong> is an independent, paywall-free take on text
          memorization. Everything the paid apps hold back is simply included: unlimited texts,
          folders, chunking, PDF and bulk import, custom deadlines, adaptive scheduling, all ten
          games, unlimited circles, detailed stats and export.
        </p>
        <ul className="about-list">
          <li>No account, no card, no trial timer.</li>
          <li>Your texts never leave this browser unless you export them.</li>
          <li>Not affiliated with Memorize By Heart or any other paid app.</li>
        </ul>
        <button
          className="btn btn-quiet btn-sm"
          onClick={() => {
            if (window.confirm("Erase all texts, folders, circles and history in this browser?")) {
              resetAll();
              setMessage("Everything reset. A fresh library is ready.");
            }
          }}
        >
          Reset this browser's data
        </button>
      </div>
    </Modal>
  );
}
