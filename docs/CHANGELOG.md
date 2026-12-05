# Changelog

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
