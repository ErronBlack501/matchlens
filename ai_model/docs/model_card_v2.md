---
license: mit
language:
  - en
base_model: sentence-transformers/all-MiniLM-L6-v2
pipeline_tag: text-ranking
tags:
  - resume-matching
  - job-matching
  - ranking
  - employment
  - scikit-learn
  - sentence-transformers
metrics:
  - spearmanr
library_name: scikit-learn
model-index:
  - name: MatchLens v2
    results:
      - task:
          type: text-ranking
          name: Resume-job ranking
        dataset:
          type: batuhanmtl/job_resume_fit
          name: Job Resume Fit
          split: train
        metrics:
          - type: spearmanr
            name: Spearman vs ai_match_score (overall)
            value: 0.706
          - type: spearmanr
            name: Spearman vs ai_match_score (within category)
            value: 0.55
          - type: spearmanr
            name: Spearman vs skill_string_match_score (overall)
            value: 0.569
          - type: spearmanr
            name: Spearman vs skill_string_match_score (within category)
            value: 0.447
          - type: spearmanr
            name: Spearman vs fuzzy_match_score (overall)
            value: 0.682
          - type: spearmanr
            name: Spearman vs fuzzy_match_score (within category)
            value: 0.532
---

# MatchLens v2

## Summary

- **Name**: MatchLens v2
- **Model**: Ridge Regression (scikit-learn), trained on within-job relative ranks, followed by isotonic calibration to the 0–1 scale
- **Task**: predict a resume/job matching score, usable to rank multiple resumes for the same job posting
- **Version**: v2
- **Date**: 2026-10-02
- **MLflow run**: `ridge_v2_rank_tuned` (`d062f6d762ca486685fa3dbf984c4eac`)
- **License**: MIT
- **Base text encoder**: [`sentence-transformers/all-MiniLM-L6-v2`](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2), used frozen for feature extraction (not fine-tuned)

## Training data

The project's source datasets are:

