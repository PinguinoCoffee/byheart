import { useEffect, useMemo, useState } from "react";
import { useStore } from "../lib/store";
import type { Navigate } from "../routes";
import { isDue, relativeDueLabel, deadlineInfo, masteryLabel } from "../lib/srs";
import { countWords } from "../lib/text";
import { EmptyState, Icon, Ring } from "../components/ui";

type Props = { navigate: Navigate; folderId?: string | null };

export default function Library({ navigate, folderId }: Props) {
  const { state, deleteMemo } = useStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string | null>(folderId ?? null);
  const [sort, setSort] = useState<"review" | "recent" | "mastery" | "title">("review");

  useEffect(() => {
    setFilter(folderId ?? null);
  }, [folderId]);

  const due = useMemo(() => state.memos.filter((memo) => isDue(memo)), [state.memos]);

  const memos = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = state.memos.filter((memo) => {
      const matchesFilter = filter ? memo.folderId === filter : true;
      const matchesQuery =
        !needle ||
        memo.title.toLowerCase().includes(needle) ||
        memo.sections.some((section) => section.text.toLowerCase().includes(needle));
      return matchesFilter && matchesQuery;
    });
    return list.sort((a, b) => {
      if (sort === "recent") return b.createdAt.localeCompare(a.createdAt);
      if (sort === "mastery") return a.mastery - b.mastery;
      if (sort === "title") return a.title.localeCompare(b.title);
      return a.due.localeCompare(b.due) || a.title.localeCompare(b.title);
    });
  }, [state.memos, filter, query, sort]);

  const activeFolder = state.folders.find((folder) => folder.id === filter) ?? null;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Your collection · unlimited</p>
          <h1>{activeFolder ? activeFolder.name : "Library"}</h1>
          <p className="page-sub">
            {state.memos.length} memorization{state.memos.length === 1 ? "" : "s"} · {due.length} due
            today · every feature included
          </p>
        </div>
        <div className="head-actions">
          <button className="btn btn-quiet" onClick={() => navigate({ name: "review" })}>
            <Icon name="clock" size={16} /> Review queue
          </button>
          <button className="btn btn-primary" onClick={() => navigate({ name: "edit" })}>
            <Icon name="plus" size={16} /> New text
          </button>
        </div>
      </header>

      {due.length > 0 && (
        <div className="due-banner">
          <div className="due-banner-text">
            <strong>
              {due.length} text{due.length === 1 ? "" : "s"} ready for review
            </strong>
            <span>Recall today is what keeps it yours next month.</span>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => navigate({ name: "practice", id: due[0].id })}>
            Review now
          </button>
        </div>
      )}

      <div className="toolbar">
        <input
          className="input search"
          placeholder="Search titles and passages…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="chips chip-scroll">
          <button className={`chip ${filter === null ? "active" : ""}`} onClick={() => setFilter(null)}>
            All
          </button>
          {state.folders.map((folder) => (
            <button
              key={folder.id}
              className={`chip ${filter === folder.id ? "active" : ""}`}
              onClick={() => setFilter(folder.id)}
            >
              <span className="folder-dot" style={{ background: folder.color }} />
              {folder.name}
            </button>
          ))}
          <button className="chip chip-ghost" onClick={() => navigate({ name: "folders" })}>
            Manage folders
          </button>
        </div>
        <select className="select" value={sort} onChange={(event) => setSort(event.target.value as typeof sort)}>
          <option value="review">Review first</option>
          <option value="recent">Recently added</option>
          <option value="mastery">Least mastered</option>
          <option value="title">A–Z</option>
        </select>
      </div>

      {memos.length === 0 ? (
        <EmptyState
          title={query || filter ? "Nothing matches yet" : "Your library is waiting"}
          body={
            query || filter
              ? "Try another search, or clear the folder filter."
              : "Paste a speech, poem, verse or script — or pull one from the starter library. There is no limit, and no upgrade button."
          }
          action={
            <button className="btn btn-primary" onClick={() => navigate({ name: "edit" })}>
              Add your first text
            </button>
          }
        />
      ) : (
        <div className="memo-grid">
          {memos.map((memo) => {
            const folder = state.folders.find((f) => f.id === memo.folderId);
            const words = memo.sections.reduce((sum, section) => sum + countWords(section.text), 0);
            const preview = memo.sections[0]?.text.replace(/\s+/g, " ").slice(0, 150) ?? "";
            return (
              <article
                key={memo.id}
                className="memo-card"
                onClick={() => navigate({ name: "practice", id: memo.id })}
                tabIndex={0}
                role="button"
                onKeyDown={(event) => {
                  if (event.key === "Enter") navigate({ name: "practice", id: memo.id });
                }}
              >
                <div className="memo-top">
                  <div>
                    <h3>{memo.title}</h3>
                    <p className="memo-meta">
                      {folder && (
                        <span className="memo-folder">
                          <span className="folder-dot" style={{ background: folder.color }} />
                          {folder.name}
                        </span>
                      )}
                      <span>{words} words</span>
                      {memo.chunked && <span>{memo.sections.length} parts</span>}
                      {memo.library && <span>starter</span>}
                    </p>
                  </div>
                  <Ring value={memo.mastery} />
                </div>
                <p className="memo-preview">{preview}…</p>
                <footer className="memo-foot">
                  <span className={`due ${isDue(memo) ? "due-now" : ""}`}>
                    <Icon name="clock" size={14} />
                    {relativeDueLabel(memo.due)}
                  </span>
                  <span className="memo-status">{deadlineInfo(memo) ?? masteryLabel(memo.mastery)}</span>
                  <div className="memo-tools">
                    <button
                      className="icon-btn"
                      aria-label={`Edit ${memo.title}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        navigate({ name: "edit", id: memo.id });
                      }}
                    >
                      <Icon name="edit" size={15} />
                    </button>
                    <button
                      className="icon-btn"
                      aria-label={`Delete ${memo.title}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        if (window.confirm(`Delete “${memo.title}”? This cannot be undone.`)) {
                          deleteMemo(memo.id);
                        }
                      }}
                    >
                      <Icon name="trash" size={15} />
                    </button>
                  </div>
                </footer>
              </article>
            );
          })}
        </div>
      )}

      {state.memos.length > 0 && (
        <p className="page-foot">
          Today is {new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })} ·
          reviews are scheduled automatically, and a target deadline bends the schedule to fit.
        </p>
      )}
    </div>
  );
}
