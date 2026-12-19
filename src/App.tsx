import { useEffect, useRef, useState } from "react";
import {
  checkWebGPUAvailability,
  getModelOptions,
  loadModel,
  streamChat,
  type ChatTurn,
  type ModelOption,
} from "./core/ai/engine";
import { getAcademicSystemPrompt, type AcademicMode } from "./core/academic/academic-prompts";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

type WebGPUStatus = "checking" | "available" | "unavailable";

const starterPrompts = [
  "Bantu saya menyusun latar belakang skripsi tentang pengaruh media sosial terhadap minat belajar mahasiswa.",
  "Buat kerangka proposal penelitian kuantitatif tentang penggunaan teknologi dalam pendidikan.",
  "Jelaskan perbedaan metode penelitian kualitatif, kuantitatif, dan mixed methods.",
  "Tinjau rumusan masalah, tujuan penelitian, dan manfaat penelitian saya.",
];

const academicModes: { value: AcademicMode; label: string }[] = [
  { value: "general", label: "Asisten akademik" },
  { value: "thesis", label: "Skripsi" },
  { value: "proposal", label: "Proposal penelitian" },
  { value: "research", label: "Metodologi & riset" },
];

const modelOptions: ModelOption[] = getModelOptions();

function makeId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Terjadi kesalahan yang tidak diketahui.";
}

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [mode, setMode] = useState<AcademicMode>("general");
  const [modelId, setModelId] = useState(modelOptions[0]?.id ?? "");
  const [loadedModelId, setLoadedModelId] = useState<string | null>(null);
  const [webgpuStatus, setWebgpuStatus] = useState<WebGPUStatus>("checking");
  const [isLoadingModel, setIsLoadingModel] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("Memeriksa dukungan browser...");
  const [notice, setNotice] = useState("Muat model AI untuk mulai menggunakan asisten.");
  const messageEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    checkWebGPUAvailability()
      .then((available) => {
        if (!active) return;
        setWebgpuStatus(available ? "available" : "unavailable");
        setNotice(
          available
            ? "WebGPU tersedia. Pilih model lalu muat ke browser."
            : "WebGPU tidak tersedia. Gunakan browser dan perangkat yang mendukung WebGPU melalui HTTPS.",
        );
      })
      .catch(() => {
        if (!active) return;
        setWebgpuStatus("unavailable");
        setNotice("Tidak dapat memeriksa WebGPU pada browser ini.");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  async function handleLoadModel() {
    if (!modelId || isLoadingModel || isGenerating) return;
    if (webgpuStatus !== "available") {
      setNotice("Model belum dapat dimuat karena WebGPU tidak tersedia.");
      return;
    }

    setIsLoadingModel(true);
    setProgress(0);
    setProgressText("Menyiapkan mesin AI...");
    setNotice("Model sedang disiapkan. Unduhan pertama dapat cukup besar.");
    try {
      await loadModel(modelId, (nextProgress, text) => {
        setProgress(nextProgress);
        setProgressText(text);
      });
      setLoadedModelId(modelId);
      setProgress(1);
      setProgressText("Model siap digunakan.");
      setNotice("Model berhasil dimuat. Percakapan berjalan di browser perangkat ini.");
    } catch (error) {
      setLoadedModelId(null);
      setProgressText("Gagal memuat model.");
      setNotice(`Gagal memuat model: ${errorMessage(error)}`);
    } finally {
      setIsLoadingModel(false);
    }
  }

  async function handleSubmit() {
    const question = prompt.trim();
    if (!question || isGenerating || isLoadingModel) return;
    if (!loadedModelId || loadedModelId !== modelId) {
      setNotice("Muat model yang dipilih terlebih dahulu.");
      return;
    }

    const userMessage: ChatMessage = { id: makeId(), role: "user", content: question };
    const assistantMessage: ChatMessage = { id: makeId(), role: "assistant", content: "" };
    const nextMessages = [...messages, userMessage];
    setMessages([...nextMessages, assistantMessage]);
    setPrompt("");
    setIsGenerating(true);
    setNotice("AI sedang menyusun jawaban...");

    const history: ChatTurn[] = [
      { role: "system", content: getAcademicSystemPrompt(mode) },
      ...nextMessages.slice(-12).map((message) => ({
        role: message.role,
        content: message.content,
      })),
    ];

    try {
      await streamChat(history, (token) => {
        setMessages((current) =>
          current.map((message) =>
            message.id === assistantMessage.id
              ? { ...message, content: message.content + token }
              : message,
          ),
        );
      });
      setNotice("Jawaban selesai. Periksa kembali ketepatan isi dan sumber akademiknya.");
    } catch (error) {
      setMessages((current) =>
        current.map((message) =>
          message.id === assistantMessage.id
            ? {
                ...message,
                content: message.content
                  ? `${message.content}\n\n[Proses terhenti: ${errorMessage(error)}]`
                  : `Gagal menghasilkan jawaban: ${errorMessage(error)}`,
              }
            : message,
        ),
      );
      setNotice("Proses generasi mengalami kendala. Coba lagi atau pilih model yang lebih kecil.");
    } finally {
      setIsGenerating(false);
    }
  }

  function startNewChat() {
    if (isGenerating) return;
    setMessages([]);
    setPrompt("");
    setNotice(loadedModelId ? "Percakapan baru. Model tetap siap digunakan." : "Percakapan baru. Muat model untuk memulai.");
  }

  const selectedModel = modelOptions.find((model) => model.id === modelId);
  const modelIsReady = Boolean(loadedModelId && loadedModelId === modelId);

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">A</span>
          <span className="brand-name">Academic AI</span>
        </div>
        <button className="new-chat" onClick={startNewChat} disabled={isGenerating}>
          <span aria-hidden="true">＋</span> Percakapan baru
        </button>
        <div className="nav-label">RUANG KERJA</div>
        <nav aria-label="Navigasi utama">
          <button className="nav-item active" onClick={() => setMode("general")}>✦ Asisten akademik</button>
          <button className="nav-item" onClick={() => setMode("thesis")}>▤ Skripsi</button>
          <button className="nav-item" onClick={() => setMode("proposal")}>▧ Proposal penelitian</button>
          <button className="nav-item" onClick={() => setMode("research")}>⌕ Metodologi & riset</button>
        </nav>
        <div className="sidebar-bottom">
          <span className="status-dot" />
          <span>Inferensi lokal · Tanpa API Key</span>
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <span>Ruang kerja akademik</span>
          <span className={`model-pill ${modelIsReady ? "ready" : ""}`}>
            <span className="status-dot" />
            {modelIsReady ? "Model siap" : webgpuStatus === "available" ? "WebGPU tersedia" : webgpuStatus === "checking" ? "Memeriksa browser" : "WebGPU tidak tersedia"}
          </span>
        </header>

        <div className="content">
          <section className="model-panel" aria-label="Pengaturan model AI">
            <div className="model-controls">
              <label className="model-select-label" htmlFor="model-select">MODEL AI</label>
              <select
                id="model-select"
                value={modelId}
                onChange={(event) => {
                  setModelId(event.target.value);
                  setLoadedModelId(null);
                  setProgress(0);
                  setNotice("Model berubah. Muat model yang baru dipilih.");
                }}
                disabled={isLoadingModel || isGenerating || modelOptions.length === 0}
              >
                {modelOptions.map((model) => (
                  <option key={model.id} value={model.id}>{model.label}</option>
                ))}
              </select>
              <button
                className="load-button"
                onClick={handleLoadModel}
                disabled={webgpuStatus !== "available" || isLoadingModel || isGenerating || !modelId}
              >
                {isLoadingModel ? "Memuat..." : modelIsReady ? "Muat ulang model" : "Muat model"}
              </button>
            </div>
            <div className="model-description">
              {selectedModel?.description ?? "Model yang kompatibel dengan WebLLM."}
              {selectedModel?.vram ? ` Perkiraan kebutuhan VRAM: ${selectedModel.vram} MB.` : ""}
            </div>
            {(isLoadingModel || progress > 0) && (
              <div className="progress-area">
                <div className="progress-track"><span style={{ width: `${Math.round(progress * 100)}%` }} /></div>
                <div className="progress-caption">
                  <span>{progressText}</span>
                  <span>{Math.round(progress * 100)}%</span>
                </div>
              </div>
            )}
          </section>

          {messages.length === 0 ? (
            <>
              <div className="welcome">
                <div className="eyebrow">ASISTEN PENELITIAN DAN PENULISAN</div>
                <h1>Mulai dari ide,<br /><span>kembangkan jadi karya ilmiah.</span></h1>
                <p>Rencanakan skripsi, susun proposal, telaah argumen, dan perbaiki tulisan akademik. Model dijalankan di browser perangkatmu.</p>
              </div>
              <div className="prompt-grid">
                {starterPrompts.map((item) => (
                  <button className="prompt-card" key={item} onClick={() => setPrompt(item)}>
                    <span aria-hidden="true">✧</span>{item}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <section className="conversation" aria-live="polite" aria-label="Percakapan">
              {messages.map((message) => (
                <article className={`message ${message.role}`} key={message.id}>
                  <div className="message-avatar">{message.role === "user" ? "K" : "A"}</div>
                  <div className="message-body">
                    <div className="message-author">{message.role === "user" ? "Kamu" : "Academic AI"}</div>
                    <div className="message-content">
                      {message.content || (isGenerating && message.role === "assistant" ? "Sedang berpikir..." : "")}
                    </div>
                  </div>
                </article>
              ))}
              <div ref={messageEndRef} />
            </section>
          )}

          <section className="composer" aria-label="Kirim pertanyaan">
            <div className="composer-mode">
              <label htmlFor="mode-select">Mode bantuan</label>
              <select id="mode-select" value={mode} onChange={(event) => setMode(event.target.value as AcademicMode)} disabled={isGenerating}>
                {academicModes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </div>
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void handleSubmit();
                }
              }}
              placeholder="Tuliskan topik, pertanyaan, atau bagian karya ilmiah yang ingin dibahas..."
              rows={3}
              disabled={!modelIsReady || isGenerating || isLoadingModel}
            />
            <div className="composer-footer">
              <span>Enter untuk mengirim · Shift + Enter untuk baris baru</span>
              <button
                className="send"
                onClick={() => void handleSubmit()}
                disabled={!modelIsReady || isGenerating || isLoadingModel || !prompt.trim()}
                aria-label="Kirim prompt"
              >
                {isGenerating ? "…" : "↑"}
              </button>
            </div>
          </section>
          <div className="notice" role="status">{notice}</div>
          <p className="integrity-note">AI dapat keliru. Jangan gunakan referensi, kutipan, atau data penelitian sebelum diverifikasi dari sumber asli.</p>
        </div>
      </section>
    </main>
  );
}
