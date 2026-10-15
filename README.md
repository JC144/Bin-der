# Bin-der

Clean a folder, one flick at a time. A Windows desktop app that turns folder cleanup into Tinder-style triage: every file is a card — flick **right to keep**, **left to delete**. Nothing is removed until you confirm, and even then files only go to the Recycle Bin.

## Features

- **Swipe or type** — drag cards with the mouse, or use `←`/`D` (delete), `→`/`K` (keep), `↓`/`Enter` (open), `Ctrl+Z` (undo)
- **Rich, safe previews** — images, code/text (syntax highlighted), PDFs, video posters, audio waveforms. Executables are **never** executed or previewed; "Open" reveals them in Explorer instead. Files over 50 MB show a name-only card
- **Folders are cards too** — subfolders show their item count and total size, and are kept or deleted whole
- **Review before anything happens** — swiping left only stages a file. A review screen lists the removal list, lets you restore items, and only then moves them to the Recycle Bin (with per-file error reporting)
- **A little dopamine** — fling physics, KEEP/DELETE stamps, a live "freed" counter, streaks, and a final damage report

## Development

```bash
npm install
npm run fixture   # generate a messy test folder at ./fixture-folder
npm run dev       # run with hot reload
npm run test      # unit tests (vitest)
npm run typecheck
npm run package   # build the Windows installer (dist/)
```

Environment flags for testing: `BINDER_TEST_FOLDER=<path>` skips the folder picker, `BINDER_DRY_RUN=1` makes deletion a no-op, `BINDER_SCREENSHOT_DIR=<dir>` drives the whole flow automatically and screenshots every screen.

## Architecture

Electron (main / preload / renderer, built with electron-vite) + React + TypeScript.

- The renderer is fully sandboxed (`contextIsolation`, no `nodeIntegration`); all filesystem access goes through a typed IPC surface in [src/preload/api.ts](src/preload/api.ts)
- Every path is validated against the picked folder (session root) in [src/main/pathGuard.ts](src/main/pathGuard.ts)
- Media bytes are served over a custom `binder://` protocol that only serves image/pdf/video/audio kinds inside the session root ([src/main/protocol.ts](src/main/protocol.ts))
- The swipe state machine is a pure reducer ([src/renderer/src/state/sweepReducer.ts](src/renderer/src/state/sweepReducer.ts)) with unit tests in [tests/](tests/)

The original design mockup lives in [Mockups/](Mockups/).
