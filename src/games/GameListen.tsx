import { useEffect, useMemo, useRef, useState } from "react";
import { splitSentences } from "../lib/text";
import { getVoices, onVoicesReady, speakSequence } from "../lib/speech";
import { useStore } from "../lib/store";
import type { GameProps } from "./registry";

export default function GameListen({ section, onPractice }: GameProps) {
  const { state, updateSettings } = useStore();
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState(-1);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [error, setError] = useState<string | null>(null);
  const cancelRef = useRef<(() => void) | null>(null);
  const logged = useRef(false);

  const sentences = useMemo(() => splitSentences(section.text), [section.text]);

  useEffect(() => onVoicesReady(setVoices), []);

  useEffect(() => {
    setPlaying(false);
    setActive(-1);
    logged.current = false;
    cancelRef.current?.();
  }, [section.id]);

  useEffect(() => () => cancelRef.current?.(), []);

  const englishVoices = voices.filter((voice) => /^en/i.test(voice.lang));
  const chosen =
    englishVoices.find((voice) => voice.voiceURI === state.settings.voiceURI) ??
    englishVoices.find((voice) => /natural|neural|premium|enhanced|samantha|serena|daniel/i.test(voice.name)) ??
    englishVoices[0] ??
    voices[0];

  const stop = () => {
    cancelRef.current?.();
    cancelRef.current = null;
    setPlaying(false);
    setActive(-1);
  };

  const play = () => {
    if (!("speechSynthesis" in window)) {
      setError("This browser cannot read text aloud. Try Chrome, Edge or Safari.");
      return;
    }
    setError(null);
    cancelRef.current?.();
    setPlaying(true);
    cancelRef.current = speakSequence(section.text, {
      rate: state.settings.rate,
      voiceURI: chosen?.voiceURI ?? null,
      onSegment: (index) => {
        setActive(index);
        if (index >= sentences.length - 2 && !logged.current) {
          logged.current = true;
          onPractice();
        }
      },
      onEnd: () => {
        setPlaying(false);
        setActive(-1);
      },
    });
  };

  return (
    <div className="stage">
      <div className="stage-head">
        <span className="eyebrow">Familiarise</span>
        <span className="stage-count">{sentences.length} sentences</span>
      </div>

      <div className="listen-controls">
        <button className="btn btn-primary" onClick={playing ? stop : play}>
          {playing ? "Pause" : "Read aloud"}
        </button>
        <div className="listen-voice">
          <label className="field-inline">
            <span>Voice</span>
            <select
              className="select"
              value={chosen?.voiceURI ?? ""}
              onChange={(event) => updateSettings({ voiceURI: event.target.value })}
            >
              {voices.length === 0 && <option value="">Loading device voices…</option>}
              {(englishVoices.length ? englishVoices : voices).map((voice) => (
                <option key={voice.voiceURI} value={voice.voiceURI}>
                  {voice.name} ({voice.lang})
                </option>
              ))}
            </select>
          </label>
          <label className="field-inline">
            <span>Speed</span>
            <input
              type="range"
              min={0.5}
              max={1.6}
              step={0.05}
              value={state.settings.rate}
              onChange={(event) => updateSettings({ rate: Number(event.target.value) })}
              className="range range-sm"
            />
            <span className="slider-value">{state.settings.rate.toFixed(2)}×</span>
          </label>
        </div>
      </div>

      {error && <p className="notice notice-warn">{error}</p>}

      <div className="passage passage-listen">
        {sentences.map((sentence, index) => (
          <span
            key={index}
            className={`sentence ${index === active ? "active" : ""}`}
            onClick={() => {
              cancelRef.current?.();
              cancelRef.current = speakSequence(sentence, {
                rate: state.settings.rate,
                voiceURI: chosen?.voiceURI ?? null,
                onSegment: () => setActive(index),
                onEnd: () => setActive(-1),
              });
              setPlaying(true);
            }}
          >
            {sentence}{" "}
          </span>
        ))}
      </div>

      <p className="stage-note">
        Taste the wording before you try to produce it. Tap any sentence to hear it again. Your
        device's best installed voices are used — there is no voice upgrade here to buy.
      </p>
    </div>
  );
}
