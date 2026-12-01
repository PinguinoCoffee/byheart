import type { Folder, Memo } from "../types";

export function downloadFile(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function cell(value: string | number | null | undefined): string {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

export function memosToCsv(memos: Memo[], folders: Folder[]): string {
  const rows = [
    ["title", "body", "folder", "mastery", "review_step", "due", "deadline", "words"].join(","),
    ...memos.map((memo) =>
      [
        cell(memo.title),
        cell(memo.sections.map((section) => section.text).join("\n\n")),
        cell(folders.find((folder) => folder.id === memo.folderId)?.name ?? ""),
        cell(memo.mastery),
        cell(memo.step),
        cell(memo.due),
        cell(memo.deadline ?? ""),
        cell(memo.sections.reduce((sum, s) => sum + s.text.split(/\s+/).length, 0)),
      ].join(","),
    ),
  ];
  return rows.join("\n");
}
