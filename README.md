# Academic AI Assistant

A browser-first, open-source academic writing assistant for planning, drafting, and reviewing theses, research proposals, and scientific documents.

## Core principles

- **No third-party AI API key:** language-model inference runs in the user's browser.
- **Local inference:** WebLLM uses WebGPU and downloads model files directly to the browser.
- **Privacy-conscious:** prompts are sent to the locally running model, not to a hosted AI inference API.
- **Academic responsibility:** users must verify claims, quotations, methodology, and all references against original sources.
- **Modular:** academic workflows, document processing, citations, and model runtime are kept separate.

## Current implementation

- React + TypeScript + Vite browser application.
- WebLLM integration using a dedicated Web Worker.
- Model picker for compatible Qwen models registered in the installed WebLLM package.
- Model download/loading progress and WebGPU compatibility checks.
- Streaming chat responses with academic writing modes.
- No AI API key and no application-owned inference server.

## Requirements

- A modern browser with WebGPU support.
- HTTPS in production (or localhost during development).
- Enough GPU memory and browser storage for the selected model.
- Internet for the first model download. WebLLM caches model assets in the browser; offline use depends on browser cache retention and app availability.

## Development

```bash
npm install
npm run dev
```

Open the local Vite URL shown in the terminal.

Build and type-check:

```bash
npm run build
```

## Model selection

The application only offers model IDs that exist in the installed WebLLM `prebuiltAppConfig`. Model memory requirements are approximate and depend on browser, GPU, context length, and other applications. Start with a smaller model on limited devices.

## Academic integrity and references

The assistant is instructed not to invent authors, journal titles, publication details, URLs, or DOI identifiers. A generated reference is not verified merely because it looks correctly formatted. Check every citation using an authoritative catalogue or the original publication.

## Known limitations

- This is an early foundation, not a replacement for a full research workflow.
- Small local models can produce weaker academic reasoning and longer-document coherence than large hosted models.
- PDF/DOCX import, persistent chat history, citation verification, and document export are planned modules and are not represented as completed features.
- WebGPU availability varies by device, operating system, browser, drivers, and secure-context configuration.

## License

Apache-2.0. See [LICENSE](./LICENSE).
