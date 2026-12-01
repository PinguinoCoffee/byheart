import { useMemo, useRef, useState } from "react";
import { useStore } from "../lib/store";
import type { Navigate } from "../routes";
import type { ImportedDoc } from "../types";
import { countWords, splitIntoParts } from "../lib/text";
import { IMPORT_ACCEPT, parseFiles, suggestParts } from "../lib/import";
import { LIBRARY } from "../lib/library";
import { Field, Icon } from "../components/ui";

type Props = { navigate: Navigate; id?: string };

export default function Editor({ navigate, id }: Props) {
  const { state, createMemo, updateMemoText, createFolder } = useStore();
  const existing = state.memos.find((memo) => memo.id === id);

  const [title, setTitle] = useState(existing?.title ?? "");
  const [text, setText] = useState(
    existing ? existing.sections.map((section) => section.text).join("\n\n") : "",
  );
  const [folderId, setFolderId] = useState(existing?.folderId ?? "");
  const [chunked, setChunked] = useState(existing?.chunked ?? false);
  const [parts, setParts] = useState(
    existing && existing.sections.length > 1
      ? existing.sections.length
      : suggestParts(countWords(existing ? existing.sections[0].text : "")),
  );
  const [deadline, setDeadline] = useState(existing?.deadline ?? "");
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importDocs, setImportDocs] = useState<ImportedDoc[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const words = countWords(text);
  const chunks = useMemo(() => (chunked ? splitIntoParts(text, parts) : []), [chunked, text, parts]);

  const applyLib = (index: number) => {
    const item = LIBRARY[index];
    const itemWords = countWords(item.text);
    setTitle(item.title);
    setText(item.text);
    setParts(suggestParts(itemWords));
    setChunked(itemWords > 120);
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setImporting(true);
    setImportErrors([]);
    const { docs, errors } = await parseFiles(Array.from(files));
    setImportErrors(errors);
    if (docs.length === 1 && !text.trim()) {
      const doc = docs[0];
      const docWords = countWords(doc.text);
      setTitle(doc.title);
      setText(doc.text);
      setParts(suggestParts(docWords));
      setChunked(docWords > 120);
      setImportDocs([]);
    } else {
      setImportDocs(docs);
    }
    setImporting(false);
  };

  const addImported = () => {
    const createdFolders = new Map<string, string>();
    let lastId = "";
    for (const doc of importDocs) {
      let targetFolder: string | null = null;
      if (doc.folder) {
        const key = doc.folder.toLowerCase();
        const known = state.folders.find((folder) => folder.name.toLowerCase() === key);
        targetFolder = known?.id ?? createdFolders.get(key) ?? null;
        if (!targetFolder) {
          targetFolder = createFolder(doc.folder);
          createdFolders.set(key, targetFolder);
        }
      }
      const docWords = countWords(doc.text);
      lastId = createMemo({
        title: doc.title,
        text: doc.text,
        folderId: targetFolder,
        chunked: docWords > 120,
        parts: suggestParts(docWords),
      });
    }
    const count = importDocs.length;
    setImportDocs([]);
    if (count === 1 && lastId) navigate({ name: "practice", id: lastId });
    else navigate({ name: "library" });
  };

  const save = () => {
    if (words < 1) {
      setError("Add the passage you want to memorize first.");
      return;
    }
    const payload = {
      title: title.trim() || text.trim().split(/\s+/).slice(0, 8).join(" "),
      text: text.trim(),
      folderId: folderId || null,
      chunked,
      parts: Math.max(2, parts),
      deadline: deadline || null,
    };
    if (existing) {
      updateMemoText(existing.id, payload);
      navigate({ name: "practice", id: existing.id });
      return;
    }
    const newId = createMemo(payload);
    navigate({ name: "practice", id: newId });
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <button className="back-link" onClick={() => navigate({ name: "library" })}>
            <Icon name="back" size={16} /> Library
          </button>
          <h1>{existing ? "Edit text" : "New memorization"}</h1>
          <p className="page-sub">
            Paste anything — speech, poem, verse, script, vocabulary. Chunking, folders and deadlines
            are all free here.
          </p>
        </div>
      </header>

      <div className="editor-grid">
        <div className="card form-card">
          <Field label="Title">
            <input
              className="input"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. The Gettysburg Address"
            />
          </Field>
          <Field label="Passage" hint={`${words} words · ${text.length} characters`}>
            <textarea
              className="textarea body-input"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={"Paste your text here.\n\nFor a script, start each line with the speaker's name and a colon:\n\nMARA: You came back up the hill in this weather?"}
              spellCheck={false}
            />
          </Field>
          {error && <p className="notice notice-warn">{error}</p>}
          <div className="editor-actions">
            <button className="btn btn-quiet" onClick={() => navigate({ name: "library" })}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={save}>
              {existing ? "Save changes" : "Start memorizing"}
            </button>
          </div>
        </div>

        <aside className="editor-side">
          <section className="card side-card">
            <h3>Organize</h3>
            <Field label="Folder" hint="Unlimited folders, no upgrade.">
              <select className="select" value={folderId} onChange={(event) => setFolderId(event.target.value)}>
                <option value="">No folder</option>
                {state.folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
              </select>
            </Field>
            <button className="btn btn-quiet btn-sm" onClick={() => navigate({ name: "folders" })}>
              Manage folders
            </button>
          </section>

          <section className="card side-card">
            <div className="side-card-head">
              <h3>Split into parts</h3>
              <button
                className={`toggle ${chunked ? "on" : ""}`}
                onClick={() => setChunked((value) => !value)}
                aria-pressed={chunked}
                aria-label="Toggle chunking"
              >
                <span />
              </button>
            </div>
            <p className="side-hint">
              Long passages are easier to swallow in sections. Each part keeps its own mastery score.
            </p>
            {chunked && (
              <>
                <div className="slider-row">
                  <input
                    type="range"
                    className="range"
                    min={2}
                    max={12}
                    value={parts}
                    onChange={(event) => setParts(Number(event.target.value))}
                  />
                  <span className="slider-value">{parts} parts</span>
                </div>
                <div className="parts-preview">
                  {chunks.map((chunk, index) => (
                    <span key={index} className="part-preview">
                      <strong>{index + 1}</strong> {countWords(chunk)}w
                    </span>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className="card side-card">
            <h3>Deadline</h3>
            <p className="side-hint">
              Set the day you want to be performance-ready. Reviews compress to fit — the scheduling
              upgrade other apps charge for.
            </p>
            <input
              type="date"
              className="input"
              value={deadline}
              min={new Date().toISOString().slice(0, 10)}
              onChange={(event) => setDeadline(event.target.value)}
            />
            {deadline && (
              <button className="btn btn-quiet btn-sm" onClick={() => setDeadline("")}>
                Clear deadline
              </button>
            )}
          </section>

          <section className="card side-card">
            <h3>Import files</h3>
            <p className="side-hint">PDF, TXT, Markdown, CSV (title, body) or JSON — many texts at once.</p>
            <div
              className={`import-drop ${dragging ? "dragging" : ""}`}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                void handleFiles(event.dataTransfer.files);
              }}
              onClick={() => fileRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "Enter") fileRef.current?.click();
              }}
            >
              <Icon name="upload" size={20} />
              <span>{importing ? "Reading files…" : "Drop files or click to browse"}</span>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept={IMPORT_ACCEPT}
              multiple
              hidden
              onChange={(event) => void handleFiles(event.target.files)}
            />
            {importErrors.length > 0 && (
              <ul className="import-errors">
                {importErrors.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            )}
            {importDocs.length > 0 && (
              <div className="import-queue">
                <p className="side-hint">{importDocs.length} texts ready</p>
                <ul>
                  {importDocs.map((doc, index) => (
                    <li key={`${doc.title}-${index}`}>
                      <strong>{doc.title}</strong>
                      <span>{countWords(doc.text)} words</span>
                    </li>
                  ))}
                </ul>
                <div className="game-actions">
                  <button className="btn btn-primary btn-sm" onClick={addImported}>
                    Add all {importDocs.length}
                  </button>
                  <button className="btn btn-quiet btn-sm" onClick={() => setImportDocs([])}>
                    Discard
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className="card side-card">
            <details>
              <summary>
                <h3>Starter library</h3>
              </summary>
              <p className="side-hint">Public-domain texts to practise with right now.</p>
              <ul className="library-list">
                {LIBRARY.map((item, index) => (
                  <li key={item.title}>
                    <button className="library-item" onClick={() => applyLib(index)}>
                      <span>
                        <strong>{item.title}</strong>
                        <em>{item.note}</em>
                      </span>
                      <span className="badge">{item.category}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          </section>
        </aside>
      </div>
    </div>
  );
}
