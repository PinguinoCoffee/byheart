import { useEffect, useMemo, useRef, useState } from "react";
import { compare, countWords, type Comparison } from "../lib/text";
import { Passage, hintFor } from "./Passage";
import type { GameProps } from "./registry";

export default function GameTypeIt({ section, onScore }: GameProps) {
  const [value, setValue] = useState("");
  const [hints, setHints] = useState(false);
  const [result, setResult] = useState<Comparison | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const total = useMemo(() => countWords(section.text), [section.text]);

  useEffect(() => {
    setValue("");
    setResult(null);
    setHints(false);
    inputRef.current?.focus();
  }, [section.id]);

  const typed = countWords(value);

  return (
    <div className="stage">
      <div className="stage-head">
        <span className="eyebrow">Prove it from memory</span>
        <span className="stage-count">
          {typed} / {total} words
        </span>
      </div>

      {hints && (
        <div className="hint-strip">
          {section.text.split(/\s+/).map((word, index) => (
            <span key={index} className="hint-word">
              {hintFor(word)}
            </span>
          ))}
        </div>
      )}

      <textarea
        ref={inputRef}
        className="textarea type-area"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Start typing the passage from memory…"
        spellCheck={false}
        disabled={Boolean(result)}
        rows={Math.min(14, Math.max(6, Math.ceil(total / 9)))}
      />

      <div className="game-actions">
        <span className="stage-hint">
          First-letter hints are free here — use them, then come back and try without.
        </span>
        <button className="btn btn-quiet btn-sm" onClick={() => setHints((h) => !h)}>
          {hints ? "Hide first letters" : "Show first letters"}
        </button>
        {!result ? (
          <button
            className="btn btn-primary"
            disabled={typed === 0}
            onClick={() => {
              const comparison = compare(section.text, value);
              setResult(comparison);
              onScore(comparison.score);
            }}
          >
            Check my recall
          </button>
        ) : (
          <button
            className="btn btn-ghost"
            onClick={() => {
              setResult(null);
              setValue("");
              inputRef.current?.focus();
            }}
          >
            Try again
          </button>
        )}
      </div>

      {result && (
        <div className="diff">
          <div className="diff-head">
            <span>
              {result.hit} of {result.total} words matched ({result.score}%)
            </span>
            <span className="diff-key">
              <span className="dot dot-ok" /> recalled <span className="dot dot-miss" /> missed
            </span>
          </div>
          <Passage
            text={section.text}
            wordClass={(index) => (result.marks[index]?.ok ? "hit" : "miss")}
          />
          {result.extras.length > 0 && (
            <p className="stage-hint">Extra words: {result.extras.slice(0, 40).join(", ")}</p>
          )}
        </div>
      )}
    </div>
  );
}
