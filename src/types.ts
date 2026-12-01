export type Phase = "Learn" | "Practice" | "Test";

export type Section = {
  id: string;
  text: string;
  mastery: number;
  reps: number;
  lastScore: number | null;
};

export type Memo = {
  id: string;
  title: string;
  folderId: string | null;
  sections: Section[];
  chunked: boolean;
  createdAt: string;
  deadline: string | null; // YYYY-MM-DD
  step: number; // index into REVIEW_INTERVALS
  due: string; // YYYY-MM-DD
  lastReviewedAt: string | null;
  mastery: number;
  points: number;
  library?: boolean;
  notes?: string;
};

export type Folder = { id: string; name: string; color: string };

export type CircleMember = {
  id: string;
  name: string;
  points: number;
  mastered: number;
  you?: boolean;
  updatedAt?: string;
};

export type Circle = {
  id: string;
  name: string;
  emoji: string;
  memoIds: string[];
  members: CircleMember[];
  createdAt: string;
};

export type SessionLog = {
  id: string;
  memoId: string;
  memoTitle: string;
  game: string;
  score: number;
  scored: boolean;
  words: number;
  points: number;
  at: string;
};

export type Settings = {
  voiceURI: string | null;
  rate: number;
  backupAt: string | null;
  displayName: string;
  theme: { surface: string; accent: string; font: "literary" | "modern" | "humanist" | "grotesque" | "mono" | "system" };
};

export type AppState = {
  version: number;
  memos: Memo[];
  folders: Folder[];
  circles: Circle[];
  sessions: SessionLog[];
  settings: Settings;
};

export type ImportedDoc = { title: string; text: string; folder?: string };
