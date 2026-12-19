import { useEffect, useState } from "react";
import {
  formatCitation,
  getWorkAuthors,
  getWorkJournal,
  getWorkYear,
  normalizeWorkDoi,
  searchCrossref,
  verifyCrossrefDoi,
  type CitationStyle,
  type CrossrefWork,
} from "../../core/citations/crossref";
import {
  deleteReference,
  getAllReferences,
  saveReference,
  type SavedReferenceRecord,
} from "../../database/repository";

function toSavedReference(work: CrossrefWork): SavedReferenceRecord | null {
  const doi = normalizeWorkDoi(work.DOI);
  const title = work.title?.[0]?.trim();
  if (!doi || !title) return null;

  return {
    id: doi.toLowerCase(),
    doi,
    title,
    authors: (work.author ?? []).map((author) => ({
      given: author.given,
      family: author.family,
    })),
    year: getWorkYear(work),
    journal: work["container-title"]?.[0],
    volume: work.volume,
    issue: work.issue,
    page: work.page,
    publisher: work.publisher,
    url: work.URL,
    addedAt: Date.now(),
  };
}

function savedReferenceAsWork(reference: SavedReferenceRecord): CrossrefWork {
  return {
    DOI: reference.doi,
    title: [reference.title],
    author: reference.authors,
    issued: reference.year ? { "date-parts": [[reference.year]] } : undefined,
    "container-title": reference.journal ? [reference.journal] : undefined,
    volume: reference.volume,
    issue: reference.issue,
    page: reference.page,
    publisher: reference.publisher,
    URL: reference.url,
  };
}

