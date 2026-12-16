# Resume Match Lab

Resume Match Lab is the React single-page frontend for browsing imported CVs and
job postings, selecting a pair, and requesting a matching score from the
MatchLens v2 FastAPI model.

## Run locally

From the repository root, start PostgreSQL, then enter `api/` to import the
datasets and run FastAPI:

```powershell
docker compose up -d postgres
cd api
uv run python -m api.import_data
uv run python -m api
```

In another terminal opened at the repository root:

```powershell
cd ai_playtester
pnpm install
pnpm generate:api
pnpm dev
```

Open <http://127.0.0.1:3000>. Vite proxies `/api`, `/evaluate`, `/predict`, and
`/health` to the local FastAPI server. The Hey API client and types are generated from
`http://127.0.0.1:8000/openapi.json`.

## Routes

Routes are defined in `src/routes/`. The Vite plugin generates
`src/routeTree.gen.ts` from those files; `src/router.tsx` creates the router
from the generated tree. Add a route by creating a file in `src/routes/` and
exporting its `Route` with `createFileRoute`.

## Routes

The app uses TanStack Router file-based routing. Route modules live in
`src/routes/`; `pnpm generate-routes` updates the generated route tree.
The `/examples` route runs controlled examples against the live MatchLens v2
API and displays the score breakdown and skill-level evidence.

## Checks

```powershell
pnpm typecheck
pnpm check
pnpm build
```
