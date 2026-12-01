import type { ImportedDoc } from "../types";

function titleFromName(name: string): string {
  return name
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .trim();
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        cell += ch;
      }
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (ch !== "\r") {
      cell += ch;
    }
  }
  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim().length));
}

function docsFromCsv(text: string): ImportedDoc[] {
  const rows = parseCsv(text);
  if (rows.length < 2) return [];
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const titleIdx = header.findIndex((h) => /^(title|name|text title)$/.test(h));
  const bodyIdx = header.findIndex((h) => /^(body|text|content|passage|body text)$/.test(h));
  const folderIdx = header.findIndex((h) => /^(folder|collection|category)$/.test(h));
  if (bodyIdx === -1) return [];
  return rows
    .slice(1)
    .map((r, index) => ({
      title: (titleIdx >= 0 ? r[titleIdx] : "")?.trim() || `Imported text ${index + 1}`,
      text: (r[bodyIdx] ?? "").trim(),
      folder: folderIdx >= 0 ? r[folderIdx]?.trim() || undefined : undefined,
    }))
    .filter((d) => d.text.length > 0);
}

function docsFromJson(text: string): ImportedDoc[] {
  try {
    const data = JSON.parse(text);
    const list = Array.isArray(data)
      ? data
      : Array.isArray(data?.memorizations)
        ? data.memorizations
        : Array.isArray(data?.texts)
          ? data.texts
          : null;
    if (!list) return [];
    return list
      .map((item: any, index: number) => ({
        title:
          String(item?.title ?? item?.name ?? "").trim() || `Imported text ${index + 1}`,
        text: String(item?.text ?? item?.body ?? item?.content ?? "").trim(),
        folder: item?.folder ? String(item.folder).trim() : undefined,
      }))
      .filter((d: ImportedDoc) => d.text.length > 0);
  } catch {
    return [];
  }
}

async function readPdf(file: File): Promise<string> {
  const pdfjs: any = await import("pdfjs-dist");
  // Relative so the site also works from a subpath (e.g. GitHub Pages /byheart/).
  pdfjs.GlobalWorkerOptions.workerSrc = "./pdf.worker.min.mjs";
  const buffer = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
  const pages: string[] = [];
  for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
    const page = await doc.getPage(pageNum);
    const content = await page.getTextContent();
    const items = content.items as Array<{ str: string; hasEOL?: boolean }>;
    let pageText = "";
    for (const item of items) {
      pageText += item.str;
      pageText += item.hasEOL ? "\n" : " ";
    }
    pages.push(pageText.replace(/[ \t]+\n/g, "\n").trim());
  }
  await doc.destroy();
  return pages.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
}

export async function parseFiles(files: File[]): Promise<{ docs: ImportedDoc[]; errors: string[] }> {
  const docs: ImportedDoc[] = [];
  const errors: string[] = [];

  for (const file of files) {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    try {
      if (ext === "pdf") {
        const text = await readPdf(file);
        if (text.length < 20) {
          errors.push(`${file.name}: no selectable text found (scanned PDFs need OCR).`);
        } else {
          docs.push({ title: titleFromName(file.name), text });
        }
        continue;
      }
      const text = await file.text();
      if (ext === "csv") {
        const parsed = docsFromCsv(text);
        if (!parsed.length) {
          errors.push(`${file.name}: needs a header row with "title" and "body" columns.`);
        }
        docs.push(...parsed);
        continue;
      }
      if (ext === "json") {
        const parsed = docsFromJson(text);
        if (!parsed.length) errors.push(`${file.name}: no memorizations found in the JSON.`);
        docs.push(...parsed);
        continue;
      }
      if (ext === "txt" || ext === "md" || ext === "markdown" || ext === "text") {
        if (!text.trim()) {
          errors.push(`${file.name}: file is empty.`);
        } else {
          docs.push({ title: titleFromName(file.name), text: text.trim() });
        }
        continue;
      }
      if (["png", "jpg", "jpeg", "webp", "heic"].includes(ext)) {
        errors.push(
          `${file.name}: image import needs OCR, which this free edition does not ship. Paste the text instead.`,
        );
        continue;
      }
      errors.push(`${file.name}: unsupported file type (.${ext || "?"}).`);
    } catch (error) {
      errors.push(`${file.name}: could not be read (${(error as Error).message}).`);
    }
  }

  return { docs, errors };
}

export const IMPORT_ACCEPT = ".txt,.md,.markdown,.csv,.json,.pdf,text/plain,application/pdf";

export function suggestParts(words: number): number {
  if (words <= 60) return 1;
  if (words <= 140) return 2;
  if (words <= 260) return 3;
  if (words <= 420) return 4;
  return Math.min(10, Math.ceil(words / 90));
}
