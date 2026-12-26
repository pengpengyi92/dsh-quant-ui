# DSH Quant IDE

🌐 **Live workbench**: https://dsh-quant-ui.pages.dev

**AI-native Quantitative Research Workspace for DeepSeek Harness.**

DSH Quant IDE brings the five DSH Quant modules into one workspace:

- **PDAT** — Data Explorer, public providers and data sources.
- **PAAT** — Alpha research, public papers and factor resources.
- **PCPT** — Model and portfolio research.
- **PRT** — Risk analytics and public risk-library references.
- **PET** — Execution and market-making research.

## v0.2.0 IDE Shell

- Three-area IDE shell with module navigation, global resource search and activity status.
- Resource Explorer with module filters and source detail panels.
- SQL Explorer with a constrained, read-only query subset against a clearly labelled bundled catalog snapshot.
- Cron Jobs and Run History navigation with clearly labelled demonstration fixtures.
- Existing Lightweight Charts workbench, JSON paste/file import and fund simulation remain available under Charts & Reports.
- Light/dark theme and responsive navigation.

## Important connection states

The v0.2.0 web build currently uses a **bundled public catalog snapshot**, not a live SQLite connection. The SQL Explorer supports a constrained read-only SELECT subset over that snapshot; it is not a full SQLite engine. Cron rows are demonstration fixtures because no verified DSH Runtime scheduler adapter is connected. No fake live connection or real background job execution is claimed.

Full local SQLite import/query and verified DSH Runtime integration are subsequent milestones.

## Run locally

```sh
npm install
npm run dev
npm run typecheck
npm run build
```

## Architecture

- Plugin Engine: https://github.com/pengpengyi92/dsh-quant
- Public catalog schema: https://github.com/pengpengyi92/dsh-quant/tree/master/database
- Product specification: https://github.com/pengpengyi92/PQuant/tree/main/IDEA/2026-12-26_DSH_QUANT_IDE_V020

## Privacy and safety

The UI does not bundle private PQuant research data or credentials. SQL snapshot mode is read-only. Imported/private datasets are not uploaded by this application.
