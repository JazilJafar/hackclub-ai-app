# Hack Club AI Studio (Windows Desktop App)

A sleek, native-feeling Windows Electron + React desktop client for [Hack Club AI](https://ai.hackclub.com) (`https://ai.hackclub.com/proxy/v1`).

## Features

- **API Key Setup & Local Persistence**: Paste your `sk-hc-v1-...` key from the [Hack Club AI Dashboard](https://ai.hackclub.com/dashboard). Keys, chats, and settings are stored locally in your Windows user data folder.
- **Live Model Selector (`GET /proxy/v1/models`)**: Search and filter 500+ models by capability (`Vision`, `Image Gen`, `PDF`, `Reasoning`) and pin your favorites.
- **Streaming Chat & Markdown**: Real-time SSE streaming with syntax-highlighted code blocks, KaTeX math rendering, collapsible Thinking/Reasoning traces, Stop Generation, Edit & Resend, and Regenerate.
- **Image Generation (`modalities: ["image", "text"]`)**: Select any image-output model (e.g. `google/gemini-2.5-flash-image`), choose an aspect ratio (`1:1`, `16:9`, `9:16`, etc.), and save generated images directly to disk.
- **Vision & PDF Attachments**: Drag-and-drop, paste (`Ctrl+V`), or attach images and PDFs (`pdf-text`, `mistral-ocr`, or `native` engine).
- **Web Search Toggle (`POST /proxy/v1/exa/search`)**: Ground responses in live Exa web search results with clickable cited sources using your same Hack Club AI key.
- **Mistral OCR Studio (`POST /proxy/v1/ocr`)**: Extract structured Markdown and tables from scanned images or PDFs and copy or insert into chat.
- **System Prompts, Parameters & Token Stats**: Per-chat system prompts with presets, temperature, top-p, max tokens, reasoning effort, dark/light mode, and live `/up` service health + `/proxy/v1/stats` usage counters.

## Getting Started

```bash
npm install
npm run dev
```

## Build Windows Executable (`.exe`)

```bash
npm run build:win
```

The installer and portable `.exe` will be created inside `release/`.

## Build Linux App (`.tar.xz`)

```bash
npm run build:linux
```

Creates a portable Linux build at `release/Hack-Club-AI-Studio-1.0.0-linux-x64.tar.xz`.
Extract with `tar -xJf` and run `./AppRun` (or `./install.sh` to add it to your app menu).

To build a native `.AppImage` (requires a Linux host, because Windows cannot create the
symlinks AppImage needs):

```bash
npm run build:linux:appimage
```

## Build macOS App (`.dmg` / `.zip`)

macOS builds must run on a Mac (electron-builder cannot cross-build them):

```bash
npm run build:mac
```

Creates `Hack-Club-AI-Studio-<version>-<arch>.dmg` and `.zip` for both Intel (`x64`)
and Apple Silicon (`arm64`) in `release/`.

### Build all three platforms with GitHub Actions

The included workflow `.github/workflows/build.yml` builds Windows, Linux and macOS
artifacts on native runners. Push a tag (`git tag v1.0.0 && git push --tags`) or run
the workflow manually from the Actions tab, then download the artifacts. The
`macos-downloads` artifact contains the Intel and Apple Silicon `.dmg` files. Put
those files in `website/download/` when publishing the static website; the macOS
download buttons link directly to those files.

## Publish the website on GitHub Pages

In the repository settings, set **Pages → Build and deployment → Source** to
**GitHub Actions**. The `Deploy website` workflow publishes the `website/`
directory on pushes to `master`. Include the generated macOS `.dmg` files in
`website/download/` before publishing for the macOS buttons to work.
