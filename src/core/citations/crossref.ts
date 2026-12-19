export type CitationAuthor = {
  given?: string;
  family?: string;
  ORCID?: string;
};

export type CrossrefWork = {
  DOI?: string;
  title?: string[];
  author?: CitationAuthor[];
  issued?: { "date-parts"?: number[][] };
  "published-print"?: { "date-parts"?: number[][] };
  "published-online"?: { "date-parts"?: number[][] };
  "container-title"?: string[];
  volume?: string;
  issue?: string;
  page?: string;
  publisher?: string;
  type?: string;
  URL?: string;
  "is-referenced-by-count"?: number;
};

export type CitationStyle = "apa" | "ieee";

type CrossrefResponse<T> = {
  status: string;
  message: T;
};

type CrossrefSearchMessage = {
  items: CrossrefWork[];
  "total-results": number;
};

const CROSSREF_API = "https://api.crossref.org/works";
const REQUEST_TIMEOUT_MS = 15000;

function normalizeDoi(value: string): string {
  return value
    .trim()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")
    .replace(/^doi:\s*/i, "");
}

async function requestCrossref<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: "GET",
      mode: "cors",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });

    if (response.status === 404) {
      throw new Error("DOI tidak ditemukan dalam metadata Crossref.");
    }
    if (response.status === 429) {
      throw new Error("Crossref membatasi permintaan sementara. Coba lagi nanti.");
    }
    if (!response.ok) {
      throw new Error(`Crossref mengembalikan HTTP ${response.status}.`);
    }
    const payload = (await response.json()) as CrossrefResponse<T>;
    return payload.message;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("Permintaan ke Crossref melewati batas waktu.");
    }
    if (error instanceof TypeError) {
      throw new Error("Tidak dapat menghubungi Crossref. Periksa koneksi internet atau izin CORS.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function searchCrossref(query: string): Promise<{
  items: CrossrefWork[];
  total: number;
}> {
  const trimmed = query.trim();
  if (trimmed.length < 3) {
    throw new Error("Masukkan minimal 3 karakter untuk mencari referensi.");
  }

  const params = new URLSearchParams({
    "query.bibliographic": trimmed,
    rows: "8",
    select: "DOI,title,author,issued,published-print,published-online,container-title,volume,issue,page,publisher,type,URL,is-referenced-by-count",
  });
  const message = await requestCrossref<CrossrefSearchMessage>(
    `${CROSSREF_API}?${params.toString()}`,
  );
  return {
    items: message.items ?? [],
    total: message["total-results"] ?? 0,
  };
}

export async function verifyCrossrefDoi(input: string): Promise<CrossrefWork> {
  const doi = normalizeDoi(input);
  if (!/^10\.\d{4,9}\//i.test(doi)) {
    throw new Error("Format DOI tidak valid. Contoh: 10.1000/xyz123");
  }

  return requestCrossref<CrossrefWork>(
    `${CROSSREF_API}/${encodeURIComponent(doi)}`,
  );
}

function publicationYear(work: CrossrefWork): number | undefined {
  const parts =
    work["published-print"]?.["date-parts"]?.[0] ??
    work["published-online"]?.["date-parts"]?.[0] ??
    work.issued?.["date-parts"]?.[0];
  return parts?.[0];
}

function initials(given?: string): string {
  if (!given) return "";
  return given
    .trim()
    .split(/\s+/)
    .map((part) => part.replace(/[^\p{L}\p{N}-]/gu, ""))
    .filter(Boolean)
    .map((part) => `${part.charAt(0).toLocaleUpperCase()}.`)
    .join(" ");
}

function apaAuthors(authors: CitationAuthor[]): string {
  if (!authors.length) return "";
  const formatted = authors.map((author) => {
    const family = author.family?.trim() ?? "";
    const given = initials(author.given);
    return family ? `${family}, ${given}`.trim() : given || "Penulis tidak diketahui";
  });

  if (formatted.length > 20) {
    return `${formatted.slice(0, 19).join(", ")}, … ${formatted[formatted.length - 1]}`;
  }
  if (formatted.length === 1) return formatted[0];
  return `${formatted.slice(0, -1).join(", ")}, & ${formatted[formatted.length - 1]}`;
}

function ieeeAuthors(authors: CitationAuthor[]): string {
  if (!authors.length) return "";
  const format = (author: CitationAuthor) => {
    const given = initials(author.given);
    return [given, author.family?.trim()].filter(Boolean).join(" ");
  };
  if (authors.length > 6) {
    return `${authors.slice(0, 6).map(format).join(", ")}, et al.`;
  }
  if (authors.length === 1) return format(authors[0]);
  return authors.map(format).join(", ");
}

export function formatCitation(work: CrossrefWork, style: CitationStyle, index = 1): string {
  const title = work.title?.[0]?.trim() || "Judul tidak tersedia";
  const authors = work.author ?? [];
  const year = publicationYear(work);
  const yearText = year ? String(year) : "n.d.";
  const journal = work["container-title"]?.[0]?.trim();
  const doiUrl = work.DOI ? `https://doi.org/${work.DOI}` : undefined;

  if (style === "ieee") {
    const authorText = ieeeAuthors(authors);
    const parts = [
      authorText ? `${authorText},` : "",
      `"${title}," `,
      journal ? `${journal}, ` : "",
      work.volume ? `vol. ${work.volume}, ` : "",
      work.issue ? `no. ${work.issue}, ` : "",
      work.page ? `pp. ${work.page}, ` : "",
      year ? `${year}, ` : "",
      doiUrl ? `doi: ${work.DOI}.` : "",
    ];
    return `[${index}] ${parts.join("").replace(/\s+/g, " ").trim()}`;
  }

  const authorText = apaAuthors(authors);
  const dateText = year ? `(${year}).` : "(n.d.).";
  const sourceText = [
    journal,
    work.volume ? work.volume : "",
  ].filter(Boolean).join(", ");
  const issueText = work.issue ? `(${work.issue})` : "";
  const pageText = work.page ? `, ${work.page}` : "";
  const publication = sourceText
    ? ` ${sourceText}${issueText ? ` ${issueText}` : ""}${pageText}.`
    : "";
  return `${authorText ? `${authorText}. ` : ""}${dateText} ${title}.${publication}${doiUrl ? ` ${doiUrl}` : ""}`.trim();
}

export function getWorkYear(work: CrossrefWork): number | undefined {
  return publicationYear(work);
}

export function getWorkAuthors(work: CrossrefWork): string {
  return (work.author ?? [])
    .map((author) => [author.given, author.family].filter(Boolean).join(" "))
    .filter(Boolean)
    .join(", ");
}

export function getWorkJournal(work: CrossrefWork): string {
  return work["container-title"]?.[0] ?? work.publisher ?? "Metadata penerbit tidak tersedia";
}

export function normalizeWorkDoi(value?: string): string {
  return value ? normalizeDoi(value) : "";
}
