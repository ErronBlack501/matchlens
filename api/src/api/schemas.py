from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict


class MatchRequest(BaseModel):
    """
    JSON format expected by the API. All fields are optional — a missing
    model feature is treated as missing by the v2 feature builder.
    """
    model_config = ConfigDict(
        populate_by_name=True,
        extra="forbid",
        json_schema_extra={
            "example": {
                "career_objective": "Experienced software engineer specialized in backend systems.",
                "skills": ["Python", "SQL", "Docker", "FastAPI"],
                "job_position_name": "Data Engineer",
                "skills_required": "Python\nSQL\nAWS\nAirflow",
                "educationaL_requirements": "Bachelor's degree in Computer Science",
                "responsibilities.1": "Design and maintain data pipelines",
                "degree_names": ["Bachelor of Science"],
                "major_field_of_studies": ["Computer Science"],
            }
        },
    )

    # --- Resume side ---
    career_objective: Optional[str] = None
    skills: Optional[List[str]] = Field(default=None, description="List of candidate skills")
    degree_names: Optional[List[str]] = Field(default=None, description="Candidate's degrees")
    major_field_of_studies: Optional[List[str]] = Field(default=None, description="Candidate's fields of study")
    certification_providers: Optional[str] = Field(
        default=None, description="Accepted for compatibility; not used by the v2 model"
    )
    languages: Optional[str] = Field(
        default=None, description="Accepted for compatibility; not used by the v2 model"
    )
    extra_curricular_activity_types: Optional[str] = Field(
        default=None, description="Accepted for compatibility; not used by the v2 model"
    )

    # --- Job side ---
    job_position_name: Optional[str] = Field(
        default=None, description="Accepted for compatibility; it does not affect the v2 score."
    )
    skills_required: Optional[str] = Field(
        default=None, description="Required skills, one per line (separated by \\n)"
    )
    educationaL_requirements: Optional[str] = None
    responsibilities_1: Optional[str] = Field(
        default=None, alias="responsibilities.1", description="Job responsibilities"
    )
    experiencere_requirement: Optional[str] = Field(
        default=None, description="Accepted for compatibility; not used by the v2 model"
    )
    age_requirement: Optional[str] = Field(
        default=None, description="Accepted for compatibility; not used by the v2 model"
    )


class SubScore(BaseModel):
    value: Optional[float] = Field(None, description="Raw feature value (not readable as a percentage)")
    percentile: Optional[float] = Field(None, description="Better than X% of the reference pairs")
    label: Optional[str] = None


class Breakdown(BaseModel):
    semantic_match: SubScore
    skills_match: SubScore
    education_match: SubScore


class SkillMatch(BaseModel):
    required_skill: str
    candidate_skill: Optional[str] = None
    similarity: Optional[float] = Field(
        None, description="Raw cosine similarity from the model's skills encoder"
    )


class MatchResponse(BaseModel):
    matched_score: float = Field(..., description="Calibrated 0-1 score, for display only (stepwise, ties are possible)")
    ranking_score: float = Field(..., description="Continuous score to use for RANKING candidates")
    percentile: float = Field(..., description="Better than X% of the reference pairs")
    label: str = Field(..., description="Strong / Moderate / Weak, based on the percentile")
    breakdown: Breakdown
    candidate_skills: List[str] = Field(
        default_factory=list,
        description="Candidate skills passed to the model",
    )
    candidate_education: Optional[str] = Field(
        None,
        description="Education text passed to the model",
    )
    skill_matches: List[SkillMatch] = Field(
        default_factory=list,
        description="Closest candidate skill for each requirement, using the model's cosine similarity",
    )
    warnings: List[str] = Field(default_factory=list, description="Non-blocking warnings about the quality of provided data")


class ResumeCard(BaseModel):
    id: int
    category: str
    excerpt: str


class ResumePage(BaseModel):
    items: List[ResumeCard]
    page: int
    page_size: int
    total: int
    categories: List[str]


class ResumeDetail(BaseModel):
    id: int
    category: str
    resume_text: str
    resume_html: str
    previous_id: Optional[int] = None
    next_id: Optional[int] = None


class JobCard(BaseModel):
    id: int
    title: str
    excerpt: str


class JobPage(BaseModel):
    items: List[JobCard]
    page: int
    page_size: int
    total: int


class JobDetail(BaseModel):
    id: int
    title: str
    qualifications: str
    description: str
    skills: str
    responsibilities: str