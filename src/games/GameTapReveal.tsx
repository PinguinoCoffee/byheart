import { useEffect, useRef, useState } from "react";
import { Passage } from "./Passage";
import type { GameProps } from "./registry";

export default function GameTapReveal({ section, onPractice }: GameProps) {
  const total = section.text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  const [revealed, setRevealed] = useState(1);
  const logged = useRef(false);

  useEffect(() => {
    setRevealed(1);
    logged.current = false;
  }, [section.id]);

  useEffect(() => {
    if (total > 0 && revealed >= total && !logged.current) {
      logged.current = true;
      onPractice();
    }
  }, [revealed, total, onPractice]);

  return (
    <div className="stage">
      <div className="stage-head">
        <span className="eyebrow">Familiarise</span>
        <span className="stage-count">
          {Math.min(revealed, total)} / {total} words
        </span>
      </div>
      <Passage
        text={section.text}
        wordClass={(index) => (index < revealed ? "revealed" : "hidden")}
        onWord={(index) => setRevealed((current) => Math.max(current, index + 1))}
        className="passage-tap"
      />
      <div className="game-actions">
        <button className="btn btn-ghost" onClick={() => setRevealed((r) => Math.min(total, r + 1))}>
          Reveal next word
        </button>
        <button className="btn btn-ghost" onClick={() => setRevealed(total)}>
          Reveal all
        </button>
        <button className="btn btn-quiet" onClick={() => setRevealed(1)}>
          Start over
        </button>
      </div>
      <p className="stage-note">
        Say each word out loud as it appears. Once the whole passage is uncovered, step up to
        <strong> First Letter</strong> or <strong>Blanks</strong>.
      </p>
    </div>
  );
}
