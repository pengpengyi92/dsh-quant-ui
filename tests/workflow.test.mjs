import assert from 'node:assert/strict'
import { test } from 'node:test'
import { demo } from '../src/data.ts'
import { defaults } from '../src/engine.ts'
import { execute, restore, report, output, readHost } from '../src/experiment.ts'
const x = await execute({
  dataset: demo(),
  config: defaults,
  hypothesis: 'Test',
  tool: 'factorEvaluate',
})
test('cache only metadata; safely reject corrupt records', () => {
  assert.equal(restore(JSON.stringify([x.meta]))[0].id, x.meta.id)
  assert.deepEqual(restore('[{}]'), [])
  assert.deepEqual(restore('not JSON'), [])
  assert.ok(!('bars' in x.meta))
})
test('report ties tool and output to deterministic input', () => {
  assert.equal(output(x.result, x.meta.tool).ic, x.result.factor.ic)
  assert.match(report(x), /39.02% vs 42.15%/)
  assert.ok(report(x).includes(x.meta.hash))
})
test('explicit read-only adapter: valid, unavailable and malformed', async () => {
  await assert.rejects(readHost(), /No DSH/)
  await assert.rejects(readHost({ request: async () => ({}) }), /version/)
  assert.equal(await readHost({ request: async () => x.result.panels }), x.result.panels)
})
