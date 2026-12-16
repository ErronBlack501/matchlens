import sys
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal

sys.path.insert(0, str(Path(__file__).resolve().parent))

import joblib
import numpy as np
import pandas as pd
import psycopg
from fastapi import FastAPI, HTTPException, Query, Request
from pydantic import BaseModel, ConfigDict

from custom_transformers_v2 import CalibratedRankPipeline
from api.schemas import (
    JobDetail,
    JobPage,
    MatchRequest,
    MatchResponse,
    ResumeDetail,
    ResumePage,
)
from api.database import connect_database, initialize_database
from api.resume_parser import build_resume_model_fields, split_job_skills
from api.scoring import ReferenceDistributions, build_response_payload
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates


class HealthResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    status: str
    model_loaded: bool


PIPELINE_PATH = Path(__file__).resolve().parents[2] / "model" / "full_pipeline_v2.pkl"
DISTRIBUTIONS_PATH = Path(__file__).resolve().parents[2] / "model" / "v2_score_distributions.json"
TEMPLATES = Jinja2Templates(directory=str(Path(__file__).resolve().parent / "templates"))


class EvaluationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    resume_id: int
    job_id: int


def score_request(
    payload: MatchRequest,
    pipeline: CalibratedRankPipeline,
    distributions: ReferenceDistributions,
) -> MatchResponse:
    warnings = []

    resume_has_info = any(
        (
            payload.career_objective,
            payload.skills,
            payload.degree_names,
            payload.major_field_of_studies,
        )
    )
    if not resume_has_info:
        warnings.append("No resume information provided — the score may be unreliable.")
    job_has_info = any(
        (
            payload.skills_required,
            payload.responsibilities_1,
            payload.educationaL_requirements,
        )
    )
    if not job_has_info:
        warnings.append("No job information provided — the score may be unreliable.")

    row = {
        "career_objective": payload.career_objective if payload.career_objective else np.nan,
        "skills": str(payload.skills) if payload.skills else np.nan,
        "skills_required": payload.skills_required if payload.skills_required else np.nan,
        "educationaL_requirements": (
            payload.educationaL_requirements
            if payload.educationaL_requirements
            else np.nan
        ),
        "responsibilities.1": (
            payload.responsibilities_1 if payload.responsibilities_1 else np.nan
        ),
        "degree_names": str(payload.degree_names) if payload.degree_names else np.nan,
        "major_field_of_studies": (
            str(payload.major_field_of_studies) if payload.major_field_of_studies else np.nan
        ),
    }
    df = pd.DataFrame([row])

    detailed = pipeline.predict_detailed(df).iloc[0]

    if pd.isna(detailed["skills_soft_coverage"]):
        warnings.append("Skills match not evaluated: candidate skills or required skills are missing.")
    if pd.isna(detailed["education_similarity"]):
        warnings.append("Education match not evaluated: candidate education or job education requirements are missing.")

    skill_matches = pipeline.feature_builder.explain_skill_matches(
        row["skills"],
        row["skills_required"],
    )
    return MatchResponse(
        **build_response_payload(detailed, distributions, warnings),
        candidate_skills=payload.skills or [],
        candidate_education=" ".join(
            value
            for value in (
                " ".join(payload.degree_names or []),
                " ".join(payload.major_field_of_studies or []),
            )
            if value
        )
        or None,
        skill_matches=skill_matches,
    )


