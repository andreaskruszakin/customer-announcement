<div align="center">
  <img src="docs/demo.gif" alt="The loop, made for Replit" width="720" />
  <h1>Customer announcements</h1>
  <p>Drop in a customer's logo, get an 8 second loop on the tldraw canvas, export it as MP4.<br />Made for tldraw's sales and marketing team, from Steve's prototype.</p>
  <p>
    <a href="https://tldraw-customer-announcement.vercel.app"><b>Open the tool</b></a>
    &nbsp;&nbsp;
    <a href="https://tldraw-customer-announcement.vercel.app/p/163257d7-c612-4a6e-b2e2-d6b38765c54f">A shared video</a>
    &nbsp;&nbsp;
    <a href="docs/BRIEF.md">The brief</a>
    &nbsp;&nbsp;
    <a href="docs/WALKTHROUGH.md">Walkthrough</a>
    &nbsp;&nbsp;
    <a href="exports/">The MP4s</a>
  </p>
</div>

The brief asks for two things: a loop that reveals the customer's logo, and a tool the team can run without a designer. This page goes through both, each screen beside the prototype it started from, with the reason for every change.

## What changed

| | Prototype | Now |
| --- | --- | --- |
| The loop | The logo floats on a glow of its own colour | tldraw sketches the customer on its canvas and the sketch becomes the logo |
| Sizes on by default | 1:1, 9:16, 16:9 | 16:9, 1:1, 4:3, the three the brief names |
| Preview | One size at a time | One size, or every chosen size playing on one clock |
| A pale logo | The background is picked from the logo so it shows | The canvas stays tldraw's, and a logo too pale for it is redrawn in ink |
| Fitting a logo | A size slider, or scroll on the frame | Also drag it, arrow keys for a pixel, one press to centre |
| Time | A slider that reads 1.6s / 8.0s | The five beats by name, each a button |
| Where a video lives | One browser | One browser until someone copies its link |
| The list | Search | Search without accents, two filters, two orders, kept in the address |
| Theme | Light | Follows the system |

## The video

<table>
  <tr><th width="50%">Prototype</th><th width="50%">Now</th></tr>
  <tr>
    <td><img src="docs/screenshots/before-editor-replit.png" alt="The prototype: the Replit logo on an orange glow" /></td>
    <td><img src="docs/screenshots/after-editor-replit.png" alt="Now: the Replit logo on a tldraw canvas with two cursors and a handwritten note" /></td>
  </tr>
</table>

The prototype's loop is a logo on a glow. It loops, and it would loop the same for any company announcing anything. It also never reveals the logo, which is the one verb in the brief: the logo is there on the first frame.

A customer announcement says one thing: this company now builds on the tldraw canvas. So the video is that sentence, acted out on a tldraw canvas.

1. An empty canvas with the dot grid. tldraw's cursor comes in and sketches a box with the draw tool.
2. It writes the customer's name inside, in Shantell Sans, the editor's handwriting.
3. It selects the sketch, and the sketch becomes the real logo.
4. The customer's own cursor joins, with their name on the tag and a colour taken from their logo.
5. tldraw draws an arrow and a handwritten note: "welcome aboard!"
6. The canvas pans away to empty, which is the first frame again, so the loop has no seam.

![The reveal, frame by frame](docs/screenshots/reveal.png)

The reveal is a match cut. The drawn box pulls in to the logo's bounds with the selection box, and the handwriting stretches to the logo's width as it fades, so one turns into the other. A cut between two pictures would have been easier and would have read as a slideshow.

Every part is tldraw's own: the canvas colours, the eight shape colours, the selection blue, the collaborator cursors, Archivo for the caption, the lockup in the corner where the SDK watermark sits. The strokes are drawn with [perfect-freehand](https://github.com/steveruizok/perfect-freehand), so the ink has the same pressure and taper it has in the product.

The recent announcements on X are a black logo on a white card. This keeps their calm and trades the card for the product, because the canvas is what a customer is buying.

One caveat: I studied the brand from tldraw.dev, the SDK and the text of the posts on X. The tools I had could not play the videos in those posts, so the motion is my own reading of the brand.

## The tool

The person using this has a logo file and ten minutes. They are not a designer. Every change below takes a decision away from them or shows them a mistake before it is public.

### Starting a video

<table>
  <tr><th width="50%">Prototype</th><th width="50%">Now</th></tr>
  <tr>
    <td><img src="docs/screenshots/before-editor-empty.png" alt="The prototype's editor with no logo" /></td>
    <td><img src="docs/screenshots/after-editor-empty.png" alt="The editor with no logo: an empty tldraw canvas asking for the customer's logo" /></td>
  </tr>
</table>

- **One thing to do.** The prototype shows a slider, a caption field and seven sizes before there is a logo to use them on. Now the logo is the only tinted thing on the screen, and the timeline and Export wait, dimmed, until it arrives.
- **Drop a logo anywhere.** On the list of videos, a dropped file starts a video and names it after the file. Nothing else is needed before Export.
- **The words are written already.** The caption starts as "Replit builds with tldraw" and the note as "welcome aboard!", so a video is ready to post with no typing. The prototype's caption starts empty.
- **Samples you can see.** The prototype lists the sample logos by file name in the system's dropdown. Now they are a grid of the logos themselves.

