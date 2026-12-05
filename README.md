# Customer announcements

A tool tldraw's sales and marketing team can use to announce a new customer: drop in a logo, get an 8 second loop, export it as MP4.

Live: https://tldraw-customer-announcement.vercel.app

![The loop, made for Replit](docs/demo.gif)

Steve's brief is in [docs/BRIEF.md](docs/BRIEF.md). The full-quality exports of the loop above are in [exports/](exports/).

## The design

A customer announcement says one thing: this company now builds on the tldraw canvas. So the video is that sentence, acted out on a tldraw canvas.

1. An empty canvas with the dot grid. tldraw's cursor comes in and sketches a box with the draw tool.
2. It writes the customer's name inside, in Shantell Sans, the editor's handwriting.
3. It selects the sketch, and the sketch becomes the real logo. This is a match cut: the drawn box pulls in to the logo's bounds with the selection box, and the handwriting stretches to the logo's width as it fades, so one turns into the other.
4. The customer's own cursor joins, with their name on the tag and a colour taken from their logo.
5. tldraw draws an arrow and a handwritten note: "welcome aboard!"
6. The canvas pans away to empty, which is the first frame again, so the loop has no seam.

Every part is tldraw's own: the canvas colours, the eight shape colours, the selection blue, the collaborator cursors, Archivo for the caption, the lockup in the corner where the SDK watermark sits. The strokes are drawn with [perfect-freehand](https://github.com/steveruizok/perfect-freehand), so the ink has the same pressure and taper it has in the product.

The recent announcements on X are a black logo on a white card. This keeps their calm and trades the card for the product, because the canvas is what a customer is buying.

One caveat: I studied the brand from tldraw.dev, the SDK and the text of the posts on X. The tools I had could not play the videos in those posts, so the motion is my own reading of the brand.

## The tool

![The editor](docs/screenshots/after-editor-replit.png)

The person using this has a logo file and ten minutes. They are not a designer, so the tool is on rails:

- **Drop a logo anywhere.** On the list of videos, a dropped file starts a video and names it after the file. Nothing else is needed before Export.
- **The layout fits itself.** A wide wordmark, a tall stacked mark and a square icon each get the same visual weight, measured by area. The note, the cursors and the caption move out of the logo's way.
- **A logo that would vanish is caught.** A white logo on the light canvas is redrawn in ink, and a line in the panel says so. "Its own" puts the original colours back.
- **Handle the logo on the frame.** Drag it to nudge it, scroll to resize it, arrow keys for a pixel. The nudge is capped so nobody can push a logo off the frame.
- **All sizes on one clock.** One tab shows 16:9, 1:1 and 4:3 side by side, playing together, so a problem in one size is seen before export.
- **A timeline with the beats named.** Sketch, Logo, Note, Hold, Pan away. Pressing one lands on that moment.
- **Share by link.** "Copy link" saves the video for everyone who has its link. A colleague opens it, fixes the typo, and the fix comes back. The link is the key, as it is in tldraw.
- **A list that holds twenty customers.** Search ignores case and accents, the list filters to shared videos or ones still missing a logo, and it orders by last edit or by name. All of it lives in the address.
- **Light and dark.** The tool follows the system. The video's canvas colour is a setting of the video.
- **Few choices, all on brand.** Colours come from tldraw's palette. Text has a length budget. Redraw gives the hand-drawn lines a new wobble, so two customers never share a stroke.

The panel rows are [DialKit](https://github.com/joshpuckett/dialkit) rows: drag anywhere on the row, click the number to type one.

![Three sizes playing together](docs/screenshots/after-editor-all-sizes.png)

I walked the tool as three people on the team. The walks and what they found are in [docs/WALKTHROUGH.md](docs/WALKTHROUGH.md).

## How it is built

Steve's stack is unchanged: Vite, React 19, plain CSS, `idb`, `mp4-muxer`. Added: `perfect-freehand`, `dialkit` with `motion`, and the two fonts from Fontsource.

- `src/lib/render.ts` draws one frame from a time and the settings. The preview, the thumbnails and the export all call it, so what is seen is what is exported.
- `src/lib/timeline.ts` holds every timing. The renderer and the timeline in the editor both read it.
- Every length is a fraction of the frame's short side, and the pan covers a whole number of grid cells. That is why each size loops.
- Export is WebCodecs H.264 at 60 fps into `mp4-muxer`, in the browser. Videos and logos stay in IndexedDB on the person's computer until someone shares one.
- A shared video is one JSON file in a private Vercel Blob store, read and written through `api/video.ts`. Its id is a random UUID and nothing lists the store, so a video without its link cannot be found. The last save wins.

How fast it is, measured on a Linux desktop in Chromium:

- The list of videos loads 90 kB of JavaScript, gzipped. The editor is a second chunk of 115 kB.
- Three sizes play side by side at 60 fps. A paused preview draws nothing.
- Three sizes export in 21 seconds, about 7 seconds for each 8 second video.

## Tests

```sh
npm install
npm run dev     # http://localhost:5173
npm test        # Playwright, Chromium and WebKit
```

The suite checks what would embarrass the team in public:

- The last frame equals the first, pixel for pixel, at every size.
- Every sample logo stays inside the frame at every size.
- Dragging the logo moves it, and one press centres it again.
- A white logo is inked without being asked.
- A PDF is refused with a line that says what to choose.
- An export is a real file: H.264, 1920 by 1080, 60 fps, 480 frames, read back with `ffprobe`.
- A link copied in one browser opens the video in another, and a change made there comes back.
- The list finds Émile for "emile", puts Acme 9 before Acme 10, and keeps its filter after a reload.

## What I would do next

- A team list. Sharing is by link today, so a colleague sees a video only once someone sends it.
- Sign-in on shared videos. Anyone with a link can change the video, which is right for a prototype and wrong for a company.
- The post text beside the export, with the customer's handle, ready to paste into X.
- A check in real Safari and on a real iPhone. Playwright's WebKit passes the suite, and export has not been tried on a device.
- Sound is left out on purpose. These play muted in a feed.
