import * as mammoth from "mammoth";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MAX_EXTRACTED_CHARACTERS = 100_000;

export type ExtractedDocument = {
  text: string;
  truncated: boolean;
};

function limitText(text: string): ExtractedDocument {
  const normalized = text.replace(/\u0000/g, "").replace(/\r\n/g, "\n").trim();
  return {
    text: normalized.slice(0, MAX_EXTRACTED_CHARACTERS),
    truncated: normalized.length > MAX_EXTRACTED_CHARACTERS,
  };
}

async function extractPdf(file: File): Promise<ExtractedDocument> {
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = getDocument({ data });
  const pdf = await loadingTask.promise;

  try {
    const pageTexts: string[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const line = content.items
        .map((item) => ("str" in item && typeof item.str === "string" ? item.str : ""))
        .filter(Boolean)
        .join(" ");
      pageTexts.push(`[Halaman ${pageNumber}]\n${line}`);
    }
    return limitText(pageTexts.join("\n\n"));
  } finally {
    await loadingTask.destroy();
  }
}

async function extractDocx(file: File): Promise<ExtractedDocument> {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return limitText(result.value);
}

export async function extractDocumentText(file: File): Promise<ExtractedDocument> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    return extractPdf(file);
  }
  if (
    name.endsWith(".docx") ||
    file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return extractDocx(file);
  }
  throw new Error("Format tidak didukung. Pilih file PDF atau DOCX.");
}