export default function CitationWorkspace() {
  const [query, setQuery] = useState("");
  const [doiInput, setDoiInput] = useState("");
  const [style, setStyle] = useState<CitationStyle>("apa");
  const [results, setResults] = useState<CrossrefWork[]>([]);
  const [saved, setSaved] = useState<SavedReferenceRecord[]>([]);
  const [busy, setBusy] = useState(false);
  const [checkingDoi, setCheckingDoi] = useState(false);
  const [message, setMessage] = useState("Cari artikel ilmiah berdasarkan judul, penulis, atau topik.");
  const [doiMessage, setDoiMessage] = useState("");

  useEffect(() => {
    let active = true;
    getAllReferences()
      .then((records) => {
        if (active) setSaved(records);
      })
      .catch(() => {
        if (active) setMessage("Penyimpanan referensi lokal tidak tersedia di browser ini.");
      });
    return () => {
      active = false;
    };
  }, []);

  async function runSearch() {
    if (busy) return;
    setBusy(true);
    setMessage("Mencari metadata di Crossref...");
    try {
      const response = await searchCrossref(query);
      setResults(response.items);
      setMessage(
        response.items.length
          ? `Ditemukan ${response.total.toLocaleString("id-ID")} hasil metadata. Menampilkan ${response.items.length} hasil pertama.`
          : "Tidak ditemukan metadata yang cocok. Coba gunakan judul atau kata kunci lain.",
      );
    } catch (error) {
      setResults([]);
      setMessage(error instanceof Error ? error.message : "Pencarian referensi gagal.");
    } finally {
      setBusy(false);
    }
  }

  async function runDoiCheck() {
    if (checkingDoi) return;
    setCheckingDoi(true);
    setDoiMessage("Memeriksa DOI di Crossref...");
    try {
      const work = await verifyCrossrefDoi(doiInput);
      const title = work.title?.[0] ?? "Judul tidak tersedia";
      const year = getWorkYear(work);
      setDoiMessage(
        `DOI ditemukan di Crossref: “${title}”${year ? ` (${year})` : ""}. Cocokkan kembali penulis dan detail publikasinya dengan sumber asli.`,
      );
    } catch (error) {
      setDoiMessage(error instanceof Error ? error.message : "Pemeriksaan DOI gagal.");
    } finally {
      setCheckingDoi(false);
    }
  }

  async function addReference(work: CrossrefWork) {
    const record = toSavedReference(work);
    if (!record) {
      setMessage("Referensi ini tidak memiliki DOI atau judul yang memadai untuk disimpan. Catat sumber aslinya secara manual.");
      return;
    }
    try {
      await saveReference(record);
      const latest = await getAllReferences();
      setSaved(latest);
      setMessage("Referensi tersimpan di pustaka lokal browser ini.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Tidak dapat menyimpan referensi.");
    }
  }

  async function removeReference(id: string) {
    await deleteReference(id);
    setSaved(await getAllReferences());
  }

  async function copyCitation(work: CrossrefWork, index: number) {
    try {
      await navigator.clipboard.writeText(formatCitation(work, style, index));
      setMessage("Sitasi berhasil disalin.");
    } catch {
      setMessage("Clipboard tidak tersedia. Pilih dan salin teks sitasi secara manual.");
    }
  }

  return (
    <section className="citation-workspace">
      <div className="citation-heading">
        <div className="eyebrow">RESEARCH & REFERENCE ASSISTANT</div>
        <h1>Temukan sumber,<br /><span>susun sitasi dengan benar.</span></h1>
        <p>Cari metadata publikasi melalui Crossref, periksa DOI, lalu simpan referensi dan buat format APA 7 atau IEEE.</p>
      </div>

      <div className="citation-search-panel">
        <label htmlFor="citation-query">PENCARIAN REFERENSI</label>
        <div className="citation-search-row">
          <input
            id="citation-query"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void runSearch();
            }}
            placeholder="Contoh: digital literacy among university students"
          />
          <button className="load-button" onClick={() => void runSearch()} disabled={busy || query.trim().length < 3}>
            {busy ? "Mencari..." : "Cari referensi"}
          </button>
        </div>
        <div className="citation-toolbar">
          <label htmlFor="citation-style">Format sitasi</label>
          <select id="citation-style" value={style} onChange={(event) => setStyle(event.target.value as CitationStyle)}>
            <option value="apa">APA 7th edition</option>
            <option value="ieee">IEEE</option>
          </select>
          <span className="citation-source-label">Sumber metadata: Crossref</span>
        </div>
      </div>

      <div className="doi-check-panel">
        <div>
          <strong>Verifikasi DOI</strong>
          <p>Periksa apakah DOI terdaftar pada metadata Crossref.</p>
        </div>
        <div className="doi-check-row">
          <input value={doiInput} onChange={(event) => setDoiInput(event.target.value)} placeholder="10.xxxx/xxxxx" />
          <button className="upload-button" onClick={() => void runDoiCheck()} disabled={checkingDoi || !doiInput.trim()}>
            {checkingDoi ? "Memeriksa..." : "Periksa DOI"}
          </button>
        </div>
        {doiMessage && <p className="citation-status">{doiMessage}</p>}
      </div>

      <p className="citation-status" role="status">{message}</p>

      {results.length > 0 && (
        <div className="citation-results">
          <div className="citation-section-title">HASIL PENCARIAN</div>
          {results.map((work, index) => {
            const doi = normalizeWorkDoi(work.DOI);
            const title = work.title?.[0] ?? "Judul tidak tersedia";
            const isSaved = saved.some((record) => record.id === doi.toLowerCase() && doi);
            return (
              <article className="citation-card" key={doi || `${title}-${index}`}>
                <h3>{title}</h3>
                <p className="citation-metadata">
                  {getWorkAuthors(work) || "Penulis tidak tercantum"}
                  {getWorkYear(work) ? ` · ${getWorkYear(work)}` : ""}
                  {getWorkJournal(work) ? ` · ${getWorkJournal(work)}` : ""}
                </p>
                <p className="citation-doi">
                  {doi ? <>DOI: <a href={`https://doi.org/${doi}`} target="_blank" rel="noreferrer">{doi}</a></> : "DOI tidak tersedia pada rekaman Crossref"}
                </p>
                <div className="citation-preview">{formatCitation(work, style, index + 1)}</div>
                <div className="citation-actions">
                  <button className="upload-button" onClick={() => void copyCitation(work, index + 1)}>Salin sitasi</button>
                  <button className="save-reference-button" onClick={() => void addReference(work)} disabled={!doi || isSaved}>
                    {isSaved ? "Tersimpan" : "Simpan referensi"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="saved-reference-section">
        <div className="citation-section-title">PUSTAKA TERSIMPAN · {saved.length}</div>
        {saved.length === 0 ? (
          <p className="documents-empty">Referensi yang disimpan akan muncul di sini pada browser ini.</p>
        ) : (
          saved.map((reference, index) => {
            const work = savedReferenceAsWork(reference);
            return (
              <article className="saved-reference-item" key={reference.id}>
                <div>
                  <strong>{reference.title}</strong>
                  <p>{reference.authors.map((author) => [author.given, author.family].filter(Boolean).join(" ")).join(", ")}{reference.year ? ` · ${reference.year}` : ""}</p>
                  <div className="citation-preview">{formatCitation(work, style, index + 1)}</div>
                </div>
                <div className="saved-reference-actions">
                  <button className="upload-button" onClick={() => void copyCitation(work, index + 1)}>Salin</button>
                  <button className="remove-document" onClick={() => void removeReference(reference.id)} aria-label={`Hapus ${reference.title}`}>×</button>
                </div>
              </article>
            );
          })
        )}
      </div>

      <p className="integrity-note">Crossref menyediakan metadata yang didaftarkan penerbit/anggota. Kecocokan DOI hanya memverifikasi keberadaan rekaman metadata, bukan kualitas jurnal, peer review, atau kebenaran isi artikel. Selalu buka sumber asli sebelum mengutip.</p>
    </section>
  );
}
