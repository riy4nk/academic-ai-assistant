# Academic AI Assistant

A browser-first, open-source academic writing assistant for planning, drafting, and reviewing theses, research proposals, and scientific documents.

## Core principles

- **No third-party AI API key:** language-model inference runs in the user's browser.
- **Local inference:** WebLLM uses WebGPU and downloads model files directly to the browser.
- **Local workspace:** IndexedDB stores conversation history and extracted document text in the current browser profile.
- **Document analysis:** PDF.js reads text-based PDFs; Mammoth extracts text from DOCX files.
- **Word export:** generated draft content can be exported to DOCX.
- **Reference assistant:** search Crossref scholarly metadata without a third-party API key, verify registered DOIs, format APA 7/IEEE citations, and save references locally.
- **Academic responsibility:** users must verify claims, quotations, methodology, and all references against original sources.

## Current implementation

- React + TypeScript + Vite browser application.
- WebLLM integration using a dedicated Web Worker.
- Model picker populated only with model IDs registered in the installed WebLLM package.
- Model download/loading progress and WebGPU compatibility checks.
- Streaming chat responses with academic writing modes.
- Local conversation history using IndexedDB through Dexie.
- PDF and DOCX text extraction in the browser.
- Selected document text can be included as context in a chat.
- Export the latest assistant response as a Word document.
- Crossref metadata search, DOI lookup, APA 7/IEEE formatting, and a local saved-reference library.
- No application-owned inference server or third-party AI API key.

## Requirements

- A modern browser with WebGPU support.
- HTTPS in production (or localhost during development).
- Enough GPU memory and browser storage for the selected model.
- Internet for the first model download. WebLLM caches model assets in the browser; offline use depends on browser cache retention and app availability.
- Text-based PDFs for direct extraction. Scanned/image-only PDFs require OCR, which is not yet implemented.

## Development

```bash
npm install
npm run dev
```

Build and type-check:

```bash
npm run build
```

## Data and privacy

Conversation history and extracted document text are stored locally in the browser's IndexedDB database. They are not synchronized to another device. Clearing browser site data may delete them. The original document file is not retained; only extracted text is stored. Selected document text is passed to the local model as context.

The browser still downloads the application, model weights, and model runtime assets from their configured public distribution sources. This project does not call a hosted AI completion API.

## Academic integrity

The assistant is instructed not to invent authors, journal titles, publication details, URLs, or DOI identifiers. A generated reference is not verified merely because it looks correctly formatted. Check every citation using an authoritative catalogue or the original publication.

## Known limitations

- This is an early foundation, not a replacement for a full research workflow.
- Small local models can produce weaker academic reasoning and longer-document coherence than large hosted models.
- Document context is currently limited to 24,000 characters per prompt; very long documents will be truncated.
- PDF text extraction does not perform OCR on scanned pages.
- DOCX extraction focuses on text and does not preserve the original layout or tables exactly.
- Crossref lookup confirms only the presence of a DOI metadata record; it does not independently verify peer review, journal quality, or the truth of an article. The reference assistant currently searches Crossref records only.
- WebGPU availability varies by device, operating system, browser, drivers, and secure-context configuration.

## Licenses

Project code: Apache-2.0. Third-party dependencies retain their respective licenses. See each dependency's package metadata.
