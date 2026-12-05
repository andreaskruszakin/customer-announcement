import { expect, test } from '@playwright/test'

// The two promises the renderer makes, checked on real pixels: the loop's last frame is
// its first, and the same settings give the same composition at every size.

type Result = { format: string; seam: number; empty: number; logoInside: boolean; inkOnHold: number }

test('every size loops on its first frame and keeps the logo inside the frame', async ({ page }) => {
  await page.goto('/')
  const results: Result[] = await page.evaluate(async () => {
    const at = (p: string) => import(/* @vite-ignore */ p)
    const [{ renderFrame, prepareBrand, logoBounds }, { prepareLogo }, { FORMATS, DEFAULT_SETTINGS, FRAME_COUNT }, { POSTER_TIME }, { SAMPLE_LOGOS, loadSampleLogo }] = await Promise.all([
      at('/src/lib/render.ts'),
      at('/src/lib/logo.ts'),
      at('/src/lib/types.ts'),
      at('/src/lib/timeline.ts'),
      at('/src/lib/samples.ts'),
    ])
    await prepareBrand()
    const out: Result[] = []
    const settings = { ...DEFAULT_SETTINGS, customer: 'Walter P Moore', caption: 'Walter P Moore builds with tldraw' }
    for (const sampleLogo of SAMPLE_LOGOS) {
      const logo = await prepareLogo(await loadSampleLogo(sampleLogo))
      for (const f of FORMATS) {
        const canvas = document.createElement('canvas')
        canvas.width = f.width / 4
        canvas.height = f.height / 4
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!
        const frame = (phase: number) => {
          ctx.setTransform(0.25, 0, 0, 0.25, 0, 0)
          renderFrame(ctx, f.width, f.height, phase, settings, logo)
          return ctx.getImageData(0, 0, canvas.width, canvas.height).data
        }
        const diff = (a: Uint8ClampedArray, b: Uint8ClampedArray) => {
          let n = 0
          for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++
          return n
        }
        const first = frame(0)
        const last = frame((FRAME_COUNT - 1) / FRAME_COUNT)
        const hold = frame(POSTER_TIME / 8)
        // An empty patch of canvas is the background plus dots, with nothing dark on it but the tldraw lockup's corner.
        const emptySettings = { ...settings, grid: false }
        ctx.setTransform(0.25, 0, 0, 0.25, 0, 0)
        renderFrame(ctx, f.width, f.height, 0, emptySettings, logo)
        const blank = ctx.getImageData(0, 0, canvas.width, Math.floor(canvas.height * 0.8)).data
        let marks = 0
        for (let i = 0; i < blank.length; i += 4) if (blank[i] < 200) marks++
        const b = logoBounds(f.width, f.height, settings, logo)
        const margin = Math.min(f.width, f.height) * 0.04
        out.push({
          format: `${sampleLogo.fileName} ${f.ratio}`,
          seam: diff(first, last),
          empty: marks,
          logoInside: b.x > margin && b.y > margin && b.x + b.w < f.width - margin && b.y + b.h < f.height - margin,
          inkOnHold: diff(first, hold),
        })
      }
    }
    return out
  })

  expect(results.length).toBeGreaterThan(60)
  for (const r of results) {
    expect(r.seam, `${r.format}: last frame differs from the first`).toBe(0)
    expect(r.empty, `${r.format}: first frame is not an empty canvas`).toBe(0)
    expect(r.logoInside, `${r.format}: logo leaves the frame`).toBe(true)
    expect(r.inkOnHold, `${r.format}: nothing was drawn by the hold`).toBeGreaterThan(500)
  }
})
