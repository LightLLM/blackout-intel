import { expect, test } from '@playwright/test'

test('end-to-end: mission → vault → blackout ask → observation → recovery', async ({
  page,
}) => {
  await page.goto('/')

  // Mission Control
  await expect(page.getByRole('heading', { name: 'Blackout' })).toBeVisible()
  await expect(page.getByRole('main').getByText('Mission Control')).toBeVisible()
  await expect(page.getByText('EQ-C200').first()).toBeVisible()

  // Knowledge Vault search
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('button', { name: 'Knowledge Vault' }).click()
  await expect(page.getByText('Versioned, approved, local.')).toBeVisible()
  const search = page.getByLabel('Search knowledge vault')
  await search.fill('vibration trip')
  await expect(page.getByText('Vibration Alarm Response').first()).toBeVisible()

  // Blackout ask + observation
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('button', { name: 'Blackout Mode' }).click()
  await page.getByLabel('Technician question').fill(
    'What should I do if vibration approaches the trip setpoint?',
  )
  await page.getByRole('button', { name: 'Ask with local policy' }).click()
  await expect(page.getByText(/document_search|local_ai|DOCUMENT_SEARCH|LOCAL_AI/i)).toBeVisible({
    timeout: 20_000,
  })
  await expect(page.getByRole('heading', { name: 'Evidence' })).toBeVisible()


  await page.getByPlaceholder('Field notes, readings, anomalies…').fill(
    'Observed elevated vibration during e2e test — synthetic note.',
  )
  await page.getByRole('button', { name: 'Save local observation' }).click()
  await expect(page.getByText('Observation saved locally.')).toBeVisible()

  // Recovery Center
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('button', { name: 'Recovery Center' }).click()
  await expect(page.getByText('Review before anything leaves the device.')).toBeVisible()
  await expect(page.getByText(/pending/i).first()).toBeVisible()
  await expect(page.getByText('Observed elevated vibration during e2e test')).toBeVisible()
})

