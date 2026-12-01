import { useEffect, useMemo, useRef, useState } from "react";
import { compare, type Comparison } from "../lib/text";
import { createRecognizer, recognitionSupported, type Recognizer } from "../lib/speech";
import { Passage } from "./Passage";
import type { GameProps } from "./registry";

export default function GameSpeakIt({ section, onScore, onSwitchGame }: GameProps) {
  const supported = recognitionSupported();
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [result, setResult] = useState<Comparison | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recognizer = useRef<Recognizer | null>(null);
  const latest = useRef("");
  latest.current = transcript;

  const live = useMemo(
    () => (result ? result : transcript ? compare(section.text, transcript) : null),
    [result, transcript, section.text],
  );

  useEffect(() => {
    return () => {
      recognizer.current?.stop();
      recognizer.current = null;
    };
  }, []);

  useEffect(() => {
    setTranscript("");
    setResult(null);
    setError(null);
    setListening(false);
    recognizer.current?.stop();
    recognizer.current = null;
  }, [section.id]);

  const start = () => {
    setError(null);
    const rec = createRecognizer({
      onResult: (text) => setTranscript(text),
      onError: (message) => {
        setError(message);
        setListening(false);
      },
      onEnd: () => setListening(false),
    });
    if (!rec) {
      setError("This browser cannot transcribe speech. Chrome, Edge and Safari support it.");
      return;
    }
    recognizer.current = rec;
    rec.start();
    setListening(true);
  };

  /** Stopping with anything captured counts the attempt; an empty attempt just stops. */
  const stopAndScore = () => {
    if (result) return;
    recognizer.current?.stop();
    recognizer.current = null;
    setListening(false);
    if (latest.current.trim().length === 0) return;
    const comparison = compare(section.text, latest.current);
    setResult(comparison);
    onScore(comparison.score);
  };

  if (!supported) {
    return (
      <div className="stage">
        <div className="notice notice-warn">
          <strong>This browser has no speech recognition.</strong> Safari, Chrome and Edge on
          desktop support it. You can still recite aloud and score yourself, or type the passage.
        </div>
        <div className="game-actions">
          <button className="btn btn-primary" onClick={() => onSwitchGame("type")}>
            Use Type It instead
          </button>
          <button className="btn btn-ghost" onClick={() => onScore(70)}>
            I recited it from memory
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="stage">
      <div className="stage-head">
        <span className="eyebrow">Recite aloud</span>
        <span className="stage-count">{listening ? "Listening…" : "Microphone idle"}</span>
      </div>

      <div className="mic-row">
        <button className={`btn ${listening ? "btn-danger" : "btn-primary"}`} onClick={listening ? () => stopAndScore() : start}>
          {listening ? "Stop listening" : "Start speaking"}
        </button>
        <button className="btn btn-ghost" disabled={!transcript} onClick={stopAndScore}>
          Finish and score
        </button>
        {transcript && (
          <button
            className="btn btn-quiet btn-sm"
            onClick={() => {
              setTranscript("");
              setResult(null);
            }}
          >
            Clear
          </button>
        )}
      </div>

      {error && <p className="notice notice-warn">{error}</p>}

      <div className="live-transcript">
        <span className="eyebrow">Heard</span>
        <p>{transcript || "Your words will appear here as you speak."}</p>
      </div>

      {live && (
        <div className="diff">
          <div className="diff-head">
            <span>
              {live.hit} of {live.total} words recognised ({live.score}%)
            </span>
            <span className="diff-key">
              <span className="dot dot-ok" /> matched <span className="dot dot-miss" /> still to get
            </span>
          </div>
          <Passage
            text={section.text}
            wordClass={(index) => (live.marks[index]?.ok ? "hit" : "idle")}
          />
        </div>
      )}

      <p className="stage-note">
        Speak at a natural pace, with pauses between sentences. Transcription runs in your browser —
        no recording is stored or uploaded.
      </p>
    </div>
  );
}
