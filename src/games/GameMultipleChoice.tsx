import { useEffect, useMemo, useRef, useState } from "react";
import { buildOptions, distractorPool, tokenize } from "../lib/text";
import type { GameProps } from "./registry";

function clean(raw: string): string {
  return raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
}

export default function GameMultipleChoice({ section, onScore }: GameProps) {
  const words = useMemo(
    () =>
      tokenize(section.text)
        .filter((token) => token.isWord)
        .map((token) => clean(token.raw)),
    [section.text],
  );
  const pool = useMemo(() => distractorPool(section.text), [section.text]);

  const [index, setIndex] = useState(0);
  const [marks, setMarks] = useState<boolean[]>([]);
  const [wrongPick, setWrongPick] = useState<string | null>(null);
  const finished = useRef(false);

  useEffect(() => {
    setIndex(0);
    setMarks([]);
    setWrongPick(null);
    finished.current = false;
  }, [section.id]);

  const options = useMemo(
    () => (index < words.length ? buildOptions(words[index], pool, 6) : []),
    [index, words, pool],
  );

  const finish = (finalMarks: boolean[]) => {
    if (finished.current) return;
    finished.current = true;
    const correct = finalMarks.filter(Boolean).length;
    onScore(words.length === 0 ? 0 : Math.round((100 * correct) / words.length));
  };

  const choose = (option: string) => {
    if (index >= words.length) return;
    const isRight = option.toLowerCase() === words[index].toLowerCase();
    const nextMarks = [...marks, isRight];
    setMarks(nextMarks);
    if (!isRight) setWrongPick(option);
    const nextIndex = index + 1;
    window.setTimeout(() => {
      setWrongPick(null);
      setIndex(nextIndex);
      if (nextIndex >= words.length) {
        window.setTimeout(() => finish(nextMarks), 400);
      }
    }, isRight ? 160 : 700);
  };

  const correctSoFar = marks.filter(Boolean).length;

  return (
    <div className="stage">
      <div className="stage-head">
        <span className="eyebrow">Word {Math.min(index + 1, words.length)} of {words.length}</span>
        <span className="stage-count">{correctSoFar} right so far</span>
      </div>

      <div className="rebuild">
        {words.map((word, i) => {
          if (i < marks.length) {
            return (
              <span key={i} className={`word ${marks[i] ? "hit" : "miss"}`}>
                {word}{" "}
              </span>
            );
          }
          if (i === index) {
            return (
              <span key={i} className="word current">
                {wrongPick ?? "____"}{" "}
              </span>
            );
          }
          return (
            <span key={i} className="word hidden">
              {word}{" "}
            </span>
          );
        })}
      </div>

      <div className="options">
        {options.map((option) => (
          <button key={option} className="option" onClick={() => choose(option)} disabled={index >= words.length}>
            {option}
          </button>
        ))}
      </div>

      <div className="game-actions">
        <span className="stage-hint">Pick the next word in the passage.</span>
        <button
          className="btn btn-quiet btn-sm"
          disabled={index >= words.length}
          onClick={() => finish(marks)}
        >
          End and score
        </button>
      </div>
      {index >= words.length && (
        <p className="stage-note">
          {correctSoFar} of {words.length} words chosen correctly.
        </p>
      )}
    </div>
  );
}
