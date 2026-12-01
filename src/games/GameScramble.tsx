import { useEffect, useMemo, useState } from "react";
import { phraseChunks, shuffle } from "../lib/text";
import type { GameProps } from "./registry";

export default function GameScramble({ section, onScore }: GameProps) {
  const segments = useMemo(() => phraseChunks(section.text, 7), [section.text]);
  const [pool, setPool] = useState<number[]>([]);
  const [order, setOrder] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const [seed, setSeed] = useState(0);

  useEffect(() => {
    const indexed = segments.map((_, index) => index);
    let mixed = shuffle(indexed);
    if (mixed.length > 1 && mixed.every((value, index) => value === indexed[index])) {
      mixed = [...mixed.slice(1), mixed[0]];
    }
    setPool(mixed);
    setOrder([]);
    setChecked(false);
  }, [segments, seed]);

  const correct = order.filter((segmentIndex, position) => segmentIndex === position).length;
  const complete = order.length === segments.length;

  if (segments.length < 2) {
    return (
      <div className="stage">
        <p className="notice">
          This passage is a single line — too short to scramble. Try <strong>Type It</strong> or
          pick a longer text.
        </p>
      </div>
    );
  }

  return (
    <div className="stage">
      <div className="stage-head">
        <span className="eyebrow">Rebuild the order</span>
        <span className="stage-count">
          {order.length} / {segments.length} placed
        </span>
      </div>

      <div className="scramble">
        <div>
          <p className="scramble-label">Loose pieces</p>
          <div className="scramble-pool">
            {pool.map((segmentIndex) => {
              const placed = order.includes(segmentIndex);
              return (
                <button
                  key={segmentIndex}
                  className={`piece ${placed ? "piece-used" : ""}`}
                  disabled={placed || checked}
                  onClick={() => setOrder((prev) => [...prev, segmentIndex])}
                >
                  {segments[segmentIndex]}
                </button>
              );
            })}
            {pool.length === order.length && <p className="stage-hint">All pieces placed.</p>}
          </div>
        </div>

        <div>
          <p className="scramble-label">Your order</p>
          <ol className="order-list">
            {order.map((segmentIndex, position) => {
              const isRight = checked ? segmentIndex === position : null;
              return (
                <li key={`${segmentIndex}-${position}`}>
                  <button
                    className={`order-item ${isRight === null ? "" : isRight ? "ok" : "bad"}`}
                    disabled={checked}
                    onClick={() => setOrder((prev) => prev.filter((_, i) => i !== position))}
                    title="Remove from order"
                  >
                    <span className="order-num">{position + 1}</span>
                    <span>{segments[segmentIndex]}</span>
                  </button>
                </li>
              );
            })}
            {order.length === 0 && <li className="stage-hint">Tap a piece to place it here.</li>}
          </ol>
        </div>
      </div>

      <div className="game-actions">
        {!checked ? (
          <>
            <button
              className="btn btn-primary"
              disabled={!complete}
              onClick={() => {
                setChecked(true);
                onScore(Math.round((100 * correct) / segments.length));
              }}
            >
              Check order
            </button>
            <button className="btn btn-quiet" onClick={() => setSeed((s) => s + 1)}>
              Reshuffle
            </button>
          </>
        ) : (
          <button className="btn btn-ghost" onClick={() => setSeed((s) => s + 1)}>
            Try again
          </button>
        )}
      </div>
      {checked && (
        <p className="stage-note">
          {correct} of {segments.length} pieces landed exactly right. Green marks a correct slot.
        </p>
      )}
    </div>
  );
}
