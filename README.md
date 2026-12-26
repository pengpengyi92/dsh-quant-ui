# DSH Quant IDE v0.2.1

🌐 **Live workbench**: https://dsh-quant-ui.pages.dev

AI-native quantitative research workspace connected to the public DSH Quant catalog.

## v0.2.1 — Database Integration

- Automatically fetches the public JSON export generated from DSH Quant's canonical SQLite schema and seed.
- Synchronizes all catalog resources, websites, GitHub repositories, API documentation and module ownership.
- Reads public PAAT research-paper metadata and contributor PR history.
- Adds Research Papers, Contributors and Module Releases views.
- Refreshes catalog data on startup and every five minutes, with a manual Sync action.
- SQL Explorer supports a safe read-only SELECT subset over the synchronized DSH Quant catalog snapshot.
- Clearly identifies source commit, generation time and fallback status.

## Source of truth and connection state

The canonical database remains in [pengpengyi92/dsh-quant/database](https://github.com/pengpengyi92/dsh-quant/tree/master/database). A GitHub Action exports `database/catalog.json` from `database/schema.sql` + `database/seed.sql`; this UI fetches that public JSON snapshot from the DSH Quant master branch. The UI does not write to the database.

If the public export cannot be fetched, the UI falls back to its small bundled sample and labels that state. The SQL workspace is a curated SELECT subset over the synchronized catalog snapshot, not a full SQLite engine.

Cron Jobs and Run History remain explicitly labelled demo/unavailable until a verified DSH Runtime scheduler API is connected.

## Run locally

```sh
npm install
npm run dev
npm run typecheck
npm run build
```

## Modules

PDAT Data · PAAT Alpha · PCPT Model & Portfolio · PRT Risk · PET Execution

## Privacy

No credentials, private datasets or PQuant Research database are imported. Only public catalog metadata is fetched.
