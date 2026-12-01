import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  AppState,
  Circle,
  CircleMember,
  Folder,
  Memo,
  Section,
  SessionLog,
  Settings,
} from "../types";
import { memoMastery, nextStep, dueFor, todayISO } from "./srs";
import { splitIntoParts, countWords } from "./text";
import { LIBRARY } from "./library";
import { DEFAULT_THEME, type Theme } from "./theme";

const STORAGE_KEY = "byheart.free.v1";
const FOLDER_COLORS = ["#b4452c", "#3f6b53", "#8a6a2f", "#4a5d8a", "#7a4a72", "#2f6f6b"];

type NewMemoInput = {
  title: string;
  text: string;
  folderId?: string | null;
  chunked?: boolean;
  parts?: number;
  deadline?: string | null;
  library?: boolean;
};

type SessionInput = {
  memoId: string;
  sectionId: string;
  game: string;
  score: number;
  scored: boolean;
};

export type SessionResult = {
  nextDue: string;
  step: number;
  points: number;
  mastery: number;
  delta: number;
};

type StoreValue = {
  state: AppState;
  createMemo: (input: NewMemoInput) => string;
  updateMemoText: (id: string, input: NewMemoInput) => void;
  patchMemo: (id: string, patch: Partial<Memo>) => void;
  deleteMemo: (id: string) => void;
  duplicateMemo: (id: string) => void;
  createFolder: (name: string) => string;
  renameFolder: (id: string, name: string) => void;
  deleteFolder: (id: string) => void;
  createCircle: (name: string, emoji: string) => string;
  deleteCircle: (id: string) => void;
  addTextsToCircle: (circleId: string, memoIds: string[]) => void;
  removeMemoFromCircle: (circleId: string, memoId: string) => void;
  upsertMember: (circleId: string, member: Omit<CircleMember, "id"> & { id?: string }) => void;
  removeMember: (circleId: string, memberId: string) => void;
  joinCircle: (circle: Omit<Circle, "createdAt">, texts: Array<{ title: string; text: string }>) => void;
  recordSession: (input: SessionInput) => SessionResult | null;
  updateSettings: (patch: Partial<Settings>) => void;
  setTheme: (patch: Partial<Theme>) => void;
  exportJSON: () => string;
  importJSON: (json: string) => { ok: boolean; message: string };
  resetAll: () => void;
};

const StoreContext = createContext<StoreValue | null>(null);

function uid(prefix = "id"): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;
}

function sectionsFrom(text: string, chunked: boolean, parts: number, previous: Section[] = []): Section[] {
  const chunks = chunked ? splitIntoParts(text, parts) : [text];
  return chunks
    .filter((chunk) => chunk.trim().length > 0)
    .map((chunk, index) => {
      const prior = previous[index];
      return {
        id: prior?.id ?? uid("sec"),
        text: chunk,
        mastery: prior?.text === chunk ? prior.mastery : prior ? Math.round(prior.mastery * 0.5) : 0,
        reps: prior?.text === chunk ? prior.reps : 0,
        lastScore: prior?.text === chunk ? prior.lastScore : null,
      };
    });
}

function newMemo(input: NewMemoInput, now = new Date()): Memo {
  const sections = sectionsFrom(input.text, input.chunked ?? false, input.parts ?? 1);
  return {
    id: uid("memo"),
    title: input.title.trim() || "Untitled text",
    folderId: input.folderId ?? null,
    sections,
    chunked: input.chunked ?? false,
    createdAt: now.toISOString(),
    deadline: input.deadline ?? null,
    step: 0,
    due: todayISO(now),
    lastReviewedAt: null,
    mastery: 0,
    points: 0,
    library: input.library,
  };
}

