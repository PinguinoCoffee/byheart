import { useMemo, useState, type ComponentType } from "react";
import { useStore, type SessionResult } from "../lib/store";
import type { Navigate } from "../routes";
import type { Phase } from "../types";
import { GAMES, PHASES, type GameId, type GameProps } from "../games/registry";
import { deadlineInfo, isDue, masteryLabel, intervalLabel, relativeDueLabel } from "../lib/srs";
import { Icon, Ring } from "../components/ui";
import GameTapReveal from "../games/GameTapReveal";
import GameSlider from "../games/GameSlider";
import GameListen from "../games/GameListen";
import GameFirstLetter from "../games/GameFirstLetter";
import GameBlanks from "../games/GameBlanks";
import GameScramble from "../games/GameScramble";
import GameTypeIt from "../games/GameTypeIt";
import GameMultipleChoice from "../games/GameMultipleChoice";
import GameSpeakIt from "../games/GameSpeakIt";
import GameScene from "../games/GameScene";

const COMPONENTS: Record<GameId, ComponentType<GameProps>> = {
  tap: GameTapReveal,
  slider: GameSlider,
  listen: GameListen,
  first: GameFirstLetter,
  blanks: GameBlanks,
  scramble: GameScramble,
  type: GameTypeIt,
  choice: GameMultipleChoice,
  speak: GameSpeakIt,
  scene: GameScene,
};

type Props = { navigate: Navigate; id: string };

type ResultState = { score: number; gameName: string; session: SessionResult | null };