- [Resume Data for Ranking](https://www.kaggle.com/datasets/thejohnwick001/resume-data-for-ranking)
- [Resume Dataset](https://www.kaggle.com/datasets/snehaanbhawal/resume-dataset)
- [Job Description Dataset](https://www.kaggle.com/datasets/ravindrasinghrana/job-description-dataset)

External validation used
[`batuhanmtl/job_resume_fit`](https://huggingface.co/datasets/batuhanmtl/job_resume_fit),
which contains 2,385 unseen resume/job pairs. The external validation dataset is
not a training dataset.

The MIT license metadata applies to this model repository's code and artifact;
the source datasets remain subject to their own terms.

## Fundamental difference from v1

V1 received `job_position_name` as a one-hot feature. The model could associate
a score with a job title rather than its actual content — confirmed by external
validation, where v1 collapsed to an almost constant prediction (standard
deviation 0.018) when given positions outside its 28 training categories.

V2 has no access to job identity. All its features measure a relationship
between the resume text and the job posting, computed with sentence embeddings
(`sentence-transformers/all-MiniLM-L6-v2`) rather than TF-IDF. This makes it
possible to capture synonyms ("postgres" / "postgresql") that exact word
counting misses.

## Model features

Only 3 features were retained after ablation from 6 initial candidates (see
Known limitations):

| Feature | Calculation |
|---|---|
| `semantic_similarity` | Cosine similarity between the resume text embedding and the job posting embedding |
| `education_similarity` | Cosine similarity between the candidate's education embedding and the job requirements |
| `skills_soft_coverage` | For each required skill, similarity to the candidate's closest skill, averaged |

Tested and excluded features: `skills_coverage`/`skills_jaccard` (exact string
matching, almost always 0), `candidate_experience_years` and `experience_gap`
(correlated at 0.95, no signal after removing redundancy),
`objective_responsibilities_similarity` (correlated at 0.72 with
`semantic_similarity`, an inflated feature), and the candidate-side `has_*`
flags (only one, `has_extra_curricular`, showed a consistent effect, but it
was unrelated to job fit — excluded by design, not for lack of signal).

`job_position_name` is retained as metadata (logs, API warnings) but never
contributes to the score.

## Training target — an important detail

The model is not trained to predict `matched_score` directly, but the
**relative rank** of a resume among resumes evaluated for the same job in the
training dataset. This choice follows an explicit test: trained on the raw
score, Ridge performed worse than a simple average of the 3 features
(Spearman 0.346 vs 0.370); trained on rank, the difference from that average
became non-significant (0.366, p=0.12 in a paired Wilcoxon test). The rank
output is then recalibrated to the 0–1 `matched_score` scale using isotonic
regression, preserving prediction order (original/calibrated Spearman =
0.9966).

## Performance

**Internal — MLflow run `d062f6d762ca486685fa3dbf984c4eac`**
(blocked cross-validation, 5 resume folds × 5 job folds = 25 splits; resumes
and jobs are never simultaneously present in both train and test):

| Metric | Value |
|---|---|
| Best Ridge `alpha` | 100 |
| Within-job Spearman (mean across 25 splits) | 0.367735 ± 0.091811 |
| Baseline: simple average of the 3 features | 0.370 ± 0.093 |
| Baseline: variance explained by job alone | 28.4% |

MLflow logged the following mean within-job Spearman values during alpha
tuning:

| Ridge `alpha` | Mean Spearman |
|---:|---:|
| 0.001 | 0.366240 |
| 0.01 | 0.366240 |
| 0.1 | 0.366259 |
| 1 | 0.366258 |
| 10 | 0.366697 |
| 100 | 0.367735 |

None of the tested models (Ridge, Random Forest, Gradient Boosting)
significantly outperforms a simple combination of the 3 best features on this
dataset. With so few informative signals and about 6,000 training rows per
split, there was no hidden complexity to exploit beyond a well-chosen average.
Ridge on rank is retained despite this tie because it does not require
hand-picking weights and can continue learning if the dataset is expanded.

**External** (`batuhanmtl/job_resume_fit`, 2,385 unseen resume/job pairs, 3
independent scoring methods):

| | v1 | v2 |
|---|---|---|
| Prediction standard deviation | 0.018 | 0.088 |
| Correlation with `ai_match_score` (LLM judgment) | ~0.02–0.10 | 0.706 (overall) / 0.550 (within category) |
| Correlation with `skill_string_match_score` | ~0.02–0.10 | 0.569 / 0.447 |
| Correlation with `fuzzy_match_score` | ~0.02–0.10 | 0.682 / 0.532 |

This is the main evidence that v2 generalizes: it remains discriminative and
relevant for resumes and jobs entirely outside its training data, where v1
collapsed.

## Known limitations

**Disagreement with the training dataset itself.** On a sample of 500 rows from
the original dataset, the mean absolute difference between the calibrated
score and `matched_score` is 0.121, with 6.2% of rows differing by more than
0.3. One case examined in detail (a resume with game theory and cryptography
skills, scored 0.917 for a Senior iOS Engineer position) shows a disagreement
consistent with the features (`semantic_similarity` = 0.063,
`skills_soft_coverage` = 0.143 — a very poor match according to the text):
the model evaluates the content correctly, while the original score seems
unreliable in this case. As noted in the EDA, the exact formula behind
`matched_score` has never been fully identified.

**Compressed calibrated scores.** The calibrated score's standard deviation
(0.051) is significantly lower than that of the original `matched_score`
(~0.17). The rank model captures the order of candidates for a given job, but
not the absolute magnitude of the differences between them. As a direct
consequence, fixed thresholds (such as "Strong if score ≥ 0.7") would not make
sense for this distribution — the user-facing display (step 11) should use
percentiles relative to the training distribution, not absolute cutoffs.

**`education_similarity` depends on education text being present.** It is
missing in some external sources (e.g., `batuhanmtl`, which provides no
education text). This is handled natively by the imputer, but reduces the
model to 2 effective features in that case.

**Only one embedding model was tested** (`all-MiniLM-L6-v2`, lightweight and
fast on CPU). A larger model might improve `semantic_similarity`; this was
not tested due to project time/compute budget.

**Generalization verified on only one external dataset.** `batuhanmtl` covers
23 broad categories; performance on very specific job titles or
unrepresented sectors (healthcare, law, etc.) remains to be verified.

## Loading the model

After downloading `model/full_pipeline_v2.pkl` and
`src/custom_transformers_v2.py` from this repository:

```python
import sys
sys.path.insert(0, "src")
import joblib

pipeline = joblib.load("model/full_pipeline_v2.pkl")
score = pipeline.predict(raw_dataframe)  # array of floats between 0 and 1
```

`src/custom_transformers_v2.py` must be present and importable before loading
the pickle. The first call to `.predict()` downloads
`sentence-transformers/all-MiniLM-L6-v2` (about 90 MB); it is cached locally
afterward. Only load pickle files from sources you trust, because deserializing
an untrusted pickle can execute code.

## Key dependencies

- scikit-learn 1.9.0
- sentence-transformers (see `pyproject.toml` for the exact pinned version)
- pandas, numpy, scipy

**Proximity to the posting's wording is rewarded.** `semantic_similarity` compares the whole resume text with the whole job text. A resume that echoes the posting scores higher than a stronger resume that lists extra skills absent from the posting (checked on a synthetic pair: 0.904 vs 0.734, with an identical skills coverage of 1.0). As a consequence, `skills_match` saturates at 1.0 once all required skills are covered, and a resume copying the posting would be expected to score near the top (not tested).