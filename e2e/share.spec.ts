import { expect, test, type BrowserContext } from '@playwright/test'
import { newVideo } from './helpers'

/** Stands in for api/video.ts: one store both browsers talk to. */
function shareServer(store: Map<string, string>) {
  return (context: BrowserContext) =>
    context.route('**/api/video?id=*', async (route) => {
      const id = new URL(route.request().url()).searchParams.get('id')!
      if (route.request().method() === 'PUT') {
        store.set(id, route.request().postData()!)
        return route.fulfill({ json: { ok: true } })
      }
      const body = store.get(id)
      return body ? route.fulfill({ contentType: 'application/json', body }) : route.fulfill({ status: 404, json: { error: 'not found' } })
    })
}

test('a copied link opens the video in another browser, and a change there comes back', async ({ browser }) => {
  const serve = shareServer(new Map())
  const sales = await browser.newContext()
  const marketing = await browser.newContext()
  await serve(sales)
  await serve(marketing)

  const a = await sales.newPage()
  await newVideo(a, 'Replit', 'replit.svg')
  await a.getByRole('button', { name: 'Copy link' }).click()
  await expect(a.getByRole('button', { name: 'Link copied' })).toBeVisible()
  await expect(a.locator('.save-state')).toHaveText('Saved for everyone with the link')

  // Marketing has never seen this video: it arrives with its logo.
  const b = await marketing.newPage()
  await b.goto(a.url())
  await expect(b.locator('.logo-file-name')).toHaveText('replit.svg')
  const note = b.getByRole('textbox', { name: 'Note' }).first()
  await note.fill('now on the canvas')
  await note.press('Enter')
  await expect(b.locator('.save-state')).toHaveText('Saving')
  await expect(b.locator('.save-state')).toHaveText('Saved for everyone with the link')

  await a.reload()
  await expect(a.getByRole('textbox', { name: 'Note' }).first()).toHaveValue(/now on the canvas/)

  // A link nobody shared says so.
  await b.goto('/p/00000000-0000-4000-8000-000000000000')
  await expect(b.getByText('This video isn’t here')).toBeVisible()
})
