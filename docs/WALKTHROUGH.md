# Three people on the team, walked through the tool

Each walk was done in the running app, in Chromium and WebKit, at desktop width and at 390px. The names are made up. The jobs come from how tldraw announces customers today: a case study on the blog, a post on X and LinkedIn, and a logo on the site.

## Maya, content marketer

**Goal:** the Replit case study goes out at 3pm. She needs the video for X, LinkedIn and the blog header.

1. Opens the tool. Sees the list of videos and a tile that says "New video, or drop a logo here".
2. Drags `replit.svg` from the press kit onto the page. The editor opens, the video is named Replit, the loop plays.
3. Presses "All sizes". Three frames play together. Nothing is cut off.
4. Changes the note to "now on the canvas". The budget stops her at 22 characters, so the note never runs into the edge.
5. Presses "Export 3 videos". Three files download, named `replit-16x9-1920x1080.mp4` and so on, so she knows which goes where.

**Time:** under a minute. **Decisions she had to make:** one, the note.

**Where it bit:** the first build cut the customer's name at 28 characters without saying so. The limit is 40 now and the handwriting shrinks to fit.

## Sam, sales lead

**Goal:** closed Aries on a call an hour ago. Wants to post it himself before the weekend. Has the logo the customer emailed: white, for dark backgrounds.

1. Presses "New video", types Aries, chooses the file.
2. A white logo on a light canvas would be invisible. The tool redraws it in ink and says "Shown in one colour, because its own colours would vanish into the canvas". He does nothing.
3. Tries "Dark" under Canvas to see the logo in its own white. Likes it and keeps it.
4. Uploads a PDF of the contract by mistake. The tool says "That file type won't work. Choose an SVG or a PNG." and keeps the logo he had.
5. Exports the 16:9 only, by unticking the other two.

**Where it bit:** before a logo was chosen, the loop played an empty sketch behind the words "Drop the customer's logo here", and tldraw's cursor ran over the text. Now the frame rests on the empty canvas and the timeline is dimmed until there is a logo.

**Where it bit, second time:** Sam's video lived in his browser, so Maya could not open it to fix a typo. Now he presses "Copy link" and pastes it in Slack. Maya opens the link, the video arrives with its logo, she fixes the caption, and Sam sees the fix when he opens it again. The top bar reads "Saved for everyone with the link" for both of them.

**Still open:** if both edit at the same moment, the last save wins.

## Steve, founder

**Goal:** a customer with a tall, stacked logo looks small next to last week's. He wants it to sit right, and he will notice a pixel.

1. Opens the Roam Research video. Scrolls on the logo to make it larger. The Size row follows.
2. Drags the logo a little left to balance the note. The nudge stops at 8% of the frame, so the logo cannot leave it.
3. Steps through the timeline with the arrow keys, a frame at a time, to check the moment the sketch becomes the logo.
4. Presses Redraw twice, until the box has a wobble he likes.
5. Presses "Back to the centre" to compare with the default.

**Where it bit:** with a tall logo the customer's cursor tag sat on the caption. The cursor now rests above the caption at every size, and a test holds it there.

## Maya again, three months later

**Goal:** twenty customers in, she needs the Walter P Moore video from spring, and wants to see which drafts never got a logo.

1. Types "walter" in the search. One card is left, and the line beside the filter reads "1 of 20 videos".
2. Clears it and presses "No logo yet". The drafts are left.
3. Presses "A to Z". Acme 9 sits before Acme 10, and Émile sits with the E's.
4. Opens a video and comes back. The filter and the order are as she left them, because they live in the address.

**Where it bit:** the list was newest first and nothing else, and a search for "emile" missed Émile.

## On a phone

At 390px the preview sits on top and the panel scrolls under it. Two things broke and are fixed: the short beats on the timeline had their names clipped to "H…", so only the current beat is named, and the size captions under "All sizes" wrapped onto three lines, so the pixel sizes are hidden there. Export on a real iPhone has not been tried.

## Awkward cases tried

| Case | What the person sees |
| --- | --- |
| Żaneta Brzęczyszczykiewicz-Wąż as the customer | The handwriting, the cursor tag and the caption shrink to fit at all three sizes |
| No note, no caption | The arrow goes with the note, and the logo stands alone with the lockup |
| White logo | Drawn in ink, with a line that says why |
| Tall PNG (Roam Research) | Same visual weight as a wide wordmark |
| Wide wordmark (Walter P Moore) | Fits inside 72% of the width |
| A PDF | Refused in words, the old logo kept |
| No logo yet | An empty canvas, the drop prompt, Export disabled |
| Twenty videos in the list | The grid wraps, search ignores accents, and a filter with nothing in it offers "Show all videos" |
| A link nobody shared | "This video isn't here. Its link may be wrong, or nobody has shared it yet." |
| System in dark | The tool turns dark gray, the video keeps its own canvas colour |
| Reduced motion | The app's own transitions stop. The preview still plays, because the video is the content |
