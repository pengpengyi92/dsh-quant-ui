# DSH Quant IDE v0.2.0 · Implementation and verification

**Date** · 2026-12-26

**Tested implementation** · [62e33459775bf9f2a421878bdf6f905135aa628e](https://github.com/pengpengyi92/dsh-quant-ui/commit/62e33459775bf9f2a421878bdf6f905135aa628e)

## Plan and changed files

| Stage | Files | Outcome |
| --- | --- | --- |
| Inspect | UI 61eb7b3, plugin 16a2e3b, parallel UI shell 7c7e469 | Confirmed the static build, Chart JSON, SQLite schema and tool manifest. Preserved the public snapshot and existing CI. |
| Data and adapters | src/database, src/runtime, src/ide/catalog.ts | Local and demo workers, explicit relationships, metadata queries, limits and scheduler boundary. |
| Shell and charts | src/App.tsx, src/app, src/Workbench.tsx, src/ide.css, src/styles.css, src/main.tsx, index.html | Module pages, explorer, editor, dashboard, runtime examples, theme and responsive workbench. The app shell and CSS supersede the parallel snapshot-only shell. |
| Tooling | package.json, package-lock.json, tsconfig.json, vite.config.ts, .gitignore, tests | Type checking, production build and reproducible unit and browser checks. |
| Documentation | README.md, CHANGELOG.md, docs/adr-001.md, docs/verification.md | Setup, deployment, integration limits and test procedure. |

## Results

Tested on Windows with Node 24.18.0, npm 11.16.0 and Chromium 153. Installed from the lockfile using the local npm cache. Built a scratch SQLite file from the pinned plugin schema and seed. It contained 14 tables, 9 views, 90 catalog items, 193 links and 9 explicit item-to-module associations. Counts in the UI are computed on import.

- TypeScript and production build passed. The existing CI workflow checks these two gates.
- Four unit tests passed. Coverage includes single-statement policy, direct SQLite write denial, broken views, bound filters, resource relationships, output limits and exports.
- Six browser tests passed with the reference file supplied. Coverage includes disconnected and demo states, mobile navigation, theme persistence, runtime details, chart rendering, JSON paste and file input, local import, pagination, SQL errors, exports, timeout recovery and all four starter queries. Tests checked that application requests stayed on the same origin and used GET only.
- Early testing showed that initializing a chart in a hidden pane collapsed the plotted time range. Rendering the chart when visible corrected it. A canvas regression test now checks plotted data in the left half of the workbench.

## Remaining work

Validate other browser engines and large catalogs. A real scheduler needs a verified, authenticated job, run, log and artifact contract. Agent invocation and durable project workspaces are future milestones. Review concurrent changes on the default branch before merging. No production deployment was performed.
