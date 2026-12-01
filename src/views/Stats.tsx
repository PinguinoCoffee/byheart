import { useMemo } from "react";
import { useStore } from "../lib/store";
import type { Navigate } from "../routes";
import { addDays, masteryLabel, streakDays, todayISO } from "../lib/srs";
import { downloadFile, memosToCsv } from "../lib/export";
import { GAMES } from "../games/registry";

export default function Stats({ navigate }: { navigate: Navigate }) {
  const { state } = useStore();
  const today = todayISO();

  const scored = useMemo(() => state.sessions.filter((session) => session.scored), [state.sessions]);
  const totalPoints = state.memos.reduce((sum, memo) => sum + memo.points, 0);
  const mastered = state.memos.filter((memo) => memo.mastery >= 90).length;
  const avgScore = scored.length
    ? Math.round(scored.reduce((sum, session) => sum + session.score, 0) / scored.length)
    : 0;
  const streak = streakDays(state.sessions.map((session) => session.at.slice(0, 10)), today);

  const days = useMemo(
    () => Array.from({ length: 14 }, (_, index) => addDays(today, index - 13)),
    [today],
  );

  const perDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const session of state.sessions) {
      const day = session.at.slice(0, 10);
      map.set(day, (map.get(day) ?? 0) + 1);
    }
    return days.map((day) => ({ day, count: map.get(day) ?? 0 }));
  }, [state.sessions, days]);

  const maxPerDay = Math.max(1, ...perDay.map((entry) => entry.count));

  const byGame = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const session of scored) {
      const entry = map.get(session.game) ?? { count: 0, total: 0 };
      entry.count += 1;
      entry.total += session.score;
      map.set(session.game, entry);
    }
    return [...map.entries()]
      .map(([game, value]) => ({ game, count: value.count, avg: Math.round(value.total / value.count) }))
      .sort((a, b) => b.count - a.count);
  }, [scored]);

  const buckets = [
    { label: "New", test: (value: number) => value === 0 },
    { label: "Learning", test: (value: number) => value > 0 && value < 65 },
    { label: "Strong", test: (value: number) => value >= 65 && value < 90 },
    { label: "Mastered", test: (value: number) => value >= 90 },
  ].map((bucket) => ({
    ...bucket,
    count: state.memos.filter((memo) => bucket.test(memo.mastery)).length,
  }));

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Practice history · all of it</p>
          <h1>Progress</h1>
          <p className="page-sub">
            Detailed stats are normally a paid add-on. Here they are just... here.
          </p>
        </div>
        <div className="head-actions">
          <button
            className="btn btn-ghost"
            onClick={() =>
              downloadFile(
                `by-heart-library-${today}.csv`,
                memosToCsv(state.memos, state.folders),
                "text/csv;charset=utf-8",
              )
            }
          >
            Export CSV
          </button>
          <button className="btn btn-primary" onClick={() => navigate({ name: "review" })}>
            Review queue
          </button>
        </div>
      </header>

      <div className="stat-grid">
        <div className="stat">
          <span className="stat-value">{state.memos.length}</span>
          <span className="stat-label">memorizations</span>
        </div>
        <div className="stat">
          <span className="stat-value">{mastered}</span>
          <span className="stat-label">mastered (90%+)</span>
        </div>
        <div className="stat">
          <span className="stat-value">{scored.length}</span>
          <span className="stat-label">scored reviews</span>
        </div>
        <div className="stat">
          <span className="stat-value">{avgScore}%</span>
          <span className="stat-label">average recall</span>
        </div>
        <div className="stat">
          <span className="stat-value">{totalPoints}</span>
          <span className="stat-label">points</span>
        </div>
        <div className="stat">
          <span className="stat-value">{streak}</span>
          <span className="stat-label">day streak</span>
        </div>
      </div>

      <section className="card">
        <h3>Last 14 days</h3>
        <div className="bars">
          {perDay.map((entry) => (
            <div key={entry.day} className="bar-col" title={`${entry.day}: ${entry.count} sessions`}>
              <div className="bar-track">
                <div
                  className="bar"
                  style={{ height: `${Math.max(4, (entry.count / maxPerDay) * 100)}%` }}
                />
              </div>
              <span className="bar-label">{entry.day.slice(8)}</span>
            </div>
          ))}
        </div>
        {state.sessions.length === 0 && (
          <p className="side-hint">No sessions logged yet. Play a scored game and this fills in.</p>
        )}
      </section>

      <div className="circle-layout">
        <section className="card">
          <h3>Mastery spread</h3>
          <ul className="bucket-list">
            {buckets.map((bucket) => (
              <li key={bucket.label}>
                <span>{bucket.label}</span>
                <div className="bucket-track">
                  <div
                    className="bucket-fill"
                    style={{
                      width: `${state.memos.length ? (bucket.count / state.memos.length) * 100 : 0}%`,
                    }}
                  />
                </div>
                <strong>{bucket.count}</strong>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h3>Games, by use</h3>
          {byGame.length === 0 ? (
            <p className="side-hint">Play a scored game to see which ones carry your recall.</p>
          ) : (
            <ul className="game-usage">
              {byGame.map((row) => (
                <li key={row.game}>
                  <span>{row.game}</span>
                  <strong>{row.avg}%</strong>
                  <em>{row.count}×</em>
                </li>
              ))}
            </ul>
          )}
          <p className="side-hint">
            {GAMES.filter((game) => !game.scored).length} familiarisation games logged below are
            practice-only and never move the review ladder.
          </p>
        </section>
      </div>

      <h2 className="section-title">Recent sessions</h2>
      {state.sessions.length === 0 ? (
        <p className="notice">Nothing yet — your first scored game starts the history.</p>
      ) : (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>When</th>
                <th>Text</th>
                <th>Game</th>
                <th>Score</th>
                <th>Points</th>
              </tr>
            </thead>
            <tbody>
              {state.sessions.slice(0, 12).map((session) => (
                <tr key={session.id}>
                  <td>{new Date(session.at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</td>
                  <td>
                    <button className="link-btn" onClick={() => navigate({ name: "practice", id: session.memoId })}>
                      {session.memoTitle}
                    </button>
                  </td>
                  <td>{session.game}</td>
                  <td>{session.scored ? `${session.score}%` : "—"}</td>
                  <td>+{session.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="page-foot">
        Mastery blends your recent scores with how much of each section you have practised.
        {state.memos[0] ? ` Example: ${state.memos[0].title} is ${masteryLabel(state.memos[0].mastery)}.` : ""}
      </p>
    </div>
  );
}
