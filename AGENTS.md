# Bin-der for Windows

Bin-der turns each file or folder into a card. Drag right to keep it or left to stage it for review. You can restore individual cards before confirming the move to the Windows Recycle Bin.

## Run locally

Use Windows x64, Node.js 22.13 or newer, the stable Rust MSVC toolchain, Visual Studio Build Tools with **Desktop development with C++**, the Windows SDK, and Microsoft Edge WebView2. See [Tauri's Windows prerequisites](https://v2.tauri.app/start/prerequisites/).

From the repository root, run the following in PowerShell.

```powershell
npm ci
npm run dev
```

Use `←` or `D` to stage a card, `→` or `K` to keep it, `↓` or `Enter` to open it, `Esc` to close a preview, and `Ctrl+Z` to undo a decision. Confirmed moves are recoverable from the Windows Recycle Bin.

## Build and distribute

From the repository root, run `npm run build` or `npm run package`. Both commands build the Windows app and copy the two distribution files into `release/`. Use `npm run build:web` for the frontend alone.

| Artifact | Location |
| --- | --- |
| Per-user installer | `release/bin-der_2.0.0_x64-setup.exe` |
| Standalone executable for a PC with WebView2 | `release/bin-der_2.0.0_x64-portable.exe` |

The [NSIS installer](https://v2.tauri.app/distribute/windows-installer/) reuses the shared WebView2 runtime. If the runtime is missing, setup needs an internet connection to install it. The installer and executable are unsigned. The frontend build, Rust build cache and npm packages are development files and should stay out of the distribution.

## Verify the app

Run these commands from the repository root.

| Command | Coverage |
| --- | --- |
| `npm test` | React state transitions and Rust tests for file access, previews, byte ranges, and recycling |
| `npm run smoke` | Hidden debug WebView2 window with bundled React assets and generated SVG, PDF, Markdown and WAV files. Exercises drag, undo, preview, restore and confirmation in dry-run mode |
| `npm run typecheck` | TypeScript checks |
| `npm run fixture` | Creates a mixed sample folder, including two large files. If the folder exists, it creates a fresh sibling and prints its path |

The real Recycle Bin check is opt-in. It creates a disposable file in a temporary directory, moves it into the Windows Recycle Bin and leaves it there.

```powershell
cargo test --manifest-path src-tauri/Cargo.toml recycle_disposable_file -- --ignored
```

To explore without moving files, set `BINDER_DRY_RUN=1` in the development process. With dry run enabled, `BINDER_TEST_FOLDER` can point at the absolute path of a fixture folder to bypass the picker. Release builds ignore these variables.

## Architecture

- [React and TypeScript](src/) render the card stack, gestures, keyboard interactions, previews, review and report. [The reducer](src/state/sweepReducer.ts) stages changes until confirmation. PDF.js loads on demand.
- [The Tauri bridge](src/api.ts) uses five native commands. The native picker starts a session and returns entries with IDs. Subsequent requests use those IDs.
- [The Rust session](src-tauri/src/session.rs) validates items against the active selection and skips Windows reparse points, including junctions and some cloud placeholders. Folder scans have a ten-second budget and can return partial results.
- [The media handler](src-tauri/src/media.rs) serves allowed images, PDFs, audio and video with byte-range support. Files larger than 50 MiB get a name-only card. Text previews read at most 64 KiB.
- [Windows Shell integration](src-tauri/src/shell.rs) reveals blocked executables in Explorer and uses `IFileOperation` for recycling. The progress sink vetoes operations that lack the recycling flag. Errors are reported per item.
