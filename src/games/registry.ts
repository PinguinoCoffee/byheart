import type { Memo, Phase, Section } from "../types";

export type GameId =
  | "tap"
  | "slider"
  | "listen"
  | "first"
  | "blanks"
  | "scramble"
  | "type"
  | "choice"
  | "speak"
  | "scene";

export type GameProps = {
  memo: Memo;
  section: Section;
  sectionIndex: number;
  sectionCount: number;
  onScore: (score: number) => void;
  onPractice: () => void;
  onSwitchGame: (id: GameId) => void;
};

export type GameMeta = {
  id: GameId;
  name: string;
  phase: Phase;
  blurb: string;
  scored: boolean;
  mark: string;
};

export const GAMES: GameMeta[] = [
  {
    id: "tap",
    name: "Tap to Reveal",
    phase: "Learn",
    blurb: "Uncover one word at a time and say each one out loud.",
    scored: false,
    mark: "◔",
  },
  {
    id: "slider",
    name: "Slider",
    phase: "Learn",
    blurb: "Drag to unveil the passage slowly and feel its rhythm.",
    scored: false,
    mark: "⇔",
  },
  {
    id: "listen",
    name: "Listen",
    phase: "Learn",
    blurb: "Hear it read aloud at your own pace, sentence by sentence.",
    scored: false,
    mark: "♪",
  },
  {
    id: "first",
    name: "First Letter",
    phase: "Practice",
    blurb: "Only the opening letters remain. Rebuild every word from thin clues.",
    scored: true,
    mark: "Aa",
  },
  {
    id: "blanks",
    name: "Blanks",
    phase: "Practice",
    blurb: "Key words vanish. Choose the right one from four options.",
    scored: true,
    mark: "▁",
  },
  {
    id: "scramble",
    name: "Scramble",
    phase: "Practice",
    blurb: "Lines are jumbled. Put them back in the order they belong.",
    scored: true,
    mark: "⇅",
  },
  {
    id: "type",
    name: "Type It",
    phase: "Test",
    blurb: "Write the whole passage from memory and see what you missed.",
    scored: true,
    mark: "⌨",
  },
  {
    id: "choice",
    name: "Multiple Choice",
    phase: "Test",
    blurb: "Rebuild the text word by word, six candidates at a time.",
    scored: true,
    mark: "◉",
  },
  {
    id: "speak",
    name: "Speak It",
    phase: "Test",
    blurb: "Recite aloud and watch your words match against the source.",
    scored: true,
    mark: "◍",
  },
  {
    id: "scene",
    name: "Run Scene",
    phase: "Test",
    blurb: "Rehearse a script line by line with other roles on the page.",
    scored: true,
    mark: "❦",
  },
];

export const PHASES: Phase[] = ["Learn", "Practice", "Test"];

export function gamesForPhase(phase: Phase): GameMeta[] {
  return GAMES.filter((game) => game.phase === phase);
}
