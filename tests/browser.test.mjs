import { test, before, after, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { preview } from 'vite'
import { chromium } from 'playwright'
import init from 'sql.js'
import { demoSql } from '../src/database/demo.ts'
import { inspect } from '../src/database/engine.ts'
import { starters } from '../src/database/sql.ts'

let server, browser, page
const issues = []
const SQL = await init()
const sample = JSON.parse(await readFile('public/sample.json', 'utf8'))
function fixture(sql) {
  const d = new SQL.Database()
  d.run(sql)
  const bytes = Buffer.from(d.export())
  d.close()
  return bytes
}
const file = async (buffer) =>
  page
    .getByLabel('SQLite catalog')
    .setInputFiles({ name: 'catalog.sqlite', mimeType: 'application/octet-stream', buffer })
const btn = (name, scope = page) => scope.getByRole('button', { name, exact: true })
const tab = (name) => btn(name, page.locator('.tabs')).click()
const nav = (name) => btn(name, page.locator('nav')).click()
const waitText = (sel, text) =>
  page
    .locator(sel + ':visible')
    .filter({ hasText: text })
    .first()
    .waitFor()
async function start(width = 1366, height = 840) {
  page = await browser.newPage({ viewport: { width, height } })
  page.setDefaultTimeout(7000)
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('request', (r) => {
    if (
      r.url().startsWith('http') &&
      (!r.url().startsWith(server.resolvedUrls.local[0]) || r.method() !== 'GET')
    )
      issues.push(r.url())
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.locator('.snapshot canvas').first().waitFor()
}
before(async () => {
  server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  browser = await chromium.launch({ executablePath: process.env.DSH_CHROMIUM })
})
afterEach(async () => {
  await page?.close()
  assert.deepEqual(issues.splice(0), [])
})
after(async () => {
  await browser?.close()
  server?.httpServer.close()
})

test('dashboard, disconnected shell, module destinations, runtime examples and reports', async () => {
  await start()
  await waitText('.catalog-summary', 'Catalog not loaded')
  assert.equal(await page.locator('.tools b').innerText(), '59')
  for (const k of ['PDAT', 'PAAT', 'PCPT', 'PRT', 'PET']) {
    await page.locator('nav .' + k).click()
    await waitText('.module-header', k)
    await waitText('.empty', 'Catalog not loaded')
  }
  await nav('Cron Jobs')
  await waitText('.notice', 'Runtime connector unavailable')
  await btn('Data quality check').click()
  await btn('Open demo report').click()
  await waitText('pre', 'synthetic observations')
  await btn('Factor evaluation').click()
  await waitText('.details', 'fewer than 20')
  await btn('Activity').click()
  await waitText('.activity-panel', 'Demo History')
})

test('mobile navigation, theme, demo ownership, URLs and no persisted queries', async () => {
  await start(390, 844)
  await btn('Toggle theme').click()
  await btn('Try demo').click()
  await waitText('.catalog-summary', 'Demo Data')
  await btn('Open navigation').click()
  await nav('Database')
  await page.getByLabel('Filter by module').selectOption('PRT')
  await waitText('.relation', '7 matches')
  await page.getByLabel('Filter rows').fill('numpy')
  await waitText('.relation', '1 matches')
  await btn('Details row 1').click()
  await waitText('.inspector', 'NOT_RUN')
  assert.equal(
    await page.locator('.inspector a').first().getAttribute('href'),
    'https://pypi.org/project/numpy/',
  )
  await btn('Close details').click()
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
  await tab('SQL Editor')
  await page.getByLabel('SQL query').fill("SELECT 'session-only'")
  await btn('Save snippet').click()
  await page.reload()
  await page.locator('.ide.dark').waitFor()
  await waitText('.catalog-summary', 'Catalog not loaded')
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), ['dsh.theme'])
})

test('sample, actual chart canvases at tab width, optional metrics, paste and file import', async () => {
  await start()
  await tab('Charts & Reports')
  await waitText('.wrap', 'BTCUSDT')
  assert.equal(await page.locator('.panel').count(), 3)
  await page.waitForFunction(() => {
    const canvases = document.querySelectorAll('.panel:first-of-type canvas, .panel canvas')
    // Price candles must be visible on the left half after opening the hidden workbench.
    return [...canvases].some((c) => {
      if (c.width < 700 || c.height < 300) return false
      const pixels = c.getContext('2d').getImageData(0, 0, Math.floor(c.width / 2), c.height).data
      for (let i = 0; i < pixels.length; i += 4)
        if (pixels[i + 3] && pixels[i + 1] - pixels[i] > 60) return true
      return false
    })
  })
  await page.getByLabel('Factor IC', { exact: true }).check()
  await waitText('.cards', '-0.0528')
  await page.getByLabel('Calmar').check()
  await waitText('.cards', sample.metrics.calmar.toFixed(3))
  const paste = page.locator('.wrap textarea')
  await paste.fill('{}')
  await btn('Load JSON').click()
  await waitText('.wrap', 'Invalid chart JSON')
  await paste.fill(JSON.stringify({ ...sample, symbol: 'PASTED' }))
  await btn('Load JSON').click()
  await waitText('.sub', 'PASTED')
  await page
    .locator('.wrap input[type=file]')
    .setInputFiles({
      name: 'chart.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ ...sample, symbol: 'FILE' })),
    })
  await waitText('.sub', 'FILE')
  await tab('Dashboard')
  await waitText('.quote', 'FILE')
  await tab('Charts & Reports')
  assert.ok(await page.getByLabel('Calmar').isChecked())
})

test('local SQLite file, global resource URL search, pagination, sort, read-only SQL and exports', async () => {
  await start()
  const bytes = fixture(
    demoSql +
      "WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<30) INSERT INTO catalog_item SELECT n,'Extra '||n,'test',NULL FROM seq;",
  )
  await tab('Data Explorer')
  await file(bytes)
  await waitText('.source .badge', 'Local SQLite')
  await btn('Next').click()
  await waitText('.relation', 'Page 2 of 2')
  await btn('display_name').click()
  await waitText('.relation', 'Page 1 of 2')
  await page.getByLabel('Search resources').fill('c3ref')
  await page.getByLabel('Search resources').press('Enter')
  await waitText('.relation', '1 matches')
  await waitText('.relation tbody', 'SQLite')
  await tab('SQL Editor')
  const edit = page.getByLabel('SQL query')
  await edit.fill('drop table catalog_item')
  await btn('Run').click()
  await waitText('[role=alert]', 'Read-only')
  await edit.fill('select x from no_table')
  await btn('Run').click()
  await waitText('[role=alert]', 'no such table')
  await edit.fill('select count(*) as total from catalog_item')
  await btn('Format').click()
  assert.match(await edit.inputValue(), /SELECT count/)
  await btn('Save snippet').click()
  await edit.press('Control+Enter')
  await waitText('.relation tbody', '35')
  for (const f of ['CSV', 'JSON']) {
    const [dl] = await Promise.all([page.waitForEvent('download'), btn(f).click()])
    const payload = await readFile(await dl.path(), 'utf8')
    if (f === 'CSV') assert.equal(payload, '"total"\r\n"35"')
    else assert.equal(JSON.parse(payload).rows[0][0], 35)
  }
  await btn('Clear').click()
  await page.locator('.snippets button[title]').first().click()
  assert.match(await edit.inputValue(), /count/)
  await tab('Dashboard')
  await btn('Disconnect').click()
  await tab('SQL Editor')
  await waitText('.empty', 'Catalog not loaded')
  await file(Buffer.from('invalid'))
  await waitText('.empty', 'uncompressed SQLite')
  await file(fixture('CREATE TABLE catalog_item(item_id TEXT PRIMARY KEY);'))
  await btn('Run').click()
  await waitText('[role=alert]', 'View v_module_catalog unavailable')
  await waitText('.snippets', 'Saved snippets · 0')
})

test('worker timeout disconnects cleanly and permits reopening', async () => {
  await start()
  await btn('Try demo').click()
  await waitText('.catalog-summary', 'Demo Data')
  await tab('SQL Editor')
  await page
    .getByLabel('SQL query')
    .fill('WITH RECURSIVE x(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM x) SELECT sum(n) FROM x')
  await btn('Run').click()
  await waitText('.empty', 'time limit exceeded')
  await btn('Try demo').click()
  await btn('Run').click()
  await waitText('.relation tbody', 'PDAT')
})

test(
  'upstream DSH Quant catalog and all starter views',
  { skip: !process.env.DSH_TEST_CATALOG },
  async () => {
    const bytes = await readFile(process.env.DSH_TEST_CATALOG)
    const d = new SQL.Database(bytes)
    const schema = inspect(d)
    d.close()
    await start()
    await file(bytes)
    await waitText('.catalog-summary .badge', 'Local SQLite')
    await tab('Data Explorer')
    assert.equal(await page.locator('.schema:visible button').count(), schema.length)
    await page.getByLabel('Filter rows').fill('tushare')
    await waitText('.relation', '1 matches')
    await btn('Details row 1').click()
    await waitText('.inspector', 'source_evidence')
    await btn('Close details').click()
    await tab('SQL Editor')
    for (const [name] of starters) {
      await btn(name).click()
      await btn('Run').click()
      await waitText('.relation', 'Results')
      assert.ok(await page.locator('.relation tbody tr').count())
    }
  },
)
