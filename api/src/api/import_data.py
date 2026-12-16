import argparse
import csv
import sys
from collections.abc import Iterable, Iterator, Mapping
from pathlib import Path

import psycopg

from api.database import connect_database, initialize_database


DATA_DIRECTORY = Path(__file__).resolve().parents[3] / "ai_model" / "data" / "raw"
RESUME_CSV = DATA_DIRECTORY / "Resume.csv"
JOB_CSV = DATA_DIRECTORY / "job_descriptions.csv"
BATCH_SIZE = 500
REQUIRED_COLUMNS = {
    "resumes": {"Resume_str", "Resume_html", "Category"},
    "jobs": {"Job Title", "Qualifications", "Job Description", "skills", "Responsibilities"},
}


def _validate_headers(reader: csv.DictReader[str], dataset: str) -> None:
    columns = set(reader.fieldnames or [])
    missing = REQUIRED_COLUMNS[dataset] - columns
    if missing:
        raise ValueError(
            f"{dataset} CSV is missing required columns: {', '.join(sorted(missing))}"
        )


def _value(row: Mapping[str, str | None], key: str) -> str:
    return row.get(key) or ""


def _insert_batches(
    connection: psycopg.Connection,
    table: str,
    columns: tuple[str, ...],
    rows: Iterable[tuple[str, ...]],
) -> int:
    placeholders = ", ".join(["%s"] * len(columns))
    column_names = ", ".join(columns)
    statement = f"INSERT INTO {table} ({column_names}) VALUES ({placeholders})"
    count = 0
    batch = []
    with connection.cursor() as cursor:
        for row in rows:
            batch.append(row)
            if len(batch) == BATCH_SIZE:
                cursor.executemany(statement, batch)
                count += len(batch)
                batch.clear()
        if batch:
            cursor.executemany(statement, batch)
            count += len(batch)
    return count


def _resume_rows(path: Path, limit: int | None) -> Iterator[tuple[str, str, str]]:
    with path.open("r", encoding="utf-8-sig", errors="replace", newline="") as source:
        reader = csv.DictReader(source)
        _validate_headers(reader, "resumes")
        seen_texts: set[str] = set()
        for index, row in enumerate(reader):
            if limit is not None and index >= limit:
                break
            text = _value(row, "Resume_str").strip()
            normalized_text = " ".join(text.split()).casefold()
            if not normalized_text or normalized_text in seen_texts:
                continue
            seen_texts.add(normalized_text)
            yield (
                _value(row, "Category").strip(),
                text,
                _value(row, "Resume_html").strip(),
            )


def _job_rows(path: Path, limit: int | None) -> Iterator[tuple[str, ...]]:
    with path.open("r", encoding="utf-8-sig", errors="replace", newline="") as source:
        reader = csv.DictReader(source)
        _validate_headers(reader, "jobs")
        for index, row in enumerate(reader):
            if limit is not None and index >= limit:
                break
            yield (
                _value(row, "Job Title").strip(),
                _value(row, "Qualifications").strip(),
                _value(row, "Job Description").strip(),
                _value(row, "skills").strip(),
                _value(row, "Responsibilities").strip(),
            )


def import_datasets(
    resume_path: Path = RESUME_CSV,
    job_path: Path = JOB_CSV,
    resume_limit: int | None = None,
    job_limit: int | None = 5000,
) -> tuple[int, int]:
    csv.field_size_limit(sys.maxsize)
    for path in (resume_path, job_path):
        if not path.is_file():
            raise FileNotFoundError(f"Dataset file not found: {path}")

    initialize_database()
    with connect_database() as connection:
        connection.execute("TRUNCATE TABLE jobs, resumes RESTART IDENTITY")
        resume_count = _insert_batches(
            connection,
            "resumes",
            ("category", "resume_text", "resume_html"),
            _resume_rows(resume_path, resume_limit),
        )
        job_count = _insert_batches(
            connection,
            "jobs",
            ("title", "qualifications", "description", "skills", "responsibilities"),
            _job_rows(job_path, job_limit),
        )
    return resume_count, job_count


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Import resume and job CSV data into the local PostgreSQL database."
    )
    parser.add_argument(
        "--resume-limit",
        type=int,
        help="Maximum number of resumes to import (default: all).",
    )
    parser.add_argument(
        "--job-limit",
        type=int,
        default=5000,
        help="Maximum number of jobs to import (default: 5000; use 0 for all).",
    )
    args = parser.parse_args()
    csv.field_size_limit(sys.maxsize)
    resume_limit = args.resume_limit
    job_limit = args.job_limit or None
    if resume_limit is not None and resume_limit < 1:
        parser.error("--resume-limit must be greater than zero")
    if args.job_limit < 0:
        parser.error("--job-limit cannot be negative")

    resume_count, job_count = import_datasets(
        resume_limit=resume_limit,
        job_limit=job_limit,
    )
    print(f"Imported {resume_count:,} resumes and {job_count:,} jobs.")


if __name__ == "__main__":
    main()
