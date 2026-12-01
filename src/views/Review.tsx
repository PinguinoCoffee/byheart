import { useMemo } from "react";
import { useStore } from "../lib/store";
import type { Navigate } from "../routes";
import { isDue, relativeDueLabel, todayISO, masteryLabel, REVIEW_INTERVALS } from "../lib/srs";
import { EmptyState, Icon, Ring } from "../components/ui";

export default function Review({ navigate }: { navigate: Navigate }) {
  const { state } = useStore();
  const today = todayISO();

  const due = useMemo(
    () => state.memos.filter((memo) => isDue(memo)).sort((a, b) => a.due.localeCompare(b.due)),
    [state.memos],
  );
  const upcoming = useMemo(
    () =>
      state.memos
        .filter((memo) => memo.due > today)
        .sort((a, b) => a.due.localeCompare(b.due))
        .slice(0, 10),
    [state.memos, today],
  );
  const overdue = due.filter((memo) => memo.due < today).length;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Spaced repetition</p>
          <h1>Review queue</h1>
          <p className="page-sub">
            {due.length === 0
              ? `Nothing due today. ${upcoming.length ? `Next up: ${relativeDueLabel(upcoming[0].due)}.` : ""}`
              : `${due.length} due${overdue ? ` · ${overdue} overdue` : ""} · recall first, then check`}
          </p>
        </div>
        {due.length > 0 && (
          <div className="head-actions">
            <button className="btn btn-primary" onClick={() => navigate({ name: "practice", id: due[0].id })}>
              <Icon name="play" size={15} /> Start with “{due[0].title}”
            </button>
          </div>
        )}
      </header>

      {due.length === 0 ? (
        <EmptyState
          title="You are caught up"
          body="Reviews appear here as their intervals come around. The ladder runs 1, 3, 7, 18, 45 and 120 days — and it shortens or lengthens based on how the recall actually went."
          action={
            <button className="btn btn-ghost" onClick={() => navigate({ name: "library" })}>
              Go to library
            </button>
          }
        />
      ) : (
        <div className="review-list">
          {due.map((memo) => (
            <div key={memo.id} className="card review-row">
              <Ring value={memo.mastery} size={44} />
              <div className="review-main">
                <h3>{memo.title}</h3>
                <p className="memo-meta">
                  <span className={`due ${isDue(memo) ? "due-now" : ""}`}>
                    <Icon name="clock" size={14} /> {relativeDueLabel(memo.due)}
                  </span>
                  <span>{masteryLabel(memo.mastery)}</span>
                  <span>level {memo.step + 1} · next gap {REVIEW_INTERVALS[memo.step]} days</span>
                </p>
              </div>
              <div className="review-actions">
                <button
                  className="btn btn-ghost"
                  onClick={() => navigate({ name: "practice", id: memo.id })}
                >
                  Practice
                </button>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => navigate({ name: "practice", id: memo.id })}
                >
                  Review now
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {upcoming.length > 0 && (
        <>
          <h2 className="section-title">Coming up</h2>
          <div className="card upnext">
            {upcoming.map((memo) => (
              <button
                key={memo.id}
                className="upnext-row"
                onClick={() => navigate({ name: "practice", id: memo.id })}
              >
                <span>{memo.title}</span>
                <span className="upnext-date">{relativeDueLabel(memo.due)}</span>
              </button>
            ))}
          </div>
        </>
      )}

      <p className="page-foot">
        A scored Practice or Test game on the due day moves the ladder. 85%+ moves it forward, 60–84%
        holds it, below 60% steps back. Learn games never change the schedule.
      </p>
    </div>
  );
}
