import { expect, type Page } from '@playwright/test'
import path from 'node:path'

export const sample = (file: string) => path.resolve('sample-logos', file)

/** Starts a video for `name` with one of the sample logos and waits for the first painted frame. */
export async function newVideo(page: Page, name: string, logo: string) {
  await page.goto('/')
  await page.getByRole('button', { name: 'New video' }).first().click()
  await page.getByRole('dialog').getByRole('textbox').fill(name)
  await page.keyboard.press('Enter')
  await page.waitForURL(/\/p\//)
  await page.locator('input[type=file]').setInputFiles(sample(logo))
  await expect(page.locator('.logo-file-name')).toHaveText(logo)
}

/** Pauses on the moment the whole composition is on the canvas. */
export async function showHold(page: Page) {
  await page.getByRole('button', { name: 'Hold', exact: true }).click()
  await expect(page.getByRole('slider', { name: 'Timeline' })).toHaveAttribute('aria-valuetext', /Hold/)
}