export default function Practice({ navigate, id }: Props) {
  const { state, recordSession } = useStore();
  const memo = state.memos.find((item) => item.id === id);
  const [sectionIndex, setSectionIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("Practice");
  const [gameId, setGameId] = useState<GameId | null>(null);
  const [result, setResult] = useState<ResultState | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [note, setNote] = useState<string | null>(null);

  const folder = useMemo(
    () => state.folders.find((item) => item.id === memo?.folderId) ?? null,
    [state.folders, memo],
  );

  if (!memo) {
    return (
      <div className="page">
        <p className="notice">That memorization is no longer here.</p>
        <button className="btn btn-primary" onClick={() => navigate({ name: "library" })}>
          Back to library
        </button>
      </div>
    );
  }

  const safeIndex = Math.min(sectionIndex, memo.sections.length - 1);
  const section = memo.sections[safeIndex];
  const game = GAMES.find((item) => item.id === gameId) ?? null;
  const GameComponent = gameId ? COMPONENTS[gameId] : null;

  const selectGame = (nextId: GameId) => {
    setGameId(nextId);
    setResult(null);
    setAttempt((value) => value + 1);
    setNote(null);
  };

  const handleScore = (score: number) => {
    if (!game) return;
    const session = recordSession({
      memoId: memo.id,
      sectionId: section.id,
      game: game.name,
      score,
      scored: true,
    });
    setResult({ score, gameName: game.name, session });
  };

  const handlePractice = () => {
    if (!game) return;
    recordSession({
      memoId: memo.id,
      sectionId: section.id,
      game: game.name,
      score: 0,
      scored: false,
    });
    setNote(`Practice logged — ${game.name} keeps the words warm.`);
  };

  const verdict =
    (result?.score ?? 0) >= 90
      ? "Excellent recall. The next review interval grows."
      : (result?.score ?? 0) >= 70
        ? "Solid. One more pass will lock the wording in."
        : "Not there yet — that is useful information. Stay in Practice games a little longer.";

  return (
    <div className="page practice">
      <header className="page-head practice-head">
        <div>
          <button className="back-link" onClick={() => navigate({ name: "library" })}>
            <Icon name="back" size={16} /> Library
          </button>
          <h1>{memo.title}</h1>
          <p className="practice-meta">
            {folder && (
              <span className="memo-folder">
                <span className="folder-dot" style={{ background: folder.color }} />
                {folder.name}
              </span>
            )}
            <span className={`due ${isDue(memo) ? "due-now" : ""}`}>
              <Icon name="clock" size={14} /> {relativeDueLabel(memo.due)}
            </span>
            <span>{masteryLabel(memo.mastery)}</span>
            <span>Level {memo.step + 1} of 6 · {intervalLabel(memo.step)}</span>
            {memo.deadline && <span className="badge">{deadlineInfo(memo)}</span>}
          </p>
        </div>
        <div className="head-actions">
          <button className="btn btn-quiet" onClick={() => navigate({ name: "edit", id: memo.id })}>
            <Icon name="edit" size={15} /> Edit
          </button>
          <Ring value={memo.mastery} size={58} />
        </div>
      </header>

      {memo.sections.length > 1 && (
        <div className="parts">
          <span className="side-label">Parts</span>
          <div className="chips">
            {memo.sections.map((part, index) => (
              <button
                key={part.id}
                className={`part-chip ${index === safeIndex ? "active" : ""}`}
                onClick={() => {
                  setSectionIndex(index);
                  setResult(null);
                  setAttempt((value) => value + 1);
                }}
              >
                <strong>{index + 1}</strong>
                <span>{part.mastery}%</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {note && <p className="notice">{note}</p>}

      {!gameId && (
        <>
          <div className="phase-tabs">
            {PHASES.map((item) => (
              <button
                key={item}
                className={`phase-tab ${phase === item ? "active" : ""}`}
                onClick={() => setPhase(item)}
              >
                {item}
                <span>{GAMES.filter((entry) => entry.phase === item).length} games</span>
              </button>
            ))}
          </div>

          <div className="game-grid">
            {GAMES.filter((entry) => entry.phase === phase).map((entry) => (
              <button key={entry.id} className="game-card" onClick={() => selectGame(entry.id)}>
                <span className="game-mark">{entry.mark}</span>
                <span className="game-name">{entry.name}</span>
                <span className="game-blurb">{entry.blurb}</span>
                <span className={`game-badge ${entry.scored ? "scored" : ""}`}>
                  {entry.scored ? "Counts toward mastery" : "No score · warm-up"}
                </span>
              </button>
            ))}
          </div>
          <p className="page-foot">
            Start with Learn to absorb the wording, move to Practice for retrieval with clues, then
            prove it in Test. All ten games are included.
          </p>
        </>
      )}

      {gameId && GameComponent && (
        <div className="practice-stage">
          <div className="stage-bar">
            <button className="btn btn-quiet btn-sm" onClick={() => { setGameId(null); setResult(null); }}>
              <Icon name="back" size={15} /> All games
            </button>
            <span className="stage-bar-title">
              <span className="game-mark sm">{game?.mark}</span>
              {game?.name}
              {memo.sections.length > 1 && <span className="badge">Part {safeIndex + 1}</span>}
            </span>
            <span className="stage-bar-hint">{game?.scored ? "Scored" : "Practice only"}</span>
          </div>

          {result ? (
            <div className="card result">
              <p className="eyebrow">{result.gameName} · part {safeIndex + 1}</p>
              <div className="score-row">
                <span className="score-big">{result.score}%</span>
                <div>
                  <p className="verdict">{verdict}</p>
                  <p className="side-hint">Section mastery now {result.session?.mastery ?? section.mastery}%</p>
                </div>
              </div>
              <div className="result-stats">
                <div>
                  <span>Points</span>
                  <strong>+{result.session?.points ?? 0}</strong>
                </div>
                <div>
                  <span>Mastery</span>
                  <strong>
                    {(result.session?.delta ?? 0) >= 0 ? "▲" : "▼"} {Math.abs(result.session?.delta ?? 0)}
                  </strong>
                </div>
                <div>
                  <span>Next review</span>
                  <strong>{relativeDueLabel(result.session?.nextDue ?? memo.due)}</strong>
                </div>
                <div>
                  <span>Review level</span>
                  <strong>{(result.session?.step ?? memo.step) + 1} of 6</strong>
                </div>
              </div>
              <div className="game-actions">
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    setResult(null);
                    setAttempt((value) => value + 1);
                  }}
                >
                  Play again
                </button>
                <button className="btn btn-ghost" onClick={() => { setGameId(null); setResult(null); }}>
                  Another game
                </button>
                <button className="btn btn-quiet" onClick={() => navigate({ name: "library" })}>
                  Library
                </button>
              </div>
            </div>
          ) : (
            <GameComponent
              key={`${gameId}-${section.id}-${attempt}`}
              memo={memo}
              section={section}
              sectionIndex={safeIndex}
              sectionCount={memo.sections.length}
              onScore={handleScore}
              onPractice={handlePractice}
              onSwitchGame={selectGame}
            />
          )}
        </div>
      )}
    </div>
  );
}
