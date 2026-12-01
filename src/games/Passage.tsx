import type { ReactNode } from "react";
import { tokenize, type Token } from "../lib/text";

export type PassageProps = {
  text: string;
  wordClass?: (wordIndex: number, token: Token) => string;
  renderWord?: (wordIndex: number, token: Token) => ReactNode;
  onWord?: (wordIndex: number, token: Token) => void;
  className?: string;
};

export function Passage({ text, wordClass, renderWord, onWord, className }: PassageProps) {
  const tokens = tokenize(text);
  let wordIndex = -1;
  return (
    <div className={`passage ${className ?? ""}`}>
      {tokens.map((token, index) => {
        if (!token.isWord) {
          return <span key={index}>{token.raw}</span>;
        }
        wordIndex += 1;
        const currentIndex = wordIndex;
        const cls = wordClass ? wordClass(currentIndex, token) : "";
        const interactive = Boolean(onWord);
        return (
          <span
            key={index}
            className={`word ${cls}`}
            onClick={interactive ? () => onWord?.(currentIndex, token) : undefined}
            role={interactive ? "button" : undefined}
            tabIndex={interactive ? 0 : undefined}
            onKeyDown={
              interactive
                ? (event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onWord?.(currentIndex, token);
                    }
                  }
                : undefined
            }
          >
            {renderWord ? renderWord(currentIndex, token) : token.raw}
          </span>
        );
      })}
    </div>
  );
}

export function hintFor(word: string): string {
  const match = word.match(/[\p{L}\p{N}]/u);
  if (!match) return word;
  const lead = word.slice(0, word.indexOf(match[0]));
  const rest = word.slice(word.indexOf(match[0]) + 1).replace(/[\p{L}\p{N}]/gu, "·");
  return `${lead}${match[0]}${rest}`;
}
