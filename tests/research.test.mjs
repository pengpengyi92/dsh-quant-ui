import { test } from 'node:test'
import assert from 'node:assert/strict'
import { run, defaults, validate } from '../src/engine.ts'
import { demo, importDataset, quality, fingerprint } from '../src/data.ts'
import { checkPanels } from '../src/core/research-contract.ts'
const d = demo(),
  a = run(d, defaults)
test('repeatable example including underperformance', async () => {
  assert.deepEqual(a, run(d, defaults))
  assert.equal(a.fills.length, 44)
  assert.ok(a.equity.at(-1) < a.benchmark.at(-1))
  assert.equal((await fingerprint(d.bars)).length, 64)
  assert.equal(a.factor.ic, a.factor.icDecay[0])
  checkPanels(JSON.parse(JSON.stringify(a.panels)))
})
test('fills reconcile after spread and fee', () => {
  let cash = defaults.capital,
    units = 0
  for (const [i, b] of d.bars.entries()) {
    const f = a.fills.find((f) => f.index === i)
    if (f) {
      assert.ok(f.signal < f.date)
      const delta = (f.side === 'buy' ? 1 : -1) * f.quantity
      cash -= delta * b.open + f.fee + f.slippage
      units += delta
      assert.ok(cash >= -1e-7 && units >= 0)
    }
    assert.ok(Math.abs(cash + units * b.close - a.equity[i]) < 1e-6)
  }
  assert.ok(a.fees > 0 && a.slippage > 0)
})
test('no future fit even with style residuals and earnings', () => {
  const c = { ...defaults, neutral: true, value: 20 }
  const x = run(d, c),
    y = run({ ...d, bars: d.bars.slice(0, 198) }, c)
  for (const k of ['equity', 'weight', 'signal']) assert.deepEqual(x[k].slice(0, 198), y[k])
  assert.deepEqual(
    x.fills.filter((f) => f.index < 198),
    y.fills,
  )
})
test('invalid source, missing, duplicate, future and gap', () => {
  const b = d.bars[0]
  for (const input of [
    [b, b],
    [{ ...b, low: -1 }],
    [{ ...b, availableAt: b.time + 1 }],
    [{ ...b, volume: null }],
    {},
  ])
    assert.throws(() => importDataset('bad.json', JSON.stringify(input)))
  assert.throws(() => importDataset('a.csv', 'time,volume\n100,'))
  assert.throws(() => run({ ...d, bars: d.bars.filter((_, i) => i !== 5) }, defaults), /Missing daily/)
  assert.equal(quality(d.bars).gaps, 0)
})
test('numeric CSV and JSON rows agree', () => {
  const csv = [
    'time,open,high,low,close,volume',
    ...d.bars.map((b) => [b.time, b.open, b.high, b.low, b.close, b.volume].join(',')),
  ].join('\n')
  const x = importDataset('a.csv', csv)
  assert.deepEqual(run(x, defaults).equity, a.equity)
  assert.throws(() => run(x, { ...defaults, value: 10 }), /earnings/)
})
test('cash only, invalid parameter guards', () => {
  const x = run(d, { ...defaults, weight: 0 })
  assert.equal(x.metrics.totalReturnPct, 0)
  assert.equal(x.fills.length, 0)
  for (const bad of [{ value: 21 }, { weight: -1 }, { fee: null }, { x: 0 }, { rebalance: 0 }])
    assert.throws(() => validate({ ...defaults, ...bad }))
})
test('nonoverlapping forward blocks, hold benchmark and stress', () => {
  assert.equal(a.windows.length, 3)
  assert.ok(a.windows.every((w, i) => w.through < w.start && (!i || a.windows[i - 1].end === w.through)))
  assert.ok(a.models.curve.every((p) => p.dv01 > 0 && p.shock < 0))
  assert.equal(a.models.bond.price.toFixed(2), '100.00')
  assert.ok(a.fund.finalNavNet < a.fund.finalNavGross)
})
