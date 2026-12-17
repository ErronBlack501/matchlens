# AI Project — MatchLens v2

MatchLens v2 is this project's resume-to-job matching and ranking model. It uses machine learning and natural-language features to estimate how well a candidate's resume matches a job posting, returning a score between 0 and 1. The score is intended to support candidate search and prioritization; it is not a hiring decision.

The repository contains a scikit-learn model package and a FastAPI service. The API accepts structured resume and job-posting information and returns a predicted match score, along with warnings when input information is incomplete or the job title is unfamiliar.

## Architecture

```text
AI_project/
├── ai_model/              # ML model package
│   ├── pyproject.toml
│   └── src/ai_model/
├── api/                   # FastAPI HTTP API
│   ├── pyproject.toml
│   └── src/api/
├── frontend/
│   └── resume-to-job-matching-playtest/ # React data explorer
├── docker-compose.yml     # Local PostgreSQL service
└── README.md
```

### Components

- **`ai_model`**: Development and training package for MatchLens v2. The model estimates resume/job compatibility from semantic text similarity, education similarity, and soft skills coverage; job titles do not affect its score.
- **`api`**: FastAPI inference service for MatchLens v2. Its `POST /predict` endpoint returns a match score from 0 to 1; `/health` reports service and model status.
- **`frontend`**: Resume Match Lab, a React application for exploring records, testing MatchLens v2, and inspecting its matching evidence. It uses TanStack Router, Tailwind, shadcn/ui, TanStack Query, and an API client generated from FastAPI's OpenAPI schema.
- **`docker-compose.yml`**: Starts a local PostgreSQL database with a persistent Docker volume.

## Prerequisites

- Python `3.14` or a version compatible with both `pyproject.toml` files.
- [uv](https://docs.astral.sh/uv/) to manage Python environments and dependencies.
- Docker and Docker Compose for the local PostgreSQL database.

## Installation

Each component has its own virtual environment and dependency file. From the repository root:

```powershell
cd ai_model
uv sync

cd ..\api
uv sync
```

On macOS or Linux, use `cd ../api` instead of `cd ..\api`.

## Run the frontend and API

From the repository root, start PostgreSQL:

```powershell
docker compose up -d postgres
```

In a second terminal, import the datasets and start the API from the `api` directory:

```powershell
cd api
uv run python -m api.import_data
uv run python -m api
```

In a third terminal from the repository root, start the React frontend:

```powershell
cd frontend\resume-to-job-matching-playtest
pnpm install
pnpm generate:api
pnpm dev
```

The React data explorer is available at <http://127.0.0.1:3000>. It shows CVs
and job postings in paginated cards, opens full record details, and lets you
compare a selected pair. CV cards are balanced across categories; duplicate
resume text is removed during import. The earlier server-rendered page remains
available at <http://127.0.0.1:8000/selection>. Swagger is at
<http://127.0.0.1:8000/docs>; health check: <http://127.0.0.1:8000/health>.

By default, the importer loads all resumes and the first 5,000 jobs. It stores
the raw resume text and its HTML rendering for the details view; contact columns
are omitted. Use
`uv run python -m api.import_data --job-limit 0` to import every job posting, or
`--resume-limit N` to cap the number of CVs. The 1.74 GB jobs CSV can take
significantly longer to import in full. Database files persist in the
`postgres_data` Docker volume.

## Run the Model Package

From the `ai_model` directory:

```powershell
uv run ai-model
```

The package contains the model feature engineering and evaluation code. The trained inference pipeline is loaded by the API from `api/model/full_pipeline_v2.pkl`.

## Testing and Quality

The API tests and frontend checks can be run with:

```powershell
cd api
uv run --with pytest pytest

cd ..\frontend\resume-to-job-matching-playtest
pnpm check
pnpm build
```

To test the API manually:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/health
```

GitHub Actions runs the API tests, frontend lint, and frontend production build
on pushes and pull requests targeting `master`. The workflow can also be
started manually from the Actions tab.

## Development

The `ai_model` package development dependencies include JupyterLab:

```powershell
cd ai_model
uv run jupyter lab
```

The API dependencies include Uvicorn with its standard extras for the development server.

## Datasets

The raw CSV datasets and their original sources are:

- `ai_model/data/raw/resume_data_for_ranking.csv` — [Resume Data for Ranking](https://www.kaggle.com/datasets/thejohnwick001/resume-data-for-ranking); managed with DVC.
- `ai_model/data/raw/Resume.csv` — [Resume Dataset](https://www.kaggle.com/datasets/snehaanbhawal/resume-dataset); currently tracked by Git.
- `ai_model/data/raw/job_descriptions.csv` — [Job Description Dataset](https://www.kaggle.com/datasets/ravindrasinghrana/job-description-dataset); currently tracked by Git.

The `Resume.csv` and `job_descriptions.csv` names are listed in `ai_model/data/raw/.gitignore`, but Git continues tracking them until they are explicitly removed from the index. To retrieve the DVC-managed dataset in a fresh checkout, configure access to the project's DVC remote and run `dvc pull` from the `ai_model` directory.

## Contributing

1. Create or activate the relevant component environment with `uv sync`.
2. Modify the code in the corresponding `src/` directory.
3. Verify that the component starts and that the API `/health` endpoint works.
4. Add the required tests or documentation for each new feature.
5. Keep dependencies in the component that uses them.

## License

No license is currently declared in the repository.
