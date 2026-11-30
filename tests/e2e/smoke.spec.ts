import { expect, test } from '@playwright/test'

test('mission control loads and navigates to blackout', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Blackout' })).toBeVisible()
  await expect(page.getByRole('main').getByText('Mission Control')).toBeVisible()
  await page.getByRole('button', { name: 'Blackout Mode' }).click()
  await expect(page.getByText('Stay productive without the cloud.')).toBeVisible()
  await expect(page.getByText(/^Ollama gemma4:e2b (available|unavailable)$/)).toBeVisible()
  await page.getByRole('button', { name: 'Ask with local policy' }).click()
  await expect(
    page
      .getByText('document_search')
      .or(page.getByText('local_ai'))
      .or(page.getByText('DOCUMENT_SEARCH')),
  ).toBeVisible({
    timeout: 15_000,
  })
})
