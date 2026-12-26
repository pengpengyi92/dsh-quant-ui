# DSH Quant IDE

A browser workspace for [DSH Quant](https://github.com/pengpengyi92/dsh-quant). This branch implements the v0.2.0 local SQLite workflow. The [published site](https://dsh-quant-ui.pages.dev) may run another revision.

## Start the IDE

Use Node 24 and npm. From this checkout run the following commands.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. The dashboard loads [sample chart JSON](public/sample.json) automatically. The database starts at **Catalog not loaded**. Choose a source explicitly.

- **Try demo** opens a temporary SQLite database containing a public resource snapshot and examples. Search for `tushare` or `c3ref` and press Enter. In SQL Editor try `SELECT * FROM resources ORDER BY name` to query just the original public snapshot.
- **Import SQLite** opens an uncompressed DSH Quant catalog up to 32 MiB. In a separate clean checkout of the [plugin](https://github.com/pengpengyi92/dsh-quant/tree/master/database), install the sqlite3 CLI and run `sh database/build.sh` or `.\database\build.ps1` from the plugin root. The upstream script recreates `database/dsh_quant_catalog.sqlite`. Alternatively, unpack the upstream `dsh-quant-catalog-sqlite` workflow artifact. Select the generated SQLite file in the IDE.

Only open trusted public DSH catalogs. Keep private PQuant Research data and credentials separate. The IDE does not upload databases or send SQL to a server. Replacing or disconnecting a catalog clears its worker, results, snippets and history. Reload to clear activity. Only the theme and last module are stored on this device.

## Explore

| Workspace | Actions |
| --- | --- |
| Dashboard | View chart data, source counts, recent activity and demo history. The tool count comes from a pinned plugin manifest. |
| Modules | Browse PDAT Data, PAAT Alpha, PCPT Model & Portfolio, PRT Risk and PET Execution. Filters use explicit module links. Unassigned resources remain in the full catalog. |
| Data Explorer | Browse tables and views. Inspect types, keys and indexes. Search names or URLs, filter by module and click column names to sort. Select a row for links, evidence, licenses and verification status. |
| Research Papers, Contributors, Module Releases | Open the corresponding tables or views. Papers link to external records. Projects currently lists catalog resources. |
| SQL Editor | Choose a starter query. Format, edit and run with Ctrl/Cmd+Enter. Save snippets per connection and export the displayed results as CSV or JSON. |
| Charts & Reports | Paste chart JSON and choose Load JSON, or select a file. Inspect candlesticks, overlays, B/S markers, equity, gross vs net NAV, simulated fund metrics and optional factors. Click the workbench title three times to see the whale. |
| Cron Jobs and Run History | Inspect example schedules, logs and a sample report. **Runtime connector unavailable.** The browser does not run jobs. Agent Mode is disabled. |

Use Ctrl/Cmd+K to focus search. On mobile, open the menu, scroll the tabs and expand Activity at the bottom.

## Query example

```sql
SELECT module_key, display_name, link_type, url
FROM v_module_catalog_links
WHERE module_key = 'PDAT'
ORDER BY display_name, link_type;
```

Run one read-only SELECT or WITH … SELECT at a time. Older catalogs may lack starter views. The grid shows up to 500 rows. Use LIMIT/OFFSET for larger results. After a five-second timeout, reopen the source. JSON stores ordered `columns` and `rows` arrays and a truncation flag. CSV escapes spreadsheet formula prefixes. BLOBs appear as size labels.

## Build and verify

```sh
npx playwright install chromium
npm test
npm run preview
```

`npm test` runs TypeScript, unit tests, the production build and Chromium component tests. Set `DSH_CHROMIUM` to an existing Chromium executable to use it instead. Set `DSH_TEST_CATALOG` to the absolute path of the upstream reference SQLite file for the optional integration test. That test expects the reference records including TuShare and all four starter views.

`npm run build` produces a static `dist/` directory. Serve the complete directory over HTTP(S) with WASM MIME support. The relative Vite base supports subdirectory deployments. The chart format follows the plugin's `demos/gen-ui-demo-data.ts`.

See the [design decision](docs/adr-001.md), [verification report](docs/verification.md) and [changelog](CHANGELOG.md).
