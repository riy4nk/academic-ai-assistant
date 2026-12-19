# Academic AI Assistant

Browser-based, open-source academic writing assistant. The project aims to help students plan, draft, review, and organize theses, research proposals, and scientific documents using an on-device language model.

## Project principles

- No third-party hosted AI API key is required.
- Inference is designed to run in the user's browser with WebGPU through WebLLM.
- Academic outputs must be reviewed by the student and supported by verifiable sources.
- The application must not fabricate citations, authors, journals, or DOI identifiers.
- Model downloads and browser/device compatibility must be communicated clearly.

## Current status

**Foundation stage — work in progress.** The initial web application scaffold is being established. Model compatibility, performance, offline persistence, document parsing, and academic workflows still require implementation and testing.

## Planned stack

- React + TypeScript + Vite
- WebLLM for in-browser inference
- WebGPU with a clear unsupported-device fallback
- IndexedDB for local conversations and documents
- PDF.js for PDF reading
- DOCX tooling for Word export

## Development

```bash
npm install
npm run dev
```

Build:

```bash
npm run build
npm run preview
```

## Academic integrity

This application is an assistant, not a substitute for academic supervision or source verification. Users are responsible for checking claims, quotations, methodology, and references against original sources.

## License

Apache-2.0. See [LICENSE](./LICENSE).
