import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const { chromium } = await import(process.env.PLAYWRIGHT_PATH || 'playwright')
const base = process.argv[2] || 'http://127.0.0.1:5262/'
await mkdir('assets', { recursive: true })
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: width > 500 ? 920 : 844 } })
    const failures = []
    page.setDefaultTimeout(7500)
    page.on('pageerror', (e) => failures.push(e.message))
    page.on('console', (e) => {
      if (e.type() === 'error') failures.push(e.text().slice(0, 150))
    })
    const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
    await page.goto(base)
    await page.locator('.metrics').getByText('+39.02%').waitFor()
    assert.equal(await page.locator('.brand').getAttribute('href'), 'https://research-ide.dsh-quant-site.pages.dev/')
    await page.waitForTimeout(500)
    if (process.env.UPDATE_SCREENSHOTS === '1')
      await page.screenshot({ path: 'assets/' + (width > 500 ? 'ide' : 'mobile') + '.png' })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    const graph = await page.locator('.canvas').evaluate((el) =>
      [...el.querySelectorAll('canvas')].some((c) => {
        if (!c.width || !c.height) return false
        const a = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
        let count = 0
        for (let i = 0; i < a.length; i += 4) if (a[i + 1] - a[i] > 75 && a[i + 3] > 100) count++
        return count > 60
      }),
    )
    assert.ok(graph, 'no chart pixels')
    await click('3M')
    await page.getByTitle('Expand chart').click()
    await page.keyboard.press('Escape')
    if (width < 500) await page.getByTitle('Toggle inspector').click()
    await page.locator('.numeric input').first().fill('27')
    await page.locator('header .cta').click()
    await page.locator('.warn').waitFor({ state: 'hidden' })
    await click('Tools')
    await page.getByLabel('Tool', { exact: true }).selectOption('riskMetrics')
    await click('Run tool')
    await page.locator('.output').getByText(/var95/).waitFor()
    if (width > 500) {
      await click('Agent')
      await page.getByText('Offline rules · no AI service').waitFor()
      await click('Params')
      for (const lab of await page.locator('.nav button').all()) {
        await lab.click()
        for (const sub of await page.locator('.subtabs button').all()) await sub.click()
        await page.waitForTimeout(50)
        assert.equal(
          await page.locator('.work').evaluate((e) => e.scrollWidth > e.clientWidth + 2),
          false,
          await lab.innerText(),
        )
      }
      const dl = page.waitForEvent('download')
      await click('Markdown')
      assert.equal((await dl).suggestedFilename(), 'report.md')
      await page.locator('.nav').getByText('Data Explorer').click()
      const rows = Array.from({ length: 120 }, (_, i) =>
        [Date.UTC(2025, 0, 1 + i), 10, 11, 9, 10, 100].join(','),
      )
      await page
        .locator('input[type=file]')
        .setInputFiles({
          name: 'fixture.csv',
          mimeType: 'text/csv',
          buffer: Buffer.from(['time,open,high,low,close,volume', ...rows].join('\n')),
        })
      await page.locator('.subtitle').getByText('Local file').waitFor()
      await page.locator('input[type=file]').setInputFiles({
        name: 'fixture.csv',
        mimeType: 'text/csv',
        buffer: Buffer.from(['time,open,high,low,close,volume', ...rows.slice(0, 90)].join('\n')),
      })
      await page.locator('.output').getByText(/At least 100/).waitFor()
      await page.getByText('Last completed run').waitFor()
      await page
        .locator('input[type=file]')
        .setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('[{}]') })
      await page
        .locator('.output')
        .getByText(/Invalid/)
        .waitFor()
      await page.getByTitle('Toggle theme').click()
      await page.locator('.ide.light').waitFor()
      await page.goto(base + '?classic=1')
      await page.getByText('Factor IC', { exact: true }).click()
      await page.getByText('-0.0528', { exact: true }).waitFor()
    } else {
      await page.getByTitle('Explorer', { exact: true }).click()
      await page.locator('.nav').getByText('Reports').click()
      await page.getByText('Markdown', { exact: true }).waitFor()
    }
    assert.deepEqual(failures, [])
    console.log('OK', width, base)
    await page.close()
  }
} finally {
  await browser.close()
}
