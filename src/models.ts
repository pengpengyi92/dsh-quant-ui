import { bondAnalytics } from './core/dsh-risk/bond.ts'
import { optionAnalytics } from './core/dsh-risk/options.ts'

/** Independent synthetic factors, not a hedge ratio or a calibrated yield surface. */
export function scenarios(ratePct: number, shockBp: number) {
  const r = ratePct / 100,
    shift = shockBp / 10000
  const bond = bondAnalytics({ couponRate: 0.04, ytm: r, periodsToMaturity: 5, paymentsPerYear: 1 })
  const call = optionAnalytics({
    spot: 100,
    strike: 100,
    timeToMaturity: 0.5,
    riskFreeRate: r,
    volatility: 0.2,
    type: 'call',
  })
  const curve = [-0.004, -0.002, -0.001, 0, 0.001].map((spread, i) => {
    const rate = r + spread,
      t = i + 1,
      flow = t === 5 ? 104 : 4
    const pv = (bump: number) => flow / (1 + rate + bump) ** t
    return { t, rate, pv: pv(0), dv01: pv(0) - pv(0.0001), shock: pv(shift) - pv(0) }
  })
  const macro = [0, shift, -shift].map((s) => ({
    bp: s * 10000,
    spot: 1.08,
    forward: (1.08 * (1 + r + s)) / 1.025,
    gold: 2100 * (1 - 5 * s),
    silver: 26 * (1 - 7 * s),
  }))
  return { bond, curve, macro, call }
}
