import { useEffect, useRef, useState } from "react";
import { Passage } from "./Passage";
import type { GameProps } from "./registry";

export default function GameSlider({ section, onPractice }: GameProps) {
  const total = section.text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  const [percent, setPercent] = useState(15);
  const logged = useRef(false);

  useEffect(() => {
    logged.current = false;
    setPercent(15);
  }, [section.id]);

  useEffect(() => {
    if (percent >= 100 && !logged.current) {
      logged.current = true;
      onPractice();
    }
  }, [percent, onPractice]);

  const visible = Math.round((percent / 100) * total);

  return (
    <div className="stage">
      <div className="stage-head">
        <span className="eyebrow">Familiarise</span>
        <span className="stage-count">
          {visible} / {total} words visible
        </span>
      </div>
      <Passage
        text={section.text}
        wordClass={(index) => (index < visible ? "revealed" : "hidden")}
      />
      <div className="slider-row">
        <input
          type="range"
          min={0}
          max={100}
          value={percent}
          onChange={(event) => setPercent(Number(event.target.value))}
          className="range"
          aria-label="Reveal amount"
        />
        <span className="slider-value">{percent}%</span>
      </div>
      <div className="game-actions">
        <button className="btn btn-quiet" onClick={() => setPercent(0)}>
          Hide everything
        </button>
        <button className="btn btn-ghost" onClick={() => setPercent(100)}>
          Show everything
        </button>
      </div>
      <p className="stage-note">
        Keep the slider where the words are just out of reach — that gap is where memory forms.
      </p>
    </div>
  );
}
