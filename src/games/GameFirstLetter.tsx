import { useEffect, useState } from "react";
import { Passage, hintFor } from "./Passage";
import type { GameProps } from "./registry";

const GRADES = [
  { label: "I recited it", score: 100, tone: "primary" },
  { label: "Mostly there", score: 72, tone: "ghost" },
  { label: "Not yet", score: 35, tone: "quiet" },
] as const;

export default function GameFirstLetter({ section, onScore }: GameProps) {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    setRevealed(false);
  }, [section.id]);

  return (
    <div className="stage">
      <div className="stage-head">
        <span className="eyebrow">Recall with a thin clue</span>
        <span className="stage-count">First letters only</span>
      </div>

      <Passage
        text={section.text}
        wordClass={() => (revealed ? "revealed" : "clue")}
        renderWord={(_, token) => (revealed ? token.raw : hintFor(token.raw))}
        className={revealed ? "passage-revealed" : "passage-clue"}
      />

      {!revealed ? (
        <div className="game-actions">
          <button className="btn btn-primary" onClick={() => setRevealed(true)}>
            Reveal the passage
          </button>
          <span className="stage-hint">Say the whole passage first, then check yourself.</span>
        </div>
      ) : (
        <>
          <div className="self-grade">
            <p className="self-grade-q">How close were you?</p>
            <div className="game-actions">
              {GRADES.map((grade) => (
                <button
                  key={grade.score}
                  className={`btn btn-${grade.tone}`}
                  onClick={() => onScore(grade.score)}
                >
                  {grade.label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