### Fitting any logo

<table>
  <tr><th width="50%">Prototype</th><th width="50%">Now</th></tr>
  <tr>
    <td><img src="docs/screenshots/before-editor-walter-p-moore.png" alt="The prototype with a wide two-line logo" /></td>
    <td><img src="docs/screenshots/after-editor-walter-p-moore.png" alt="A wide two-line logo with the note, cursors and caption placed around it" /></td>
  </tr>
</table>

- **Equal weight, kept from the prototype.** Steve's prototype sizes a logo by its area, so a wide wordmark and a square icon weigh the same. That was right and it stays.
- **The rest of the frame moves out of the way.** The video now has a note, two cursors and a caption around the logo. Each is placed from the logo's bounds, so a tall stacked mark and a long wordmark both leave them room.
- **A logo that would vanish is caught.** The prototype picks a background that contrasts with the logo. The canvas here is always tldraw's, so the logo gives way instead: a white logo on the light canvas is redrawn in ink, and a line in the panel says so. "Its own" puts the original colours back.
- **Handle the logo on the frame.** Scroll to resize it, as in the prototype, and now drag it to nudge it, with arrow keys for a pixel. The nudge is capped so nobody can push a logo off the frame, and one press centres it again.
- **Rows you can drag.** The panel rows are [DialKit](https://github.com/joshpuckett/dialkit) rows: drag anywhere on the row, or click the number to type one. The system's slider has a small thumb to aim at and looks different on every machine.
- **Few choices, all on brand.** Colours come from tldraw's palette. Text has a length budget. Redraw gives the hand-drawn lines a new wobble, so two customers never share a stroke.

### Every size at once

![Three sizes playing together](docs/screenshots/after-editor-all-sizes.png)

The prototype previews one size at a time, so a caption that fits 16:9 and crowds 1:1 is found after export, or after posting. "All sizes" plays every chosen size side by side on one clock, and the timeline moves all of them.

The timeline names the five beats: Sketch, Logo, Note, Hold, Pan away. Pressing one lands on that moment. Someone checking how the logo sits wants "Hold", and should not have to find 6.2 seconds on a slider.

### Choosing sizes

<table>
  <tr><th width="50%">Before</th><th width="50%">Now</th></tr>
  <tr>
    <td><img src="docs/screenshots/before-sizes.png" alt="Size rows with the shape icon beside the checkbox" /></td>
    <td><img src="docs/screenshots/after-sizes.png" alt="Size rows with the shape icon at the right edge" /></td>
  </tr>
</table>

- **The brief's three are on.** 16:9, 1:1 and 4:3 are chosen for a new video. The prototype starts with 1:1, 9:16 and 16:9, so the 4:3 the brief asks for has to be found and ticked.
- **One line says where it goes.** Each size has a name, its ratio and the places it is posted. The pixel sizes moved to the export dialog, where the file is.
- **The shape sits at the far edge.** An outlined square beside a checkbox reads as a second, empty checkbox. This was my own mistake in the first pass. The shape now sits at the right, the checkbox is the only box on the left, and the names start on one line under each other.

### Exporting

![The export dialog, one bar for each size](docs/screenshots/after-export.png)

Each size has its own bar and downloads as it finishes. The dialog says to keep the tab open, since the video is made in the browser. Three sizes take about 21 seconds.

### The list of videos

<table>
  <tr><th width="50%">Prototype</th><th width="50%">Now</th></tr>
  <tr>
    <td><img src="docs/screenshots/before-dashboard.png" alt="The prototype's list of videos" /></td>
    <td><img src="docs/screenshots/after-dashboard.png" alt="The list of videos with filters, order and seven customers" /></td>
  </tr>
</table>

- **It says whose tool it is.** "Logo Loops" became tldraw's mark and "Customer announcements".
- **The card shows the video.** Each thumbnail is the held frame of that customer's video, drawn by the same code that exports it. A video with no logo says "No logo yet".
- **It holds a year of customers.** Search ignores case and accents, so "emile" finds Émile. The list filters to shared videos or ones still missing a logo, and orders by last edit or by name, where Acme 9 comes before Acme 10.
- **The address remembers.** Search, filter and order live in the URL, so Back and a pasted link keep them.

![Twenty videos](docs/screenshots/after-dashboard-20.png)

### Sharing

![A shared video](docs/screenshots/after-share.png)

In the prototype a video lives in the browser that made it. Sales makes one, marketing cannot open it. "Copy link" saves the video for everyone who has its link. A colleague opens it, fixes the typo, and the fix comes back. The link is the key, as it is in tldraw, and the last save wins.

### Dark, and a phone

<table>
  <tr>
    <td width="68%"><img src="docs/screenshots/after-editor-dark.png" alt="The editor in dark" /></td>
    <td width="32%"><img src="docs/screenshots/after-phone-editor.png" alt="The editor on a phone" /></td>
  </tr>
</table>

The tool follows the system into dark, in grays with no hue. The video's canvas colour stays a setting of the video, because a dark room should not change what gets posted. On a phone the preview sits on top and the panel scrolls under it.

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
