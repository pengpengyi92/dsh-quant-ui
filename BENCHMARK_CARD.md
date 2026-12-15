# Can a run be inspected independently?

- Baseline: 0.1.0 imported finished charts; no strategy execution.
- Change: fixed seed 170, 365 UTC days, 100,000 initial cash, 20-day lookback, 80/20 trend/reversal, five-bar cadence, 90% target, 5 bp fee and 3 bp slippage.
- Measure: rerun, compare order dates, reconcile cash and units independently, truncate data at day 198, compare a passive first-close benchmark.
- Result: 44 fills; final strategy 139,016.50 vs passive 142,148.72. Net +39.02% vs +42.15%, maximum drawdown 14.77%. Synthetic only. Ten tests pass.
- Trade-off: no dividends, funding, borrow, liquidity or real publication evidence. Real economic value UNMEASURED.
- Next Action: hold out a separately specified source and calendar before comparing strategies.
