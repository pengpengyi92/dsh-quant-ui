# DSH Quant IDE v0.2.1

🌐 **Live workbench**: https://dsh-quant-ui.pages.dev

AI-native quantitative research workspace connected to the public DSH Quant catalog.

## v0.2.1 — Database Integration
- Fetches the public JSON export generated from DSH Quant's canonical SQLite schema and seed.
- Synchronizes resource records, module ownership, websites, repositories, API documentation and public links.
- Reads PAAT paper metadata, public contributor PR history and module release status.
- Adds Research Papers, Contributors and Module Releases views.
- Refreshes at startup and every five minutes, with manual Sync.
- Provides a safe read-only SELECT subset over the synchronized catalog snapshot.
- Shows catalog source commit, generation time and fallback state.

The canonical database remains in [pengpengyi92/dsh-quant/database](https://github.com/pengpengyi92/dsh-quant/tree/master/database). A GitHub Action exports `database/catalog.json` from `database/schema.sql` + `database/seed.sql`. The IDE fetches that public snapshot; it does not write to the database. SQL mode is a curated SELECT subset, not a full SQLite engine.

Cron Jobs and Run History remain explicitly demo/unavailable until a verified DSH Runtime scheduler API is connected. No credentials or private PQuant research data are imported.

## Run locally
```sh
npm install
npm run dev
npm run typecheck
npm run build
```

Modules: PDAT Data · PAAT Alpha · PCPT Model & Portfolio · PRT Risk · PET Execution.