def create_app() -> FastAPI:
    state = {"pipeline": None, "distributions": None}

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        pipeline = joblib.load(PIPELINE_PATH)
        if not isinstance(pipeline, CalibratedRankPipeline):
            raise TypeError(
                f"Expected a v2 CalibratedRankPipeline at {PIPELINE_PATH}, "
                f"got {type(pipeline).__name__}."
            )
        initialize_database()
        state["pipeline"] = pipeline
        state["distributions"] = ReferenceDistributions(DISTRIBUTIONS_PATH)
        yield
        state["pipeline"] = None
        state["distributions"] = None

    application = FastAPI(
        title="MatchLens v2 API",
        description=(
            "MatchLens v2 compares resume and job-posting content using semantic "
            "similarity, skills coverage, and education similarity. Use "
            "`ranking_score` to rank candidates; `matched_score` is a calibrated "
            "display value, not a probability or hiring decision. Job titles do "
            "not contribute to the score."
        ),
        version="0.1.0",
        docs_url="/docs",
        redoc_url=None,
        lifespan=lifespan,
    )

    @application.get(
        "/health",
        response_model=HealthResponse,
        summary="Check MatchLens v2 API status",
    )
    async def health() -> HealthResponse:
        return HealthResponse(status="ok", model_loaded=state["pipeline"] is not None)

    @application.get("/", response_class=HTMLResponse)
    @application.get("/selection", response_class=HTMLResponse)
    async def selection_page(request: Request) -> HTMLResponse:
        try:
            initialize_database()
            with connect_database() as connection:
                resume_count = connection.execute(
                    "SELECT COUNT(*) AS count FROM resumes"
                ).fetchone()["count"]
                job_count = connection.execute(
                    "SELECT COUNT(*) AS count FROM jobs"
                ).fetchone()["count"]
        except psycopg.Error as error:
            raise HTTPException(
                status_code=503,
                detail="PostgreSQL is unavailable. Start it with `docker compose up -d postgres`.",
            ) from error
        return TEMPLATES.TemplateResponse(
            request=request,
            name="selection.html",
            context={
                "resume_count": resume_count,
                "job_count": job_count,
                "model_loaded": state["pipeline"] is not None,
            },
        )

    @application.get("/api/resumes")
    async def search_resumes(q: str = ""):
        pattern = f"%{q.strip()}%"
        try:
            with connect_database() as connection:
                rows = connection.execute(
                    """
                    SELECT id, category
                    FROM resumes
                    WHERE (%s = '' OR category ILIKE %s OR resume_text ILIKE %s)
                    ORDER BY id
                    LIMIT 40
                    """,
                    (q.strip(), pattern, pattern),
                ).fetchall()
        except psycopg.Error as error:
            raise HTTPException(status_code=503, detail="PostgreSQL is unavailable.") from error
        return rows

    @application.get("/api/jobs")
    async def search_jobs(q: str = ""):
        pattern = f"%{q.strip()}%"
        try:
            with connect_database() as connection:
                rows = connection.execute(
                    """
                    SELECT id, title
                    FROM jobs
                    WHERE (%s = '' OR title ILIKE %s OR skills ILIKE %s)
                    ORDER BY id
                    LIMIT 40
                    """,
                    (q.strip(), pattern, pattern),
                ).fetchall()
        except psycopg.Error as error:
            raise HTTPException(status_code=503, detail="PostgreSQL is unavailable.") from error
        return rows

    @application.get("/api/library/resumes", response_model=ResumePage)
    async def list_library_resumes(
        q: str = "",
        category: str | None = None,
        page: int = Query(default=1, ge=1),
        page_size: int = Query(default=12, ge=1, le=48),
        sort_by: Literal["id", "category"] = "id",
        sort_order: Literal["asc", "desc"] = "asc",
    ):
        query = q.strip()
        pattern = f"%{query}%"
        offset = (page - 1) * page_size
        category_filter = category or ""
        direction = sort_order.upper()
        ordering = (
            f"category {direction}, id {direction}"
            if sort_by == "category"
            else f"id {direction}"
        )
        try:
            with connect_database() as connection:
                total = connection.execute(
                    """
                    SELECT COUNT(*) AS count
                    FROM resumes
                    WHERE (%s = '' OR category ILIKE %s OR resume_text ILIKE %s)
                        AND (%s = '' OR category = %s)
                    """,
                    (query, pattern, pattern, category_filter, category_filter),
                ).fetchone()["count"]
                rows = connection.execute(
                    f"""
                    SELECT id, category, LEFT(resume_text, 280) AS excerpt
                    FROM resumes
                    WHERE (%s = '' OR category ILIKE %s OR resume_text ILIKE %s)
                        AND (%s = '' OR category = %s)
                    ORDER BY {ordering}
                    LIMIT %s OFFSET %s
                    """,
                    (
                        query,
                        pattern,
                        pattern,
                        category_filter,
                        category_filter,
                        page_size,
                        offset,
                    ),
                ).fetchall()
                categories = [
                    row["category"]
                    for row in connection.execute(
                        "SELECT DISTINCT category FROM resumes ORDER BY category"
                    ).fetchall()
                ]
        except psycopg.Error as error:
            raise HTTPException(status_code=503, detail="PostgreSQL is unavailable.") from error
        return {
            "items": rows,
            "page": page,
            "page_size": page_size,
            "total": total,
            "categories": categories,
        }

    @application.get("/api/library/resumes/{resume_id}", response_model=ResumeDetail)
    async def get_library_resume(resume_id: int):
        try:
            with connect_database() as connection:
                resume = connection.execute(
                    """
                    WITH resume_target AS (
                        SELECT id, category, resume_text, resume_html
                        FROM resumes
                        WHERE id = %s
                    )
                    SELECT resume_target.id, resume_target.category,
                        resume_target.resume_text, resume_target.resume_html,
                        (
                            SELECT previous_resume.id
                            FROM resumes AS previous_resume
                            WHERE previous_resume.id < resume_target.id
                            ORDER BY previous_resume.id DESC
                            LIMIT 1
                        ) AS previous_id,
                        (
                            SELECT next_resume.id
                            FROM resumes AS next_resume
                            WHERE next_resume.id > resume_target.id
                            ORDER BY next_resume.id
                            LIMIT 1
                        ) AS next_id
                    FROM resume_target
                    """,
                    (resume_id,),
                ).fetchone()
        except psycopg.Error as error:
            raise HTTPException(status_code=503, detail="PostgreSQL is unavailable.") from error
        if resume is None:
            raise HTTPException(status_code=404, detail="Resume was not found.")
        return resume

    @application.get("/api/library/jobs", response_model=JobPage)
    async def list_library_jobs(
        q: str = "",
        page: int = Query(default=1, ge=1),
        page_size: int = Query(default=12, ge=1, le=48),
        sort_by: Literal["id", "title"] = "title",
        sort_order: Literal["asc", "desc"] = "asc",
    ):
        query = q.strip()
        pattern = f"%{query}%"
        offset = (page - 1) * page_size
        direction = sort_order.upper()
        ordering = (
            f"title {direction}, id {direction}"
            if sort_by == "title"
            else f"id {direction}"
        )
        try:
            with connect_database() as connection:
                total = connection.execute(
                    """
                    SELECT COUNT(*) AS count
                    FROM jobs
                    WHERE (%s = '' OR title ILIKE %s OR skills ILIKE %s)
                    """,
                    (query, pattern, pattern),
                ).fetchone()["count"]
                rows = connection.execute(
                    f"""
                    SELECT id, title, LEFT(description, 280) AS excerpt
                    FROM jobs
                    WHERE (%s = '' OR title ILIKE %s OR skills ILIKE %s)
                    ORDER BY {ordering}
                    LIMIT %s OFFSET %s
                    """,
                    (query, pattern, pattern, page_size, offset),
                ).fetchall()
        except psycopg.Error as error:
            raise HTTPException(status_code=503, detail="PostgreSQL is unavailable.") from error
        return {
            "items": rows,
            "page": page,
            "page_size": page_size,
            "total": total,
        }

    @application.get("/api/library/jobs/{job_id}", response_model=JobDetail)
    async def get_library_job(job_id: int):
        try:
            with connect_database() as connection:
                job = connection.execute(
                    """
                    SELECT id, title, qualifications, description, skills, responsibilities
                    FROM jobs
                    WHERE id = %s
                    """,
                    (job_id,),
                ).fetchone()
        except psycopg.Error as error:
            raise HTTPException(status_code=503, detail="PostgreSQL is unavailable.") from error
        if job is None:
            raise HTTPException(status_code=404, detail="Job was not found.")
        return job

    @application.post(
        "/evaluate",
        response_model=MatchResponse,
        summary="Evaluate a resume and job from the library with MatchLens v2",
        description=(
            "Loads the selected resume and job from PostgreSQL, extracts structured "
            "resume skills and education from its HTML, and returns MatchLens v2 "
            "scores with per-skill evidence."
        ),
    )
    def evaluate(payload: EvaluationRequest) -> MatchResponse:
        if state["pipeline"] is None:
            raise HTTPException(status_code=503, detail="The model is not yet loaded.")
        try:
            with connect_database() as connection:
                resume = connection.execute(
                    "SELECT category, resume_text, resume_html FROM resumes WHERE id = %s",
                    (payload.resume_id,),
                ).fetchone()
                job = connection.execute(
                    """
                    SELECT title, qualifications, description, skills, responsibilities
                    FROM jobs WHERE id = %s
                    """,
                    (payload.job_id,),
                ).fetchone()
        except psycopg.Error as error:
            raise HTTPException(status_code=503, detail="PostgreSQL is unavailable.") from error
        if resume is None or job is None:
            raise HTTPException(status_code=404, detail="Selected resume or job was not found.")

        request_payload = MatchRequest(
            **build_resume_model_fields(
                resume["resume_text"],
                resume["resume_html"],
            ),
            job_position_name=job["title"] or None,
            skills_required="\n".join(split_job_skills(job["skills"])) or None,
            educationaL_requirements=job["qualifications"] or None,
            responsibilities_1=" ".join(
                value for value in (job["description"], job["responsibilities"]) if value
            )
            or None,
        )
        return score_request(request_payload, state["pipeline"], state["distributions"])

    @application.post(
        "/predict",
        response_model=MatchResponse,
        summary="Predict a resume/job match with MatchLens v2",
        description=(
            "Scores the supplied structured resume and job content. The response "
            "includes the calibrated display score, continuous ranking score, "
            "feature breakdown, and skill-by-skill evidence."
        ),
    )
    def predict(payload: MatchRequest) -> MatchResponse:
        if state["pipeline"] is None:
            raise HTTPException(status_code=503, detail="The model is not yet loaded.")
        return score_request(payload, state["pipeline"], state["distributions"])

    return application


app = create_app()