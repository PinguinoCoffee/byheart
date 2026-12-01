import { useState } from "react";
import { useStore } from "../lib/store";
import type { Navigate } from "../routes";
import { Icon, EmptyState } from "../components/ui";

export default function Folders({ navigate }: { navigate: Navigate }) {
  const { state, createFolder, renameFolder, deleteFolder } = useStore();
  const [name, setName] = useState("");

  const add = () => {
    if (!name.trim()) return;
    createFolder(name);
    setName("");
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Collections</p>
          <h1>Folders</h1>
          <p className="page-sub">
            Group texts by course, performance, sermon series or exam. As many folders as you like.
          </p>
        </div>
      </header>

      <div className="card inline-form">
        <input
          className="input"
          placeholder="New folder name — e.g. Audition sides"
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") add();
          }}
        />
        <button className="btn btn-primary" onClick={add}>
          <Icon name="plus" size={16} /> Create folder
        </button>
      </div>

      {state.folders.length === 0 ? (
        <EmptyState
          title="No folders yet"
          body="Folders keep a long library readable. Create one above, then assign texts while editing them."
        />
      ) : (
        <div className="folder-grid">
          {state.folders.map((folder) => {
            const memos = state.memos.filter((memo) => memo.folderId === folder.id);
            const mastered = memos.filter((memo) => memo.mastery >= 90).length;
            const words = memos.reduce(
              (sum, memo) => sum + memo.sections.reduce((inner, section) => inner + section.text.split(/\s+/).length, 0),
              0,
            );
            return (
              <article key={folder.id} className="card folder-card">
                <div className="folder-card-head">
                  <span className="folder-dot lg" style={{ background: folder.color }} />
                  <h3>{folder.name}</h3>
                </div>
                <p className="memo-meta">
                  <span>{memos.length} texts</span>
                  <span>{mastered} mastered</span>
                  <span>{words} words</span>
                </p>
                <div className="folder-actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => navigate({ name: "library", folderId: folder.id })}>
                    Open
                  </button>
                  <button
                    className="icon-btn"
                    aria-label={`Rename ${folder.name}`}
                    onClick={() => {
                      const next = window.prompt("Rename folder", folder.name);
                      if (next && next.trim()) renameFolder(folder.id, next);
                    }}
                  >
                    <Icon name="edit" size={15} />
                  </button>
                  <button
                    className="icon-btn"
                    aria-label={`Delete ${folder.name}`}
                    onClick={() => {
                      if (window.confirm(`Delete “${folder.name}”? Its texts stay in your library.`)) {
                        deleteFolder(folder.id);
                      }
                    }}
                  >
                    <Icon name="trash" size={15} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="page-foot">
        Deleting a folder never deletes a memorization — it simply becomes unfiled.
      </p>
    </div>
  );
}
