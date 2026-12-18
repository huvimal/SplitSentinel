import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

test.beforeEach(({ page }) => { page.on('request', (r) => { if (!/^(http:\/\/localhost|blob:|data:)/.test(r.url())) throw new Error(`Unexpected request to ${r.url()}`) }) })
const csv = (name: string, text: string) => ({ name, mimeType: 'text/csv', buffer: Buffer.from(text) })

test('finds the planted leaks of the sample and saves a clean test set', async ({ page }) => {
  await page.goto('/?lang=vi')
  await expect(page.locator('.verdict')).toContainText('dòng test bị lộ')
  await expect(page.getByRole('heading', { name: 'Giống hệt 6' })).toBeVisible()
  const wait = page.waitForEvent('download'); await page.getByRole('button', { name: 'Tải tập test sạch' }).click()
  const text = readFileSync(await (await wait).path(), 'utf8'); expect(text.trim().split('\r\n').length).toBeLessThan(90); expect(text).toContain('customer_id')
})
test('two files of your own, with markup in them', async ({ page }) => {
  await page.goto('/?lang=en')
  await page.getByTestId('train').setInputFiles(csv('mine.csv', 'q,intent\n<img src=x onerror=document.title=1> hello there,a\nsecond row of text,b'))
  await page.getByTestId('test').setInputFiles(csv('other.csv', 'q,intent\nnothing in common,a\nSecond row of text!,a'))
  await expect(page.locator('.verdict')).toHaveText('1 test rows leaked, 50%')
  await expect(page.locator('.pairs em')).toHaveText('other label')
  await page.getByLabel('Source column').selectOption('intent'); await expect(page.locator('.verdict')).toHaveText('2 test rows leaked, 100%')
})
test('explains an unreadable file', async ({ page }) => { await page.goto('/?lang=en'); await page.getByTestId('test').setInputFiles(csv('x.csv', '')); await expect(page.getByRole('alert')).toBeVisible() })
test('fits a phone', async ({ page }) => { await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/?lang=vi'); await expect(page.locator('.pairs').first()).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390) })
