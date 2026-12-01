export type Token = { raw: string; isWord: boolean; word: string };

const TOKEN_RE = /[\p{L}\p{N}'’\-]+|[^\S\n]+|\n+|[\s\S]/gu;

export function tokenize(text: string): Token[] {
  const parts = text.match(TOKEN_RE) ?? [];
  return parts.map((raw) => {
    const word = normalizeWord(raw);
    return { raw, word, isWord: word.length > 0 };
  });
}

export function normalizeWord(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
}

export function wordsOf(text: string): string[] {
  return tokenize(text)
    .filter((t) => t.isWord)
    .map((t) => t.word);
}

export function countWords(text: string): number {
  return wordsOf(text).length;
}

export function firstLetter(word: string): string {
  const match = word.match(/[\p{L}\p{N}]/u);
  return match ? match[0] : word.charAt(0);
}

/** Split into parts at paragraph boundaries where possible, then by word count. */
export function splitIntoParts(text: string, parts: number): string[] {
  const cleaned = text.replace(/\r\n/g, "\n").trim();
  if (!cleaned) return [""];
  const target = Math.max(1, Math.min(parts, 24));
  if (target === 1) return [cleaned];

  const paragraphs = cleaned.split(/\n\s*\n/).filter((p) => p.trim());
  if (paragraphs.length >= target) {
    return balanceChunks(paragraphs, target).map((chunk) => chunk.join("\n\n"));
  }

  const sentences = splitSentences(cleaned);
  if (sentences.length >= target) {
    return balanceChunks(sentences, target).map((chunk) => chunk.join(" "));
  }

  const all = cleaned.split(/\s+/).filter(Boolean);
  const size = Math.ceil(all.length / target);
  const out: string[] = [];
  for (let i = 0; i < all.length; i += size) out.push(all.slice(i, i + size).join(" "));
  return out.length ? out : [cleaned];
}

function balanceChunks<T>(items: T[], parts: number): T[][] {
  const out: T[][] = [];
  const per = items.length / parts;
  for (let i = 0; i < parts; i++) {
    const start = Math.round(i * per);
    const end = Math.round((i + 1) * per);
    const slice = items.slice(start, end);
    if (slice.length) out.push(slice);
  }
  return out.length ? out : [items];
}

/** Rough sentence splitter that keeps terminal punctuation attached. */
export function splitSentences(text: string): string[] {
  const flat = text.replace(/\s+/g, " ").trim();
  if (!flat) return [];
  const out: string[] = [];
  let buf = "";
  for (let i = 0; i < flat.length; i++) {
    buf += flat[i];
    const ch = flat[i];
    if (ch === "." || ch === "!" || ch === "?" || ch === "…") {
      const rest = flat.slice(i + 1);
      const nextWord = rest.match(/^\s+["“']?([\p{L}\p{N}])/u);
      if (!nextWord || /[\p{Lu}\p{N}]/u.test(nextWord[1])) {
        out.push(buf.trim());
        buf = "";
      }
    }
  }
  if (buf.trim()) out.push(buf.trim());
  return out.filter(Boolean);
}

/** Phrase-sized chunks when a text has too few sentences to scramble. */
export function phraseChunks(text: string, maxWords = 6): string[] {
  const out: string[] = [];
  for (const sentence of splitSentences(text)) {
    const words = sentence.split(/\s+/).filter(Boolean);
    if (words.length <= maxWords * 1.5) {
      out.push(sentence);
    } else {
      for (let i = 0; i < words.length; i += maxWords) {
        out.push(words.slice(i, i + maxWords).join(" "));
      }
    }
  }
  if (out.length <= 1) {
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length > 1) {
      const half = Math.ceil(words.length / 2);
      return [words.slice(0, half).join(" "), words.slice(half).join(" ")];
    }
  }
  return out;
}

export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Ordinals (not token indices) of words worth hiding for fill-in-the-blanks,
 * so they line up with the renderer's word counter.
 */
export function pickBlankIndices(text: string, density: number): number[] {
  const candidates: number[] = [];
  let wordIndex = -1;
  for (const token of tokenize(text)) {
    if (!token.isWord) continue;
    wordIndex += 1;
    if (token.word.length >= 3) candidates.push(wordIndex);
  }
  if (!candidates.length) return [];
  const want = Math.max(2, Math.min(24, Math.round(candidates.length * density)));
  return shuffle(candidates).slice(0, Math.min(want, candidates.length)).sort((a, b) => a - b);
}

export function distractorPool(text: string, exclude: string[] = []): string[] {
  const seen = new Set(exclude.map((w) => w.toLowerCase()));
  const out: string[] = [];
  for (const token of tokenize(text)) {
    if (!token.isWord) continue;
    const cleaned = token.raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
    const key = cleaned.toLowerCase();
    if (cleaned.length < 3 || seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
  }
  return out;
}

const FILLER = [
  "silence",
  "shadow",
  "river",
  "promise",
  "garden",
  "wander",
  "shelter",
  "whisper",
  "morning",
  "anchor",
  "orchard",
  "lantern",
  "gather",
  "harbour",
  "meadow",
  "signal",
  "thunder",
  "velvet",
  "window",
  "yellow",
];

/** Build a multiple-choice set around the correct word, with lookalike distractors. */
export function buildOptions(correct: string, pool: string[], count = 4): string[] {
  const key = correct.toLowerCase();
  const scored = pool
    .filter((w) => w.toLowerCase() !== key)
    .map((w) => ({
      w,
      distance: Math.abs(w.length - correct.length) + (w[0]?.toLowerCase() === key[0] ? 0 : 1),
    }))
    .sort((a, b) => a.distance - b.distance);

  const near = scored.slice(0, Math.max(count * 3, 8)).map((s) => s.w);
  const picks = new Set<string>([correct]);
  for (const candidate of shuffle(near)) {
    if (picks.size >= count) break;
    if ([...picks].some((p) => p.toLowerCase() === candidate.toLowerCase())) continue;
    picks.add(candidate);
  }
  for (const filler of shuffle(FILLER)) {
    if (picks.size >= count) break;
    if ([...picks].some((p) => p.toLowerCase() === filler.toLowerCase())) continue;
    picks.add(filler);
  }
  return shuffle([...picks]);
}

export type Mark = { word: string; ok: boolean };

export type Comparison = {
  score: number;
  total: number;
  hit: number;
  marks: Mark[];
  extras: string[];
};

/** Word-level alignment of an attempt against the source text. */
export function compare(target: string, attempt: string): Comparison {
  let targetWords = wordsOf(target);
  let attemptWords = wordsOf(attempt);
  if (targetWords.length * attemptWords.length > 1_200_000) {
    targetWords = targetWords.slice(0, 1000);
    attemptWords = attemptWords.slice(0, 1000);
  }
  const n = targetWords.length;
  const m = attemptWords.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] =
        targetWords[i] === attemptWords[j]
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const matched = new Array(n).fill(false);
  const usedAttempt = new Array(m).fill(false);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (targetWords[i] === attemptWords[j]) {
      matched[i] = true;
      usedAttempt[j] = true;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  const hit = matched.filter(Boolean).length;
  return {
    score: n === 0 ? 0 : Math.round((100 * hit) / n),
    total: n,
    hit,
    marks: targetWords.map((word, idx) => ({ word, ok: matched[idx] })),
    extras: attemptWords.filter((_, idx) => !usedAttempt[idx]),
  };
}

export type SceneLine = {
  id: string;
  speaker: string | null; // null = stage direction / narration
  text: string;
};

const SPEAKER_RE = /^([\p{Lu}][\p{Lu}\p{L}0-9 .'’\-]{0,28}):\s*(.+)$/u;

export function parseScene(text: string): { lines: SceneLine[]; speakers: string[] } {
  const lines: SceneLine[] = [];
  const speakers = new Set<string>();
  const rawLines = text.split(/\n+/);
  rawLines.forEach((raw, index) => {
    const line = raw.trim();
    if (!line) return;
    const match = line.match(SPEAKER_RE);
    if (match) {
      const speaker = match[1].trim();
      speakers.add(speaker);
      lines.push({ id: `line-${index}`, speaker, text: match[2].trim() });
      return;
    }
    const parenthetical = /^[\[(].*[\])]$/.test(line);
    lines.push({ id: `line-${index}`, speaker: parenthetical ? null : null, text: line });
  });
  return { lines, speakers: [...speakers] };
}

export function titleCase(value: string): string {
  return value.replace(/\S+/g, (word) =>
    word.length > 2 ? word[0].toUpperCase() + word.slice(1) : word,
  );
}
