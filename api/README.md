# Resume Ranking API

FastAPI API exposing **MatchLens v2**, the resume/job matching model trained in
`ai_model/`. MatchLens v2 scores resume/job content and does not use
`job_position_name`.

## Installation

```bash
uv sync
```

## Local PostgreSQL

From the repository root, start the local PostgreSQL container:

```powershell
docker compose up -d postgres
```

In another terminal, from the `api` directory, import the complete CV dataset
and the first 5,000 job postings, then start the API:

```powershell
uv run python -m api.import_data
uv run python -m api
```

To populate a Neon database, run the importer from this `api` directory in
the full repository checkout (the CSV files are in the sibling `ai_model`
directory). Set `DATABASE_URL` to the connection string from the Neon console:

```powershell
$secureUrl = Read-Host "Neon connection string" -AsSecureString
$env:DATABASE_URL = [System.Net.NetworkCredential]::new("", $secureUrl).Password
try {
    uv run python -m api.import_data --job-limit 5000
} finally {
    Remove-Item Env:DATABASE_URL
    Remove-Variable secureUrl
}
```

The importer replaces all existing rows in `resumes` and `jobs`. It imports all
resumes and, by default, the first 5,000 jobs. Pass `--job-limit 0` to import
every job instead; the job CSV is about 1.7 GB, so check your Neon storage
limits before doing so. The connection string is read from the environment and
is not saved by the importer.

The API is available at <http://127.0.0.1:8000>. To start the React frontend
from the repository root, open another terminal:

```powershell
cd frontend/resume-to-job-matching-playtest
pnpm install
pnpm generate:api
pnpm dev
```

Open <http://127.0.0.1:3000> to browse CVs and job postings in paginated cards,
inspect full details, select a pair, and calculate its score.
CV pages are balanced across categories, and repeated CV text (ignoring case
and whitespace) is imported only once. The importer can load more or fewer records with
`--job-limit 0` (all jobs) or `--resume-limit N`. It stores the resume
text/category and HTML rendering, plus job title, qualifications, description,
skills, and responsibilities; contact columns are excluded. The resume details
page displays the sanitized HTML in an isolated frame. Reimport the datasets
after upgrading the API to populate HTML for existing database rows. Reimporting
replaces the currently imported resumes and jobs. PostgreSQL data persists in
the `postgres_data` Docker volume.

## Model

The MatchLens v2 inference pipeline is stored in
`model/full_pipeline_v2.pkl`. The first prediction loads
`sentence-transformers/all-MiniLM-L6-v2` (about 90 MB), which is cached locally
afterward.

## Start the server

```bash
uv run python -m api
```

The API starts on `http://localhost:8000`. Interactive documentation: `http://localhost:8000/docs`.

## Endpoints

### `POST /evaluate`
Scores selected database records using the same v2 inference pipeline as `/predict`.
For imported resumes, the API keeps the complete plain text for semantic matching
and uses headings detected in `Resume_html` to supply skills and education
content to the corresponding model features. Job skill phrases are also split
heuristically when the source has flattened them into a single string. The
education section is passed as education text rather than split into separate
degree and major fields. The response includes a per-requirement
`skill_matches` list: each required skill is paired with the closest extracted
candidate skill and the same raw cosine similarity used by the model's soft
skills coverage feature. The result page highlights those candidate skill terms
in the sanitized resume HTML so the evidence can be checked directly.

### `/api/library/resumes` and `/api/library/jobs`
Paginated searches for the data explorer. Both accept `q`, `page`, `page_size`,
`sort_by`, and `sort_order`. Resume searches also accept an exact `category` filter;
`q` searches resume text/category or job title/skills. Resumes sort by `id` or
`category`; jobs sort by `title` or `id`. The response includes `items`, `page`,
`page_size`, and `total`; resume pages also include available `categories`.

`GET /api/library/resumes/{id}` returns the full CV plus `previous_id` and
`next_id`, the adjacent available CV IDs in numeric order. The corresponding
`/api/library/jobs/{id}` route returns full job details.

### `GET /health`
Checks that the API and model are loaded.

### `POST /predict`
Runs MatchLens v2 to predict a resume/job matching score (0 to 1).

**Expected format** (all fields optional, see `src/api/schemas.py` for details):

```json
{
  "career_objective": "Experienced software engineer...",
  "skills": ["Python", "SQL", "Docker"],
  "job_position_name": "Data Engineer",
  "skills_required": "Python\nSQL\nAWS",
  "educationaL_requirements": "Bachelor's degree in CS",
  "responsibilities.1": "Design and maintain data pipelines",
  "degree_names": ["Bachelor of Science"],
  "major_field_of_studies": ["Computer Science"]
}
```

**Response:**

```json
{
  "matched_score": 0.72,
  "warnings": []
}
```

- `job_position_name` is accepted for request compatibility, but does not contribute to the MatchLens v2 score.
- The MatchLens v2 score uses semantic text similarity, education similarity, and soft skills coverage. Send `degree_names` and `major_field_of_studies` to provide candidate education data.
- `warnings` returns non-blocking problems such as missing resume or job information.
- An unrecognized field in the request (wrongly named, for example) returns an explicit 422 error rather than being silently ignored.

## Model details

See the [MatchLens v2 model card](../ai_model/docs/model_card_v2.md) for the training methodology, validation results, and known limitations.

## Frozen versions (must remain synchronized with `ai_model`)

- Python 3.13
- scikit-learn 1.9.0
- pandas 3.0.6
- numpy 2.5.3

Keep scikit-learn and the model's transformer implementation synchronized with `ai_model` to deserialize `full_pipeline_v2.pkl` correctly.
