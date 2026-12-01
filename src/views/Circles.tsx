import { useMemo, useState } from "react";
import { decodeCode, encodeCode, useStore } from "../lib/store";
import type { Navigate } from "../routes";
import type { CircleMember } from "../types";
import { EmptyState, Icon } from "../components/ui";

const EMOJI = ["🕯️", "📚", "🎭", "🗣️", "⛪", "🎓", "🌿", "⚡", "🎼", "🏛️"];

type Props = { navigate: Navigate; id?: string };

export default function Circles({ navigate, id }: Props) {
  const {
    state,
    createCircle,
    deleteCircle,
    addTextsToCircle,
    removeMemoFromCircle,
    upsertMember,
    removeMember,
    joinCircle,
    updateSettings,
  } = useStore();
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState(EMOJI[0]);
  const [joinCode, setJoinCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const circle = state.circles.find((item) => item.id === id);
  const folders = state.folders;

  const shared = useMemo(() => {
    if (!circle) return [];
    return circle.memoIds
      .map((memoId) => state.memos.find((memo) => memo.id === memoId))
      .filter((memo): memo is NonNullable<typeof memo> => Boolean(memo));
  }, [circle, state.memos]);

  const myPoints = shared.reduce((sum, memo) => sum + memo.points, 0);
  const mastered = shared.filter((memo) => memo.mastery >= 90).length;

  const leaderboard = useMemo(() => {
    if (!circle) return [] as CircleMember[];
    return circle.members
      .map((member) => (member.you ? { ...member, points: myPoints, mastered } : member))
      .sort((a, b) => b.points - a.points);
  }, [circle, myPoints, mastered]);

  const inviteCode = circle
    ? encodeCode({
        v: 1,
        kind: "circle",
        name: circle.name,
        emoji: circle.emoji,
        texts: shared.map((memo) => ({
          title: memo.title,
          text: memo.sections.map((section) => section.text).join("\n\n"),
        })),
        from: { name: state.settings.displayName || "You", points: myPoints, mastered },
      })
    : "";

  const progressCode = encodeCode({
    v: 1,
    kind: "progress",
    name: state.settings.displayName || "You",
    points: myPoints,
    mastered,
  });

  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setMessage(`${label} copied.`);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setMessage("Copy failed — select the code and copy it manually.");
    }
  };

  const handleJoin = () => {
    const payload = decodeCode(joinCode);
    if (!payload || payload.kind !== "circle" || !payload.name || !Array.isArray(payload.texts)) {
      setMessage("That does not look like a circle code. Ask for a fresh copy.");
      return;
    }
    const from = payload.from ?? { name: "Partner", points: 0, mastered: 0 };
    joinCircle(
      {
        id: `joined-${Date.now()}`,
        name: String(payload.name),
        emoji: String(payload.emoji ?? "🕯️"),
        memoIds: [],
        members: [
          {
            id: `joined-member-${Date.now()}`,
            name: String(from.name ?? "Partner"),
            points: Number(from.points ?? 0),
            mastered: Number(from.mastered ?? 0),
            updatedAt: new Date().toISOString(),
          },
        ],
      },
      payload.texts
        .filter((text: any) => text && typeof text.text === "string")
        .map((text: any) => ({ title: String(text.title ?? "Shared text"), text: String(text.text) })),
    );
    setJoinCode("");
    setMessage(`Joined “${payload.name}” with ${payload.texts.length} shared texts.`);
    navigate({ name: "circles" });
  };

  const handleProgress = () => {
    const payload = decodeCode(joinCode);
    if (!circle) return;
    if (!payload || payload.kind !== "progress" || !payload.name) {
      setMessage("Paste a partner update code (or a circle code to join a different circle).");
      return;
    }
    upsertMember(circle.id, {
      name: String(payload.name),
      points: Number(payload.points ?? 0),
      mastered: Number(payload.mastered ?? 0),
      updatedAt: new Date().toISOString(),
    });
    setJoinCode("");
    setMessage(`${payload.name}'s progress updated.`);
  };

  if (!circle) {
    return (
      <div className="page">
        <header className="page-head">
          <div>
            <p className="eyebrow">Study together · unlimited groups</p>
            <h1>Circles</h1>
            <p className="page-sub">
              Share a set of texts and a leaderboard with classmates, a cast or a congregation. No
              account, no server: codes carry the circle between devices.
            </p>
          </div>
        </header>

        <div className="card inline-form">
          <div className="chips">
            {EMOJI.map((item) => (
              <button
                key={item}
                className={`chip emoji-chip ${emoji === item ? "active" : ""}`}
                onClick={() => setEmoji(item)}
                aria-label={`Choose ${item}`}
              >
                {item}
              </button>
            ))}
          </div>
          <input
            className="input"
            placeholder="Circle name — e.g. Friday rehearsal"
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && name.trim()) {
                const created = createCircle(name, emoji);
                setName("");
                navigate({ name: "circles", id: created });
              }
            }}
          />
          <button
            className="btn btn-primary"
            disabled={!name.trim()}
            onClick={() => {
              const created = createCircle(name, emoji);
              setName("");
              navigate({ name: "circles", id: created });
            }}
          >
            <Icon name="plus" size={16} /> Create circle
          </button>
        </div>

        <div className="card join-card">
          <h3>Join with a code</h3>
          <p className="side-hint">
            Paste the invite code a friend shared. It brings their texts, and their progress, with it.
          </p>
          <textarea
            className="textarea code-input"
            value={joinCode}
            onChange={(event) => setJoinCode(event.target.value)}
            placeholder="Paste an invite code…"
            rows={3}
          />
          <div className="game-actions">
            <button className="btn btn-primary btn-sm" disabled={!joinCode.trim()} onClick={handleJoin}>
              Join circle
            </button>
          </div>
          {message && <p className="notice">{message}</p>}
        </div>

        {state.circles.length === 0 ? (
          <EmptyState
            title="No circles yet"
            body="Create one for your class, cast or study group. There is no cap on how many you make or join."
          />
        ) : (
          <div className="circle-grid">
            {state.circles.map((item) => {
              const texts = item.memoIds.length;
              return (
                <article
                  key={item.id}
                  className="card circle-card"
                  onClick={() => navigate({ name: "circles", id: item.id })}
                >
                  <span className="circle-emoji">{item.emoji}</span>
                  <div>
                    <h3>{item.name}</h3>
                    <p className="memo-meta">
                      <span>{item.members.length} members</span>
                      <span>{texts} shared texts</span>
                    </p>
                  </div>
                  <Icon name="play" size={16} />
                </article>
              );
            })}
          </div>
        )}
        <p className="page-foot">
          Circles live in this browser. Copy the invite code to hand the same texts to another device
          or another person — nothing is uploaded.
        </p>
      </div>
    );
  }

  const available = state.memos.filter((memo) => !circle.memoIds.includes(memo.id));

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <button className="back-link" onClick={() => navigate({ name: "circles" })}>
            <Icon name="back" size={16} /> Circles
          </button>
          <h1>
            <span className="circle-emoji inline">{circle.emoji}</span> {circle.name}
          </h1>
          <p className="page-sub">
            {leaderboard.length} members · {shared.length} shared texts · {mastered} mastered
          </p>
        </div>
        <div className="head-actions">
          <input
            className="input input-sm"
            value={state.settings.displayName}
            onChange={(event) => updateSettings({ displayName: event.target.value })}
            aria-label="Your display name in this circle"
          />
          <button
            className="btn btn-quiet"
            onClick={() => {
              if (window.confirm(`Delete “${circle.name}”? The texts stay in your library.`)) {
                deleteCircle(circle.id);
                navigate({ name: "circles" });
              }
            }}
          >
            <Icon name="trash" size={15} /> Delete
          </button>
        </div>
      </header>

      <div className="circle-layout">
        <section className="card">
          <h3>Leaderboard</h3>
          <p className="side-hint">
            Points come from real practice on the shared texts. Parents and teachers: this is per
            device, so ask for a progress code to update a partner's score.
          </p>
          <ol className="leaderboard">
            {leaderboard.map((member, index) => (
              <li key={member.id} className={`lb-row ${member.you ? "me" : ""}`}>
                <span className="lb-rank">{index + 1}</span>
                <span className="lb-name">
                  {member.name}
                  {member.you && <em>you</em>}
                </span>
                <span className="lb-mastered">{member.mastered} mastered</span>
                <span className="lb-points">{member.points} pts</span>
                {!member.you && (
                  <button
                    className="icon-btn"
                    aria-label={`Remove ${member.name}`}
                    onClick={() => removeMember(circle.id, member.id)}
                  >
                    <Icon name="close" size={14} />
                  </button>
                )}
              </li>
            ))}
          </ol>
        </section>

        <section className="card">
          <h3>Invite and keep scores fresh</h3>
          <p className="side-hint">Codes are text, not links — paste them wherever you already talk.</p>
          <label className="field">
            <span className="field-label">Invite code (texts + your stats)</span>
            <textarea className="textarea code-input" readOnly value={inviteCode} rows={3} />
          </label>
          <div className="game-actions">
            <button className="btn btn-primary btn-sm" onClick={() => void copy(inviteCode, "Invite code")}>
              <Icon name="copy" size={14} /> {copied ? "Copied" : "Copy invite code"}
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => void copy(progressCode, "Progress code")}>
              Copy my progress code
            </button>
          </div>

          <label className="field">
            <span className="field-label">Paste a partner update or join another circle</span>
            <textarea
              className="textarea code-input"
              value={joinCode}
              onChange={(event) => setJoinCode(event.target.value)}
              placeholder="Paste a code…"
              rows={3}
            />
          </label>
          <div className="game-actions">
            <button className="btn btn-ghost btn-sm" disabled={!joinCode.trim()} onClick={handleProgress}>
              Update partner
            </button>
            <button className="btn btn-quiet btn-sm" disabled={!joinCode.trim()} onClick={handleJoin}>
              Join a circle
            </button>
          </div>
          {message && <p className="notice">{message}</p>}
        </section>
      </div>

      <h2 className="section-title">Shared texts</h2>
      {shared.length === 0 ? (
        <p className="notice">No texts shared yet. Add some below and everyone who joins gets them.</p>
      ) : (
        <div className="review-list">
          {shared.map((memo) => (
            <div key={memo.id} className="card review-row">
              <div className="review-main">
                <h3>{memo.title}</h3>
                <p className="memo-meta">
                  <span>{memo.mastery}% mastery</span>
                  <span>{memo.points} pts</span>
                  <span>{folders.find((folder) => folder.id === memo.folderId)?.name ?? "unfiled"}</span>
                </p>
              </div>
              <div className="review-actions">
                <button className="btn btn-ghost btn-sm" onClick={() => navigate({ name: "practice", id: memo.id })}>
                  Practice
                </button>
                <button
                  className="icon-btn"
                  aria-label={`Remove ${memo.title} from circle`}
                  onClick={() => removeMemoFromCircle(circle.id, memo.id)}
                >
                  <Icon name="close" size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card add-texts">
        <h3>Add texts to this circle</h3>
        {available.length === 0 ? (
          <p className="side-hint">Every text in your library is already shared here.</p>
        ) : (
          <div className="chips">
            {available.map((memo) => (
              <button
                key={memo.id}
                className="chip"
                onClick={() => addTextsToCircle(circle.id, [memo.id])}
              >
                <Icon name="plus" size={13} /> {memo.title}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
