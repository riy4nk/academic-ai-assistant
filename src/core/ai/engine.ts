import {
  CreateWebWorkerMLCEngine,
  prebuiltAppConfig,
} from "@mlc-ai/web-llm";

export type ChatTurn = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type ModelOption = {
  id: string;
  label: string;
  description: string;
  vram?: number;
};

type ProgressCallback = (progress: number, text: string) => void;

const preferredModels = [
  {
    id: "Qwen3.5-0.8B-q4f16_1-MLC",
    label: "Qwen 3.5 · 0.8B · Hemat",
    description: "Pilihan paling ringan untuk perangkat dengan GPU terbatas. Kualitas penalaran dan naskah panjang lebih terbatas.",
  },
  {
    id: "Qwen3-1.7B-q4f16_1-MLC",
    label: "Qwen 3 · 1.7B · Seimbang",
    description: "Pilihan awal untuk percakapan, perencanaan skripsi, dan draf akademik singkat hingga menengah.",
  },
  {
    id: "Qwen3-4B-q4f16_1-MLC",
    label: "Qwen 3 · 4B · Lebih besar",
    description: "Kandidat dengan kapasitas lebih besar; membutuhkan memori GPU lebih tinggi dan belum tentu cocok untuk ponsel.",
  },
];

export function getModelOptions(): ModelOption[] {
  const available = new Map(
    prebuiltAppConfig.model_list.map((model) => [model.model_id, model]),
  );

  return preferredModels
    .filter((candidate) => available.has(candidate.id))
    .map((candidate) => {
      const record = available.get(candidate.id);
      return {
        ...candidate,
        vram: record?.vram_required_MB
          ? Math.round(record.vram_required_MB)
          : undefined,
      };
    });
}

type WebLLMEngine = Awaited<ReturnType<typeof CreateWebWorkerMLCEngine>>;

let engine: WebLLMEngine | null = null;
let engineWorker: Worker | null = null;
let loadedModelId: string | null = null;

export async function checkWebGPUAvailability(): Promise<boolean> {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }
  if (!window.isSecureContext) return false;

  const gpuNavigator = navigator as Navigator & {
    gpu?: { requestAdapter: () => Promise<unknown | null> };
  };

  if (!gpuNavigator.gpu) return false;

  try {
    const adapter = await gpuNavigator.gpu.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

export async function loadModel(
  modelId: string,
  onProgress: ProgressCallback,
): Promise<void> {
  if (!modelId) throw new Error("Pilih model AI terlebih dahulu.");
  if (engine && loadedModelId === modelId) return;

  if (engine) {
    try {
      await engine.unload();
    } finally {
      engineWorker?.terminate();
      engine = null;
      engineWorker = null;
      loadedModelId = null;
    }
  }

  const worker = new Worker(
    new URL("./worker.ts", import.meta.url),
    { type: "module", name: "academic-ai-inference" },
  );

  try {
    const nextEngine = await CreateWebWorkerMLCEngine(
      worker,
      modelId,
      {
        initProgressCallback: (report) => {
          const progress = Math.max(0, Math.min(1, report.progress ?? 0));
          onProgress(progress, report.text || "Mengunduh dan menyiapkan model...");
        },
      },
    );

    engine = nextEngine;
    engineWorker = worker;
    loadedModelId = modelId;
  } catch (error) {
    worker.terminate();
    throw error;
  }
}

export async function streamChat(
  messages: ChatTurn[],
  onToken: (token: string) => void,
): Promise<void> {
  if (!engine || !loadedModelId) {
    throw new Error("Belum ada model AI yang dimuat.");
  }

  const stream = await engine.chat.completions.create({
    messages,
    stream: true,
    temperature: 0.55,
    top_p: 0.9,
    max_tokens: 1400,
    enable_thinking: false,
  });

  for await (const chunk of stream as AsyncIterable<{
    choices?: Array<{ delta?: { content?: string | null } }>;
  }>) {
    const token = chunk.choices?.[0]?.delta?.content;
    if (typeof token === "string" && token.length > 0) {
      onToken(token);
    }
  }
}
