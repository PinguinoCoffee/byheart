import { useEffect, useMemo, useRef, useState } from "react";
import { parseScene } from "../lib/text";
import type { GameProps } from "./registry";

export default function GameScene({ memo, onScore, onSwitchGame }: GameProps) {
  const scene = useMemo(
    () => parseScene(memo.sections.map((section) => section.text).join("\n\n")),
    [memo.sections],
  );
  const [role, setRole] = useState<string>("all");
  const [position, setPosition] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [tally, setTally] = useState({ got: 0, missed: 0 });
  const [done, setDone] = useState(false);
  const currentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPosition(0);
    setRevealed(false);
    setTally({ got: 0, missed: 0 });
    setDone(false);
  }, [role, memo.id]);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [position]);

  if (scene.speakers.length === 0) {
    return (
      <div className="stage">
        <div className="notice">
          <strong>No speaker labels found.</strong> Run Scene expects lines like
          <code> MARA: You came back up the hill in this weather?</code>
          <br />
          You can also rehearse the whole piece with the other games.
        </div>
        <div className="game-actions">
          <button className="btn btn-primary" onClick={() => onSwitchGame("first")}>
            Try First Letter
          </button>
          <button className="btn btn-ghost" onClick={() => onSwitchGame("type")}>
            Try Type It
          </button>
        </div>
      </div>
    );
  }

  const total = scene.lines.length;
  const current = position < total ? scene.lines[position] : null;
  const isMine = (speaker: string | null) => role === "all" || speaker === role;

  const advance = () => {
    setRevealed(false);
    setPosition((p) => p + 1);
  };

  const grade = (ok: boolean) => {
    setTally((t) => ({ got: t.got + (ok ? 1 : 0), missed: t.missed + (ok ? 0 : 1) }));
    advance();
  };

  const finished = position >= total;

  return (
    <div className="stage">
      <div className="stage-head">
        <span className="eyebrow">Rehearse the scene</span>
        <span className="stage-count">
          Line {Math.min(position + 1, total)} of {total}
        </span>
      </div>

      <div className="role-picker">
        <span className="scramble-label">Your role</span>
        <div className="chips">
          <button
            className={`chip ${role === "all" ? "active" : ""}`}
            onClick={() => setRole("all")}
          >
            All roles
          </button>
          {scene.speakers.map((speaker) => (
            <button
              key={speaker}
              className={`chip ${role === speaker ? "active" : ""}`}
              onClick={() => setRole(speaker)}
            >
              {speaker}
            </button>
          ))}
        </div>
      </div>

      <div className="scene">
        {scene.lines.map((line, index) => {
          const past = index < position;
          const active = index === position;
          if (index > position) return null;
          const mine = isMine(line.speaker);
          const showText = past || !mine || revealed || !active;
          return (
            <div
              key={line.id}
              ref={active ? currentRef : null}
              className={`scene-line ${mine ? "mine" : "other"} ${active ? "active" : ""}`}
            >
              {line.speaker ? (
                <>
                  <span className="scene-speaker">{line.speaker}</span>
                  <span className={showText ? "scene-text" : "scene-text blurred"}>
                    {line.text}
                  </span>
                </>
              ) : (
                <em className="scene-direction">{line.text}</em>
              )}
            </div>
          );
        })}
        {position === 0 && (
          <p className="stage-hint">Lines you are not performing stay visible as cues.</p>
        )}
      </div>

      {!finished && current && (
        <div className="game-actions">
          {isMine(current.speaker) ? (
            !revealed ? (
              <button className="btn btn-primary" onClick={() => setRevealed(true)}>
                Reveal my line
              </button>
            ) : (
              <>
                <button className="btn btn-primary" onClick={() => grade(true)}>
                  I had it
                </button>
                <button className="btn btn-ghost" onClick={() => grade(false)}>
                  Missed it
                </button>
              </>
            )
          ) : (
            <button className="btn btn-primary" onClick={advance}>
              Next line
            </button>
          )}
          <span className="stage-hint">
            {tally.got} held · {tally.missed} dropped
          </span>
        </div>
      )}

      {finished && !done && (
        <div className="game-actions">
          <button
            className="btn btn-primary"
            onClick={() => {
              setDone(true);
              const attempts = tally.got + tally.missed;
              onScore(attempts === 0 ? 100 : Math.round((100 * tally.got) / attempts));
            }}
          >
            Finish the scene
          </button>
          <button
            className="btn btn-ghost"
            onClick={() => {
              setPosition(0);
              setRevealed(false);
              setTally({ got: 0, missed: 0 });
            }}
          >
            Run it again
          </button>
        </div>
      )}

      <p className="stage-note">
        Cues from other characters appear automatically, the way a rehearsal works — no scene
        partner required.
      </p>
    </div>
  );
}
