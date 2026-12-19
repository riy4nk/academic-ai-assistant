import { useState } from "react";

const starterPrompts = [
  "Bantu saya menyusun latar belakang skripsi tentang ...",
  "Buat kerangka proposal penelitian kuantitatif tentang ...",
  "Jelaskan perbedaan metode kualitatif dan kuantitatif.",
  "Tinjau rumusan masalah dan tujuan penelitian saya."
];

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [notice, setNotice] = useState("Mesin AI belum diinisialisasi.");

  function submitPrompt() {
    if (!prompt.trim()) return;
    setNotice("Fondasi antarmuka siap. Integrasi inferensi WebLLM menjadi pekerjaan tahap berikutnya.");
  }

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">A</span><span>Academic AI</span></div>
        <button className="new-chat" onClick={() => { setPrompt(""); setNotice("Percakapan baru."); }}>＋ Percakapan baru</button>
        <div className="nav-label">RUANG KERJA</div>
        <nav>
          <button className="nav-item active">✦ Asisten akademik</button>
          <button className="nav-item" onClick={() => setNotice("Modul Skripsi sedang direncanakan.")}>▤ Skripsi</button>
          <button className="nav-item" onClick={() => setNotice("Modul Proposal sedang direncanakan.")}>▧ Proposal penelitian</button>
          <button className="nav-item" onClick={() => setNotice("Modul Analisis dokumen sedang direncanakan.")}>⌕ Analisis dokumen</button>
          <button className="nav-item" onClick={() => setNotice("Pustaka dan sitasi sedang direncanakan.")}>≡ Referensi & sitasi</button>
        </nav>
        <div className="sidebar-bottom">
          <div className="status-dot" />
          <span>Mode browser · Tanpa API Key</span>
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <span>Ruang kerja akademik</span>
          <span className="model-pill">Model belum dimuat</span>
        </header>
        <div className="content">
          <div className="welcome">
            <div className="eyebrow">ASISTEN PENELITIAN DAN PENULISAN</div>
            <h1>Mulai dari ide,<br /><span>kembangkan jadi karya ilmiah.</span></h1>
            <p>Rencanakan skripsi, susun proposal, telaah dokumen, dan perbaiki tulisan akademik dalam satu ruang kerja.</p>
          </div>

          <div className="prompt-grid">
            {starterPrompts.map((item) => (
              <button className="prompt-card" key={item} onClick={() => setPrompt(item)}>
                <span>✧</span>{item}
              </button>
            ))}
          </div>

          <div className="composer">
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="Jelaskan topik atau tugas akademik yang ingin kamu kerjakan..."
              rows={3}
            />
            <div className="composer-footer">
              <span>Periksa kembali fakta dan referensi sebelum digunakan.</span>
              <button className="send" onClick={submitPrompt} aria-label="Kirim prompt">↑</button>
            </div>
          </div>
          <div className="notice" role="status">{notice}</div>
        </div>
      </section>
    </main>
  );
}
