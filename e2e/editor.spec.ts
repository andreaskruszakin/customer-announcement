import { expect, test } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { newVideo, showHold } from './helpers'

// The paths a person takes with a pointer: dragging the logo on the frame, dragging a
// dial, dropping a file, and exporting a real MP4.

test('dragging the logo on the preview nudges it, and one press puts it back', async ({ page }) => {
  await newVideo(page, 'Replit', 'replit.svg')
  await showHold(page)
  const canvas = page.locator('canvas[data-format]')
  const box = (await canvas.boundingBox())!
  const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  const before = await canvas.screenshot()

  await page.mouse.move(centre.x, centre.y)
  await page.mouse.down()
  await page.mouse.move(centre.x + 30, centre.y + 12, { steps: 6 })
  await page.mouse.up()

  const back = page.getByRole('button', { name: 'Back to the centre' })
  await expect(back).toBeVisible()
  expect(Buffer.compare(before, await canvas.screenshot())).not.toBe(0)
  await back.click()
  await expect(back).toBeHidden()
  await expect.poll(async () => Buffer.compare(before, await canvas.screenshot())).toBe(0)
})

test('dragging the size dial resizes the logo', async ({ page }) => {
  await newVideo(page, 'Google', 'google.svg')
  await showHold(page)
  const dial = page.locator('.dialkit-slider-wrapper', { hasText: 'Size' })
  await expect(dial).toContainText('50')
  const box = (await dial.boundingBox())!
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.9, box.y + box.height / 2, { steps: 8 })
  await page.mouse.up()
  await expect(dial).not.toContainText('50')
  await expect(page.getByRole('status')).toHaveText('Saved on this computer')
})

test('a white logo is drawn in one colour so it shows on the light canvas', async ({ page }) => {
  await newVideo(page, 'Aries', 'aries.svg')
  await expect(page.getByText('Shown in one colour')).toBeVisible()
  await page.getByRole('radio', { name: 'Its own' }).click()
  await expect(page.getByText('hard to see on this canvas')).toBeVisible()
})

test('dropping a logo on the dashboard starts its video, named from the file', async ({ page }) => {
  await page.goto('/')
  const data = await page.evaluateHandle(async (url) => {
    const blob = await (await fetch(url)).blob()
    const transfer = new DataTransfer()
    transfer.items.add(new File([blob], 'walter-p-moore.svg', { type: 'image/svg+xml' }))
    return transfer
  }, '/sample-logos/walter-p-moore.svg')
  await page.dispatchEvent('.dashboard', 'drop', { dataTransfer: data })
  await page.waitForURL(/\/p\//)
  await expect(page.getByLabel('Video name')).toHaveValue('Walter P Moore')
  await expect(page.locator('.logo-file-name')).toHaveText('walter-p-moore.svg')
})

test('a file that is not a logo is refused with a reason', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'New video' }).first().click()
  await page.getByRole('dialog').getByRole('textbox').fill('Acme')
  await page.keyboard.press('Enter')
  await page.waitForURL(/\/p\//)
  await page.locator('input[type=file]').setInputFiles({ name: 'brief.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF') })
  await expect(page.getByText('Choose an SVG or a PNG')).toBeVisible()
  await expect(page.getByRole('button', { name: /Export/ })).toBeDisabled()
})

test('export writes an 8 second, 60 fps H.264 MP4 at the chosen size', async ({ page }, testInfo) => {
  test.slow()
  await newVideo(page, 'Honeycomb', 'honeycomb.svg')
  // One size keeps the run short: untick the other two.
  await page.getByRole('checkbox', { name: /Square/ }).uncheck()
  await page.getByRole('checkbox', { name: /Classic/ }).uncheck()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export video' }).click()
  const file = testInfo.outputPath('honeycomb.mp4')
  await (await download).saveAs(file)
  expect((await download).suggestedFilename()).toBe('honeycomb-16x9-1920x1080.mp4')

  const probe = JSON.parse(
    execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,nb_read_frames', '-of', 'json', file]).toString(),
  ).streams[0]
  expect(probe).toMatchObject({ codec_name: 'h264', width: 1920, height: 1080, r_frame_rate: '60/1', nb_read_frames: '480' })
})

test.use({ acceptDownloads: true })

// An outlined square beside a checkbox reads as a second checkbox, so in a size row the
// checkbox is the only box left of the name and the shape sits past the text.
test('a size row keeps its shape icon at the far edge, away from the checkbox', async ({ page }) => {
  await newVideo(page, 'Replit', 'replit.svg')
  const rows = await page.locator('.format').evaluateAll((els) =>
    els.map((el) => {
      const x = (sel: string) => el.querySelector(sel)!.getBoundingClientRect()
      return { check: x('input').right, text: x('.format-text'), icon: x('.ratio-icon').left }
    }),
  )
  expect(rows.length).toBeGreaterThan(2)
  for (const r of rows) {
    expect(r.text.left - r.check).toBeLessThan(16)
    expect(r.icon).toBeGreaterThanOrEqual(r.text.right)
  }
})
