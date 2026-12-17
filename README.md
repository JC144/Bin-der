# Bin-der

Clean a folder, one flick at a time. Bin-der is a Windows desktop app built with Tauri, Rust, React and TypeScript. Each file or folder is a card. Flick **right to keep** or **left to stage for removal**. Nothing moves to the Recycle Bin until you confirm.

## Features

- **Swipe or type** — drag cards with the mouse, or use `←`/`D` (delete), `→`/`K` (keep), `↓`/`Enter` (open), `Ctrl+Z` (undo)
- **Rich, safe previews** — images, code/text (syntax highlighted), PDFs, video posters, audio waveforms. Executables are **never** executed or previewed; "Open" reveals them in Explorer instead. Files over 50 MB show a name-only card
- **Folders are cards too** — subfolders show their item count and total size, and are kept or deleted whole
- **Review before anything happens** — swiping left only stages a file. A review screen lists the removal list, lets you restore items, and only then moves them to the Recycle Bin (with per-file error reporting)
- **A little dopamine** — fling physics, KEEP/DELETE stamps, a live "freed" counter, streaks, and a final damage report

## Run locally

On Windows x64, install Node.js 22.13 or newer, stable Rust with the MSVC toolchain, Visual Studio Build Tools with **Desktop development with C++**, the Windows SDK and Microsoft Edge WebView2.

Run these commands in PowerShell from the repository root.

```powershell
npm ci
npm run dev
```

## Build for Windows

Run `npm run build` or `npm run package` from the repository root. Both commands place the unsigned Windows files in `release/`.

| File | Use |
| --- | --- |
| `release/bin-der_2.0.0_x64-setup.exe` | Per-user installer. Setup downloads WebView2 if it is missing. |
| `release/bin-der_2.0.0_x64-portable.exe` | Standalone app for a PC with WebView2 installed. |

Use `npm run build:web` to build only the frontend in `dist/`. Run `npm test` for the React and Rust tests and `npm run smoke` for the WebView2 dry run.
