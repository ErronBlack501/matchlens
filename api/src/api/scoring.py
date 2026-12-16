import json

import numpy as np
import pandas as pd

STRONG_MIN_PERCENTILE = 67
MODERATE_MIN_PERCENTILE = 33


class ReferenceDistributions:
    """Sorted training-pair values, used to turn raw scores into percentiles."""

    def __init__(self, path):
        with open(path, encoding="utf-8") as f:
            raw = json.load(f)
        self._sorted = {k: np.asarray(v, dtype=float) for k, v in raw.items()}

    def percentile(self, name, value):
        """Share (0-100) of reference values lower than or equal to `value` (mid-rank on ties)."""
        if value is None or pd.isna(value):
            return None
        arr = self._sorted[name]
        left = np.searchsorted(arr, value, side="left")
        right = np.searchsorted(arr, value, side="right")
        return float((left + right) / 2 / len(arr) * 100)


def label_from_percentile(p):
    if p is None:
        return None
    if p >= STRONG_MIN_PERCENTILE:
        return "Strong"
    if p >= MODERATE_MIN_PERCENTILE:
        return "Moderate"
    return "Weak"


def build_response_payload(row, distributions, warnings):
    def sub(feature):
        value = row[feature]
        value = None if pd.isna(value) else float(value)
        pct = distributions.percentile(feature, value)
        return {
            "value": None if value is None else round(value, 4),
            "percentile": None if pct is None else round(pct, 1),
            "label": label_from_percentile(pct),
        }

    ranking = float(row["ranking_score"])
    pct = distributions.percentile("ranking_score", ranking)
    return {
        "matched_score": round(float(np.clip(row["matched_score"], 0, 1)), 4),
        "ranking_score": round(ranking, 6),
        "percentile": round(pct, 1),
        "label": label_from_percentile(pct),
        "breakdown": {
            "semantic_match": sub("semantic_similarity"),
            "skills_match": sub("skills_soft_coverage"),
            "education_match": sub("education_similarity"),
        },
        "warnings": warnings,
    }