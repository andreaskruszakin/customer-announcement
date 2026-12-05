# Changelog

## 05-12-2026, third pass

- The shape icon in "Sizes to export" moved to the right edge of its row. `Editor.tsx` (the `.format` row), `.format-text` in `src/styles.css`. Solves: an outlined square beside a checkbox read as a second checkbox.
- A card in the list no longer lists its sizes, and its name sits 2px further from the line under it. `ProjectCard` in `src/pages/Dashboard.tsx`, `.card-sub` in `src/styles.css`. Solves: the ratios competed with the edit date and were cut off beside the Shared badge.
- The README sets each screen beside the prototype it started from. `README.md`, `docs/screenshots/`.

## 05-12-2026, second pass

- The reveal is a match cut: the sketch pulls in to the logo's bounds as the logo grows out of the handwriting. `drawSketch`, `drawLogo`, `drawSelection` in `src/lib/render.ts`. Solves: the reveal was two pictures swapped.
- The tool follows the system into dark. Tokens in `src/styles.css`, `useSystemTheme` in `src/pages/Editor.tsx`.
- Share by link. `api/video.ts`, `src/lib/share.ts`, `importProject` in `src/lib/db.ts`, `copyLink` in `Editor.tsx`. Solves: a video could not leave the browser it was made in.
- The list searches without accents, filters and orders, with the state in the address. `src/pages/Dashboard.tsx`, `src/components/Segmented.tsx`.
- The editor is its own chunk and a paused preview draws nothing. `src/main.tsx`, `src/components/Stage.tsx`, `src/components/Icon.tsx`. First load went from 204 kB to 90 kB gzipped.
- A logo's name is saved the moment it is chosen, and a waiting save no longer stalls when sharing turns on. `handleFile` and the autosave effect in `Editor.tsx`.
- `vercel.json` rewrites only `/p/*`, so `/api` and the dev server's own files are left alone.

## 05-12-2026

- The loop is redesigned as a scene on a tldraw canvas: sketch, name, select, logo, customer's cursor, note, pan away. `src/lib/render.ts`, `timeline.ts`, `hand.ts`, `brand.ts`. Solves: the prototype's loop could have been any company's.
- The editor is rebuilt: preview with a named timeline, "All sizes" on one clock, a panel of DialKit rows, the logo handled on the frame. `src/pages/Editor.tsx`, `src/components/Stage.tsx`, `controls.tsx`, `src/styles.css`. Solves: a person who is not a designer could not tell what to change or see every size before export.
- Dropping a logo on the list starts a video. `src/pages/Dashboard.tsx`.
- A pale logo is drawn in ink without being asked. `src/lib/logo.ts`, `render.ts`.
- Logos are stored as bytes and thumbnails as data URLs, because WebKit refused blobs in IndexedDB. `src/lib/db.ts`.
- With no logo the frame rests on the empty canvas and the timeline is dimmed. `Stage.tsx`.
- Customer names run to 40 characters (`CUSTOMER_MAX` in `src/lib/types.ts`), up from a silent cut at 28.
- On a phone only the current beat is named and size captions drop their pixel sizes. `styles.css`.
- Playwright suite in `e2e/`, Chromium and WebKit, with an `ffprobe` check on a real export.
