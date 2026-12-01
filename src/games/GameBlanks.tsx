import { useEffect, useMemo, useState } from "react";
import { Passage } from "./Passage";
import { buildOptions, distractorPool, pickBlankIndices, tokenize } from "../lib/text";
import type { GameProps } from "./registry";

export default function GameBlanks({ section, onScore }: GameProps) {
  const wordTokens = useMemo(() => tokenize(section.text).filter((token) => token.isWord), [section.text]);
  const blanks = useMemo(() => pickBlankIndices(section.text, 0.16), [section.text]);
  const blankSet = useMemo(() => new Set(blanks), [blanks]);
  const pool = useMemo(() => distractorPool(section.text), [section.text]);

  const options = useMemo(() => {
    const map = new Map<number, string[]>();
    for (const index of blanks) {
      const raw = wordTokens[index]?.raw ?? "";
      const word = raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
      map.set(index, buildOptions(word, pool, 4));
    }
    return map;
  }, [blanks, wordTokens, pool]);

  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    setAnswers({});
    setActive(blanks[0] ?? null);
  }, [section.id, blanks]);

  const answered = Object.keys(answers).length;
  const correct = blanks.filter((index) => {
    const answer = answers[index];
    if (!answer) return false;
    const raw = wordTokens[index]?.raw ?? "";
    return strip(word(answer)) === strip(word(raw));
  }).length;

  const choose = (index: number, option: string) => {
    setAnswers((prev) => {
      const next = { ...prev, [index]: option };
      const remaining = blanks.filter((b) => next[b] === undefined);
      setActive(remaining[0] ?? null);
      return next;
    });
  };

  return (
    <div className="stage">
      <div className="stage-head">
        <span className="eyebrow">Fill the gaps</span>
        <span className="stage-count">
          {answered} / {blanks.length} filled
        </span>
      </div>

      <Passage
        text={section.text}
        wordClass={(index) => {
          if (!blankSet.has(index)) return "";
          const answer = answers[index];
          if (!answer) return `blank ${active === index ? "blank-active" : ""}`;
          const raw = wordTokens[index]?.raw ?? "";
          return `blank ${strip(word(answer)) === strip(word(raw)) ? "blank-right" : "blank-wrong"}`;
        }}
        onWord={(index) => {
          if (blankSet.has(index)) setActive(index);
        }}
      />

      {active !== null && (
        <div className="blank-panel">
          <p className="blank-panel-title">
            Which word belongs here?
            {answers[active] && (
              <span
                className={`blank-verdict ${
                  strip(word(answers[active])) === strip(word(wordTokens[active]?.raw ?? "")) ? "ok" : "bad"
                }`}
              >
                {strip(word(answers[active])) === strip(word(wordTokens[active]?.raw ?? ""))
                  ? "Correct"
                  : "Not quite"}
              </span>
            )}
          </p>
          <div className="options options-inline">
            {(options.get(active) ?? []).map((option) => {
              const chosen = answers[active] === option;
              const isRight = strip(word(option)) === strip(word(wordTokens[active]?.raw ?? ""));
              return (
                <button
                  key={option}
                  className={`option ${chosen ? (isRight ? "correct" : "wrong") : ""}`}
                  onClick={() => choose(active, option)}
                >
                  {option}
                </button>
              );
            })}
          </div>
          <button className="btn btn-quiet btn-sm" onClick={() => setActive(null)}>
            Close options
          </button>
        </div>
      )}

      <div className="game-actions">
        {blanks.map((index, i) =>
          answers[index] === undefined ? (
            <button key={index} className="chip" onClick={() => setActive(index)}>
              Gap {i + 1}
            </button>
          ) : null,
        )}
        <button
          className="btn btn-primary"
          disabled={answered < blanks.length}
          onClick={() => onScore(Math.round((100 * correct) / Math.max(1, blanks.length)))}
        >
          Check my score
        </button>
      </div>
      <p className="stage-note">
        {answered < blanks.length
          ? "Tap a gap to see four candidates — only one belongs."
          : `${correct} of ${blanks.length} gaps recovered.`}
      </p>
    </div>
  );
}

function word(value: string): string {
  return value.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
}

function strip(value: string): string {
  return value.replace(/[^\p{L}\p{N}']/gu, "");
}