function seedState(): AppState {
  const memo = newMemo({
    title: "Sonnet 18",
    text: LIBRARY[0].text,
    library: true,
    chunked: false,
  });
  memo.due = todayISO();
  return {
    version: 1,
    memos: [memo],
    folders: [],
    circles: [],
    sessions: [],
    settings: {
      voiceURI: null,
      rate: 0.95,
      backupAt: null,
      displayName: "You",
      theme: DEFAULT_THEME,
    },
  };
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !Array.isArray(parsed.memos)) return seedState();
    return {
      version: 1,
      memos: parsed.memos,
      folders: parsed.folders ?? [],
      circles: parsed.circles ?? [],
      sessions: parsed.sessions ?? [],
      settings: {
        voiceURI: null,
        rate: 0.95,
        backupAt: null,
        displayName: "You",
        ...(parsed.settings as Partial<Settings>),
        theme: {
          ...DEFAULT_THEME,
          ...((parsed.settings as Partial<Settings> | undefined)?.theme ?? {}),
        },
      },
    };
  } catch {
    return seedState();
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(load);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.warn("Could not save to this browser", error);
    }
  }, [state]);

  const createMemo = useCallback((input: NewMemoInput) => {
    const memo = newMemo(input);
    setState((prev) => ({ ...prev, memos: [memo, ...prev.memos] }));
    return memo.id;
  }, []);

  const updateMemoText = useCallback((id: string, input: NewMemoInput) => {
    setState((prev) => ({
      ...prev,
      memos: prev.memos.map((memo) => {
        if (memo.id !== id) return memo;
        const sections = sectionsFrom(input.text, input.chunked ?? false, input.parts ?? 1, memo.sections);
        return {
          ...memo,
          title: input.title.trim() || memo.title,
          folderId: input.folderId ?? null,
          sections,
          chunked: input.chunked ?? false,
          deadline: input.deadline ?? null,
          mastery: memoMastery(sections),
        };
      }),
    }));
  }, []);

  const patchMemo = useCallback((id: string, patch: Partial<Memo>) => {
    setState((prev) => ({
      ...prev,
      memos: prev.memos.map((memo) => (memo.id === id ? { ...memo, ...patch } : memo)),
    }));
  }, []);

  const deleteMemo = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      memos: prev.memos.filter((memo) => memo.id !== id),
      circles: prev.circles.map((circle) => ({
        ...circle,
        memoIds: circle.memoIds.filter((memoId) => memoId !== id),
      })),
    }));
  }, []);

  const duplicateMemo = useCallback((id: string) => {
    setState((prev) => {
      const source = prev.memos.find((memo) => memo.id === id);
      if (!source) return prev;
      const copy: Memo = {
        ...source,
        id: uid("memo"),
        title: `${source.title} (copy)`,
        createdAt: new Date().toISOString(),
        sections: source.sections.map((section) => ({
          ...section,
          id: uid("sec"),
          mastery: 0,
          reps: 0,
          lastScore: null,
        })),
        mastery: 0,
        points: 0,
        step: 0,
        due: todayISO(),
        lastReviewedAt: null,
      };
      return { ...prev, memos: [copy, ...prev.memos] };
    });
  }, []);

  const createFolder = useCallback((name: string) => {
    const id = uid("folder");
    setState((prev) => {
      const folder: Folder = {
        id,
        name: name.trim() || "Untitled folder",
        color: FOLDER_COLORS[prev.folders.length % FOLDER_COLORS.length],
      };
      return { ...prev, folders: [...prev.folders, folder] };
    });
    return id;
  }, []);

  const renameFolder = useCallback((id: string, name: string) => {
    setState((prev) => ({
      ...prev,
      folders: prev.folders.map((folder) => (folder.id === id ? { ...folder, name: name.trim() || folder.name } : folder)),
    }));
  }, []);

  const deleteFolder = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      folders: prev.folders.filter((folder) => folder.id !== id),
      memos: prev.memos.map((memo) => (memo.folderId === id ? { ...memo, folderId: null } : memo)),
    }));
  }, []);

  const createCircle = useCallback((name: string, emoji: string) => {
    const circle: Circle = {
      id: uid("circle"),
      name: name.trim() || "Untitled circle",
      emoji: emoji || "🕯️",
      memoIds: [],
      members: [{ id: uid("member"), name: stateRef.current.settings.displayName || "You", points: 0, mastered: 0, you: true }],
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, circles: [...prev.circles, circle] }));
    return circle.id;
  }, []);

  const deleteCircle = useCallback((id: string) => {
    setState((prev) => ({ ...prev, circles: prev.circles.filter((circle) => circle.id !== id) }));
  }, []);

  const addTextsToCircle = useCallback((circleId: string, memoIds: string[]) => {
    setState((prev) => ({
      ...prev,
      circles: prev.circles.map((circle) =>
        circle.id === circleId
          ? { ...circle, memoIds: [...new Set([...circle.memoIds, ...memoIds])] }
          : circle,
      ),
    }));
  }, []);

  const removeMemoFromCircle = useCallback((circleId: string, memoId: string) => {
    setState((prev) => ({
      ...prev,
      circles: prev.circles.map((circle) =>
        circle.id === circleId
          ? { ...circle, memoIds: circle.memoIds.filter((id) => id !== memoId) }
          : circle,
      ),
    }));
  }, []);

  const upsertMember = useCallback((circleId: string, member: Omit<CircleMember, "id"> & { id?: string }) => {
    setState((prev) => ({
      ...prev,
      circles: prev.circles.map((circle) => {
        if (circle.id !== circleId) return circle;
        const existing = circle.members.find(
          (m) => (member.id && m.id === member.id) || m.name.toLowerCase() === member.name.toLowerCase(),
        );
        if (existing) {
          return {
            ...circle,
            members: circle.members.map((m) =>
              m.id === existing.id ? { ...m, ...member, id: existing.id } : m,
            ),
          };
        }
        return {
          ...circle,
          members: [...circle.members, { ...member, id: member.id ?? uid("member") }],
        };
      }),
    }));
  }, []);

  const removeMember = useCallback((circleId: string, memberId: string) => {
    setState((prev) => ({
      ...prev,
      circles: prev.circles.map((circle) =>
        circle.id === circleId
          ? { ...circle, members: circle.members.filter((m) => m.id !== memberId) }
          : circle,
      ),
    }));
  }, []);

  const joinCircle = useCallback(
    (circle: Omit<Circle, "createdAt">, texts: Array<{ title: string; text: string }>) => {
      setState((prev) => {
        const createdMemos: Memo[] = texts.map((text) => {
          const memo = newMemo({ title: text.title, text: text.text });
          memo.due = todayISO();
          return memo;
        });
        const self: CircleMember = {
          id: uid("member"),
          name: prev.settings.displayName || "You",
          points: 0,
          mastered: 0,
          you: true,
        };
        const existing = prev.circles.find((c) => c.name.toLowerCase() === circle.name.toLowerCase());
        if (existing) {
          return {
            ...prev,
            memos: [...createdMemos, ...prev.memos],
            circles: prev.circles.map((c) =>
              c.id === existing.id
                ? {
                    ...c,
                    memoIds: [...new Set([...c.memoIds, ...createdMemos.map((m) => m.id)])],
                    members: mergeMembers(mergeMembers(c.members, circle.members), [self]),
                  }
                : c,
            ),
          };
        }
        return {
          ...prev,
          memos: [...createdMemos, ...prev.memos],
          circles: [
            ...prev.circles,
            {
              ...circle,
              id: uid("circle"),
              memoIds: createdMemos.map((m) => m.id),
              members: mergeMembers([self], circle.members),
              createdAt: new Date().toISOString(),
            },
          ],
        };
      });
    },
    [],
  );

  const recordSession = useCallback(
    ({ memoId, sectionId, game, score, scored }: SessionInput): SessionResult | null => {
      const current = stateRef.current;
      const memo = current.memos.find((m) => m.id === memoId);
      if (!memo) return null;
      const section = memo.sections.find((s) => s.id === sectionId) ?? memo.sections[0];
      if (!section) return null;
      const words = countWords(section.text);
      const previousMastery = section.mastery;
      const sectionMastery = scored
        ? Math.max(0, Math.min(100, Math.round(previousMastery * 0.3 + score * 0.7)))
        : previousMastery;
      const step = scored ? nextStep(memo.step, score) : memo.step;
      const points = scored
        ? Math.max(2, Math.round((score / 100) * Math.max(3, Math.round(words / 8)) * 2))
        : Math.max(1, Math.round(words / 40));
      const nextMemo: Memo = { ...memo, step };
      const due = scored ? dueFor(nextMemo, step) : memo.due;
      const sessions: SessionLog[] = [
        {
          id: uid("session"),
          memoId,
          memoTitle: memo.title,
          game,
          score,
          scored,
          words,
          points,
          at: new Date().toISOString(),
        },
        ...current.sessions,
      ].slice(0, 500);

      setState((prev) => ({
        ...prev,
        sessions,
        memos: prev.memos.map((m) => {
          if (m.id !== memoId) return m;
          const sections = m.sections.map((s) =>
            s.id === section.id
              ? {
                  ...s,
                  mastery: sectionMastery,
                  reps: s.reps + 1,
                  lastScore: scored ? score : s.lastScore,
                }
              : s,
          );
          return {
            ...m,
            sections,
            step,
            due: scored ? due : m.due,
            lastReviewedAt: scored ? new Date().toISOString() : m.lastReviewedAt,
            mastery: memoMastery(sections),
            points: m.points + points,
          };
        }),
      }));

      return {
        nextDue: due,
        step,
        points,
        mastery: sectionMastery,
        delta: sectionMastery - previousMastery,
      };
    },
    [],
  );

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const setTheme = useCallback((patch: Partial<Theme>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, theme: { ...prev.settings.theme, ...patch } },
    }));
  }, []);

  const exportJSON = useCallback(() => JSON.stringify(stateRef.current, null, 2), []);

  const importJSON = useCallback((json: string) => {
    try {
      const data = JSON.parse(json);
      const memos: Memo[] = Array.isArray(data?.memos) ? data.memos : Array.isArray(data) ? data : [];
      if (!memos.length) return { ok: false, message: "No memorizations found in that backup." };
      setState((prev) => ({
        ...prev,
        memos: [...memos, ...prev.memos],
        folders: [...prev.folders, ...(data.folders ?? [])].filter(
          (folder, index, all) => all.findIndex((f) => f.id === folder.id) === index,
        ),
        circles: [...prev.circles, ...(data.circles ?? [])].filter(
          (circle, index, all) => all.findIndex((c) => c.id === circle.id) === index,
        ),
      }));
      return { ok: true, message: `Restored ${memos.length} memorization${memos.length === 1 ? "" : "s"}.` };
    } catch {
      return { ok: false, message: "That file is not a valid By Heart backup." };
    }
  }, []);

  const resetAll = useCallback(() => {
    const clean = seedState();
    setState(clean);
  }, []);

  const value: StoreValue = {
    state,
    createMemo,
    updateMemoText,
    patchMemo,
    deleteMemo,
    duplicateMemo,
    createFolder,
    renameFolder,
    deleteFolder,
    createCircle,
    deleteCircle,
    addTextsToCircle,
    removeMemoFromCircle,
    upsertMember,
    removeMember,
    joinCircle,
    recordSession,
    updateSettings,
    setTheme,
    exportJSON,
    importJSON,
    resetAll,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

function mergeMembers(existing: CircleMember[], incoming: CircleMember[]): CircleMember[] {
  const out = [...existing];
  for (const member of incoming) {
    const match = out.find((m) => m.name.toLowerCase() === member.name.toLowerCase());
    if (match) {
      match.points = Math.max(match.points, member.points);
      match.mastered = Math.max(match.mastered, member.mastered);
    } else {
      out.push({ ...member, id: uid("member"), you: false });
    }
  }
  return out;
}

export function useStore(): StoreValue {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used inside StoreProvider");
  return context;
}

export function encodeCode(payload: unknown): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeCode(code: string): any | null {
  try {
    const normalized = code.trim().replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}
