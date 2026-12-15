# dsh-quant Research IDE

An offline-first, browser-based research workspace for the [dsh-quant](https://github.com/pengpengyi92/dsh-quant) numerical engine. Methods open, secrets internal.

![Actual synthetic experiment](assets/ide.png)

## Latest News
**0.2.0 candidate · 2026-12-15** — nine workspaces, traceable experiments and validated imports. No live model, brokerage connection or published release. [News](NEWS.md) · [Change log](CHANGELOG.md)

## Quick Start
[Candidate demo](https://research-ide.dsh-quant-ui.pages.dev/) · [Stable site](https://dsh-quant-ui.pages.dev/) · [Mobile screenshot](assets/mobile.png)

Use Node 24 with dependencies provisioned from the committed lockfile. Run from this directory:

```sh
node node_modules/typescript/bin/tsc --noEmit
node --test tests/*.test.mjs
node node_modules/vite/bin/vite.js build
node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 5262
```

## Product Overview
Explore simulated daily markets, test a hypothesis, compare the result against a passive benchmark, and export the evidence. Synthetic BTC/ETH labels denote scenarios, not historical quotations.

## Research IDE
Select a project preset, edit parameters or JSON, then run. The worker is cancellable. Notes stay in memory. Up to 30 summaries (including filenames and hypotheses) persist locally; clear them in Settings. The JSON export includes raw bars. Use only non-sensitive, authorized inputs. Classic charts remain at `?classic=1`.

## Architecture
![Browser components](assets/architecture/ide.svg)

[dsh-quant system](assets/architecture/system.svg) · [Research IDE](assets/architecture/ide.svg) · [Research workflow](assets/architecture/workflow.svg) · [Research tool lifecycle](assets/architecture/agent.svg) · [Experiment lifecycle](assets/architecture/experiment.svg)

## Core Modules
Data Explorer, Alpha, Strategy, Portfolio, Risk, FICC, Execution, Experiments and Reports. Tool selection executes the common pipeline with a selected result. The assistant is rule-based; no LLM traffic.

## Research Workflow
Daily OHLCV → timestamp checks → lagged factor diagnostics → next-open orders → cash reconciliation → risk and fee analysis → Markdown or JSON. [Assumptions and schema](docs/RESEARCH.md).

## Examples and Demos
The default seed 170 loses to buy & hold after costs. Compare a 25-day lookback against 20 on the same data. This is parameter sensitivity, not fresh out-of-sample evidence.

## Documentation
[Review and testing](docs/RESEARCH.md) · [Benchmark](BENCHMARK_CARD.md) · [Earlier workbench](https://github.com/pengpengyi92/dsh-quant-ui/blob/61eb7b3c77a64460121a1452326746a7f9e25dea/README.md).

## Development Roadmap
[Priorities](TODO.md): independently tested host integration, session calendars, multiple assets and reviewed data rights.

## Contributing
Use public or synthetic fixtures. Include a failing case, a test for future data leakage and an explicit scope statement. Never commit API keys or private datasets.

## Acknowledgements
[dsh-quant contributors](src/core/LICENSE) · [TradingView Lightweight Charts](https://www.tradingview.com/) · [Lucide](LICENSE-lucide).

## License
[MIT](LICENSE). Embedded modules and icons retain their notices.
