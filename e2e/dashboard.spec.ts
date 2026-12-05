import { expect, test, type Page } from '@playwright/test'
import { newVideo } from './helpers'

const names = (page: Page) => page.locator('.project-card .card-title').allTextContents()

async function nameOnly(page: Page, name: string) {
  await page.goto('/')
  await page.getByRole('button', { name: 'New video' }).first().click()
  await page.getByRole('dialog').getByRole('textbox').fill(name)
  await page.keyboard.press('Enter')
  await page.waitForURL(/\/p\//)
}

test('the list searches without accents, filters, orders, and keeps all three in the address', async ({ page }) => {
  await nameOnly(page, 'Zed')
  await nameOnly(page, 'Émile Studio')
  await newVideo(page, 'acme 10', 'replit.svg')
  await nameOnly(page, 'Acme 9')
  await page.goto('/')

  // Under its name a card says when it was edited, and nothing else competes with that.
  await expect(page.locator('.project-card .card-sub').first()).toHaveText(/^Edited [a-z0-9 ]+$/)

  // Newest first until asked otherwise.
  await expect.poll(() => names(page)).toEqual(['Acme 9', 'acme 10', 'Émile Studio', 'Zed'])
  await page.getByRole('radio', { name: 'A to Z' }).click()
  // The way a person alphabetises: 9 before 10, case and accents ignored.
  await expect.poll(() => names(page)).toEqual(['Acme 9', 'acme 10', 'Émile Studio', 'Zed'].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })))
  expect((await names(page))[0]).toBe('Acme 9')

  await page.getByRole('searchbox').fill('emile')
  await expect.poll(() => names(page)).toEqual(['Émile Studio'])
  await expect(page.getByRole('status')).toHaveText('1 of 4 videos')

  await page.getByRole('searchbox').fill('')
  await page.getByRole('radio', { name: 'No logo yet' }).click()
  await expect.poll(() => names(page)).toEqual(['Acme 9', 'Émile Studio', 'Zed'])

  // A reload, or a link pasted to a colleague, shows the same list.
  await expect(page).toHaveURL(/sort=name/)
  await expect(page).toHaveURL(/show=no-logo/)
  await page.reload()
  await expect.poll(() => names(page)).toEqual(['Acme 9', 'Émile Studio', 'Zed'])

  await page.getByRole('radio', { name: 'Shared' }).click()
  await expect(page.getByText('No shared videos yet')).toBeVisible()
  await page.getByRole('button', { name: 'Show all videos' }).click()
  await expect.poll(async () => (await names(page)).length).toBe(4)
})
