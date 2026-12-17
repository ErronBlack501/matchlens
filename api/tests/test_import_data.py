import csv
import ast
import tempfile
import unittest
from pathlib import Path

import pandas as pd

from api import app, score_request
from api.import_data import _job_rows, _resume_rows
from api.resume_parser import (
    build_resume_model_fields,
    extract_resume_sections,
    split_job_skills,
)
from api.schemas import MatchRequest


class ImportDataTests(unittest.TestCase):
    def test_html_selection_routes_are_not_registered(self):
        routes = {route.path for route in app.routes}

        self.assertNotIn("/", routes)
        self.assertNotIn("/selection", routes)

    def test_resume_rows_map_raw_and_html_obey_limit_and_deduplicate(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "resumes.csv"
            with path.open("w", encoding="utf-8", newline="") as output:
                writer = csv.DictWriter(
                    output,
                    fieldnames=["Resume_str", "Resume_html", "Category"],
                )
                writer.writeheader()
                writer.writerow(
                    {
                        "Resume_str": "First CV",
                        "Resume_html": "<p>First CV</p>",
                        "Category": "Engineering",
                    }
                )
                writer.writerow(
                    {
                        "Resume_str": "Second CV",
                        "Resume_html": "<p>Second CV</p>",
                        "Category": "Design",
                    }
                )
                writer.writerow(
                    {
                        "Resume_str": "  first   cv ",
                        "Resume_html": "<p>duplicate</p>",
                        "Category": "Engineering",
                    }
                )

            self.assertEqual(
                list(_resume_rows(path, 1)),
                [("Engineering", "First CV", "<p>First CV</p>")],
            )
            self.assertEqual(
                list(_resume_rows(path, None)),
                [
                    ("Engineering", "First CV", "<p>First CV</p>"),
                    ("Design", "Second CV", "<p>Second CV</p>"),
                ],
            )

    def test_job_rows_only_map_model_input_fields(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "jobs.csv"
            with path.open("w", encoding="utf-8", newline="") as output:
                writer = csv.DictWriter(
                    output,
                    fieldnames=[
                        "Job Title",
                        "Qualifications",
                        "Job Description",
                        "skills",
                        "Responsibilities",
                        "Contact",
                    ],
                )
                writer.writeheader()
                writer.writerow(
                    {
                        "Job Title": "Data Engineer",
                        "Qualifications": "Computer Science",
                        "Job Description": "Build data pipelines",
                        "skills": "Python",
                        "Responsibilities": "Maintain services",
                        "Contact": "not imported",
                    }
                )

            self.assertEqual(
                list(_job_rows(path, 1)),
                [
                    (
                        "Data Engineer",
                        "Computer Science",
                        "Build data pipelines",
                        "Python",
                        "Maintain services",
                    )
                ],
            )

    def test_extract_resume_sections_from_html_and_build_model_fields(self):
        resume_html = """
            <html><head><title>Ignored</title></head><body>
            <h2>Professional Summary</h2><p>Experienced engineer</p>
            <h2>Skills</h2><ul><li>Python</li><li>SQL; data modeling</li></ul>
            <h2>Education</h2><p>Bachelor of Science in Computer Science</p>
            <h2>Experience</h2><p>Builds reliable systems</p>
            <script>Skills</script>
            </body></html>
        """

        sections = extract_resume_sections(resume_html)
        fields = build_resume_model_fields("Full plain text", resume_html)

        self.assertEqual(sections["summary"], "Experienced engineer")
        self.assertEqual(sections["experience"], "Builds reliable systems")
        self.assertEqual(fields["career_objective"], "Full plain text")
        self.assertEqual(fields["skills"], ["Python", "SQL", "data modeling"])
        self.assertEqual(
            fields["degree_names"],
            ["Bachelor of Science in Computer Science"],
        )

    def test_empty_html_does_not_invent_structured_resume_fields(self):
        self.assertEqual(
            build_resume_model_fields("Plain text", ""),
            {
                "career_objective": "Plain text",
                "skills": None,
                "degree_names": None,
            },
        )

    def test_split_job_skills_keeps_parenthetical_examples_together(self):
        skills = (
            "Social media platforms (e.g., Facebook, Twitter, Instagram) "
            "Content creation and scheduling Social media analytics and insights "
            "Community engagement Paid social advertising"
        )

        self.assertEqual(
            split_job_skills(skills),
            [
                "Social media platforms (e.g., Facebook, Twitter, Instagram)",
                "Content creation and scheduling",
                "Social media analytics and insights",
                "Community engagement",
                "Paid social advertising",
            ],
        )

    def test_extracted_html_fields_are_sent_to_scoring(self):
        class CapturingPipeline:
            frame = None
            feature_builder = None

            def predict_detailed(self, frame):
                self.frame = frame
                return pd.DataFrame(
                    [
                        {
                            "semantic_similarity": 0.5,
                            "education_similarity": 0.6,
                            "skills_soft_coverage": 0.7,
                            "ranking_score": 0.65,
                            "matched_score": 0.7,
                        }
                    ]
                )

        class CapturingFeatureBuilder:
            @staticmethod
            def explain_skill_matches(candidate_skills, required_skills):
                return [
                    {
                        "required_skill": "python",
                        "candidate_skill": "python",
                        "similarity": 1.0,
                    }
                ]

        class ReferenceDistributions:
            @staticmethod
            def percentile(name, value):
                return 50.0

        resume_html = """
            <h2>Skills</h2><ul><li>Python</li><li>SQL</li></ul>
            <h2>Education</h2><p>Bachelor of Science in Computer Science</p>
        """
        pipeline = CapturingPipeline()
        pipeline.feature_builder = CapturingFeatureBuilder()
        payload = MatchRequest(
            **build_resume_model_fields("Full resume text", resume_html),
            skills_required="Python\nSQL",
            educationaL_requirements="Computer science degree",
        )

        response = score_request(payload, pipeline, ReferenceDistributions())

        self.assertEqual(ast.literal_eval(pipeline.frame.loc[0, "skills"]), ["Python", "SQL"])
        self.assertEqual(
            ast.literal_eval(pipeline.frame.loc[0, "degree_names"]),
            ["Bachelor of Science in Computer Science"],
        )
        self.assertFalse(any("Skills match not evaluated" in warning for warning in response.warnings))
        self.assertFalse(any("Education match not evaluated" in warning for warning in response.warnings))
        self.assertEqual(response.skill_matches[0].candidate_skill, "python")

    def test_skill_match_explanations_use_the_model_cosine_similarity(self):
        from api.custom_transformers_v2 import ResumeFeatureBuilderV2

        class FakeEmbedder:
            @staticmethod
            def encode(skills, **kwargs):
                vectors = {
                    "python": [1.0, 0.0],
                    "sql": [0.0, 1.0],
                    "python programming": [0.8, 0.6],
                    "cloud": [0.0, 1.0],
                }
                return [vectors[skill] for skill in skills]

        builder = ResumeFeatureBuilderV2()
        builder._embedder = FakeEmbedder()

        explanations = builder.explain_skill_matches(
            "['python', 'sql']",
            "python programming\ncloud",
        )

        self.assertEqual(explanations[0]["candidate_skill"], "python")
        self.assertAlmostEqual(explanations[0]["similarity"], 0.8)
        self.assertEqual(explanations[1]["candidate_skill"], "sql")
        self.assertAlmostEqual(explanations[1]["similarity"], 1.0)


if __name__ == "__main__":
    unittest.main()
