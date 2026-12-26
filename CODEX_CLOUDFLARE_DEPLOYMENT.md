# CODEX — Deploy DSH Quant IDE v0.2.1 to Cloudflare Pages

- **Title:** Production deployment and live-site verification
- **Timestamp:** 2026-12-26
- **Target repository:** `pengpengyi92/dsh-quant-ui`
- **Production branch:** `master`
- **Expected production URL:** https://dsh-quant-ui.pages.dev
- **Expected source commit:** `f635c12385962b04ea2399860dcdac4e9443e438`
- **Current app version:** `0.2.1`
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Package manager:** npm (`package-lock.json` is committed)
- **Runtime:** Vite + React + TypeScript

---

## Mission

The DSH Quant IDE v0.2.1 source code has already been merged into GitHub `master`, and GitHub Actions IDE CI has passed. However, the production URL `https://dsh-quant-ui.pages.dev` was still serving the old UI when checked by the owner.

**Your task is deployment only:** use the already-authorized Cloudflare account/session available in the Codex environment to deploy the existing `master` build to the existing Cloudflare Pages production project, then verify that the public URL serves v0.2.1.

Do not redesign, rewrite or otherwise change the IDE product code unless a concrete deployment/build defect is found.

## 1. Verify the source of truth

1. Open the local checkout and run:
   ```bash
   git status --short
   git branch --show-current
   git rev-parse HEAD
   git log -1 --oneline
   ```
2. Fetch the latest `origin/master` and verify it contains the IDE v0.2.1 merge commit:
   `f635c12385962b04ea2399860dcdac4e9443e438`.
3. If the local checkout is not on the latest master, fetch and fast-forward/reset the deployment workspace to `origin/master`. Do not force-push or rewrite Git history.
4. Confirm these files exist in the checked-out source:
   - `src/ide/IdeShellV021.tsx`
   - `src/ide/catalog-api.ts`
   - `src/ide/catalog.ts`
   - `src/ide/ide.css`
   - `src/App.tsx` imports and renders `IdeShellV021`.
5. Confirm `package.json` version is `0.2.1`.

If the expected commit is not present on master, stop and report the mismatch rather than deploying an older or unrelated branch.

## 2. Build and validate locally

Use the lockfile and the repository's existing scripts:

```bash
npm ci
npm run typecheck
npm run build
```

Acceptance:
- All three commands exit successfully.
- Vite creates the production bundle in `dist/`.
- `dist/index.html` has the DSH Quant IDE title and references built assets under `assets/`.
- The built bundle includes the v0.2.1 IDE UI and catalog-sync code.
- Do not deploy if typecheck or build fails. Diagnose and fix only a genuine release-blocking issue, then rerun all checks.

Do not change `vite.config.ts` base path casually. The current config uses `base: './'`, which is intended to support the Pages project URL. Only alter it if the built asset paths are demonstrably incorrect.

## 3. Inspect the existing Cloudflare Pages project

Use the authenticated Cloudflare Dashboard or Wrangler session already available to Codex.

Expected project:
- Project name: `dsh-quant-ui` (verify the actual project name in Cloudflare before using it).
- Production hostname: `dsh-quant-ui.pages.dev`.
- Production branch: `master`.
- Framework preset: Vite (or None, if the project was configured manually).
- Build command: `npm run build`.
- Build output directory: `dist`.
- Root directory: repository root `/`.
- Build environment: Node.js 20 or a compatible supported version.

Inspect the project's existing Git integration and build settings first.

### If Git integration is configured

- Verify the connected repository is `pengpengyi92/dsh-quant-ui`.
- Verify production branch is `master`.
- Verify the build command and output directory above.
- Trigger a retry/redeploy of the latest production deployment for the correct master commit, or push through the existing Git integration's normal deployment mechanism.
- Do not create a second Pages project.

### If Git integration is not configured or is disconnected

Use the authenticated Wrangler CLI already available in the Codex environment. First verify authentication and the existing project name. Then deploy the already-built `dist/` directory to the existing Pages project:

```bash
npx wrangler whoami
npx wrangler pages project list
npx wrangler pages deploy dist --project-name dsh-quant-ui --branch master
```

Only use the deployment command after confirming that `dsh-quant-ui` is the actual existing project name and the authenticated account is the owner's intended Cloudflare account.

If Wrangler is not authenticated, do not ask the owner to paste API tokens into chat, source files or terminal logs. Use the existing authorized Codex/Cloudflare login flow. If no authorized session exists, stop and report the exact sign-in step required.

Do not create a new project, change DNS, add a custom domain, alter access policies, or expose credentials.

## 4. Verify the actual production deployment

A successful build or upload is not enough. Verify the live site.

1. Open the Cloudflare deployment record and confirm:
   - Environment is Production.
   - Deployment is associated with the intended master commit or the manually uploaded v0.2.1 build.
   - Deployment status is Success.
   - Production URL is `https://dsh-quant-ui.pages.dev`.
2. Request the production URL with a cache-busting query parameter and inspect the returned HTML/assets. Use the browser/Cloudflare preview available to Codex.
3. Hard-refresh the public site and verify:
   - Page title is `DSH Quant IDE — Quantitative Research Workspace`.
   - IDE branding and v0.2.1 version are visible.
   - Five module navigation entries appear: PDAT, PAAT, PCPT, PRT, PET.
   - Database Explorer, SQL Workspace, Research Papers, Contributors and Module Releases navigation appear.
   - Charts & Reports still opens the existing chart workbench.
   - The app loads without uncaught browser console errors.
4. Verify catalog sync:
   - The IDE requests `https://raw.githubusercontent.com/pengpengyi92/dsh-quant/master/database/catalog.json`.
   - If the request succeeds, the UI shows `LIVE DSH CATALOG` and resource/contribution counts from the returned snapshot.
   - If the request fails, the UI must honestly show the fallback state; do not report the catalog as live.
5. Verify Cron Jobs and Run History remain clearly labelled Demo/Unavailable until a real DSH Runtime scheduler API is connected. Do not represent sample rows as real scheduled jobs.

If HTML is updated but the browser still shows stale assets, inspect Cloudflare cache/deployment routing and invalidate only the relevant cache using the authorized dashboard controls. Do not make broad DNS or zone changes.

## 5. Rollback

If the new deployment is broken:
- Roll back to the previous known-good Cloudflare Pages deployment using the Cloudflare deployment controls.
- Do not revert or rewrite the GitHub master branch unless a source-code defect is independently established.
- Record the failed deployment ID, error and rollback deployment ID.

## 6. Completion report

Return a concise report containing:

- Verified source commit SHA.
- Cloudflare Pages project name.
- Deployment ID and deployment status.
- Production URL.
- Build/typecheck results.
- Live-site verification results for the five modules and Database Explorer.
- Whether catalog JSON sync is live or fallback.
- Any browser console/network errors.
- Whether cache invalidation or rollback was required.

**Success definition:** the public URL `https://dsh-quant-ui.pages.dev` serves the v0.2.1 production build from the intended Cloudflare Pages project, and the live browser visibly renders the new five-module IDE rather than the old interface.

---

## Important product boundaries

- This task deploys existing code; it does not authorize feature scope expansion.
- The public catalog is a JSON export generated from DSH Quant's canonical SQLite schema/seed. It is not a remote SQL server.
- SQL Workspace currently implements a curated read-only SELECT subset over the synchronized JSON snapshot, not a full SQLite engine.
- Cron/History is demonstration/unavailable until a verified DSH Runtime scheduler connector exists.
- Never import or expose PQuant Research databases, private datasets, credentials or personal information.
