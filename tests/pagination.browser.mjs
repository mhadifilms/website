/* global document, innerWidth */
import {chromium,expect} from '@playwright/test'
const base=process.env.PAGINATION_TEST_URL || 'http://127.0.0.1:5201'
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
 for(const width of [1440,390]) {
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'})
  const page=await context.newPage()
  await page.goto(base+'/archives/writings/')
  const root=page.locator('.archive-library')
  const rows=root.locator('.archive-library-entry')
  const top=root.getByRole('navigation',{name:'Pages (top)'})
  const bottom=root.getByRole('navigation',{name:'Pages (bottom)'})
  await expect(rows).toHaveCount(6)
  await expect(top.getByRole('button',{name:'Previous'})).toBeDisabled()
  const first=await rows.first().getAttribute('href')
  await bottom.getByRole('button',{name:'Next'}).click()
  await expect(top.getByRole('combobox')).toHaveValue('2')
  await expect(rows.first()).not.toHaveAttribute('href',first)
  await expect.poll(()=>root.locator('.collection-page-start').evaluate(el=>Math.abs(el.getBoundingClientRect().top-32))).toBeLessThan(5)
  await expect(root.locator('.collection-page-start')).toBeFocused()
  // Writing opens on Substack in a new tab, so the folder keeps its page.
  await expect(rows.first()).toHaveAttribute('target','_blank')
  const last=await top.getByRole('combobox').locator('option').last().getAttribute('value')
  await top.getByRole('combobox').selectOption(last)
  expect(await rows.count()).toBeGreaterThan(0)
  await expect(top.getByRole('button',{name:'Next'})).toBeDisabled()
  await page.reload();await expect(top.getByRole('combobox')).toHaveValue(last)
  const input=root.locator('input').first();await input.fill('master of my prompt')
  await expect(rows).toHaveCount(1);await expect(top).toHaveCount(0)
  await input.fill('');await expect(rows).toHaveCount(6);await expect(top.getByRole('combobox')).toHaveValue('1')
  await top.getByRole('button',{name:'Next'}).click()
  await root.getByRole('combobox',{name:'Sort by'}).selectOption('oldest')
  await expect(top.getByRole('combobox')).toHaveValue('1')
  await top.scrollIntoViewIfNeeded();await page.screenshot({path:`/private/tmp/pagination-folder-${width}.png`})
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await context.close();console.log(`${width}px: six-item pages, jump/next/previous, last page, reload, search reset and overflow passed`)
 }
} finally {await browser.close()}
