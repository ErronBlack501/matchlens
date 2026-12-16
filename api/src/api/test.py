import json
import urllib.error
import urllib.request

URL = "http://localhost:8000/predict"


def call(payload):
    req = urllib.request.Request(
        URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req) as r:
            return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read())


job_backend = {
    "job_position_name": "Backend Developer",
    "skills_required": "Python\nFastAPI\nPostgreSQL\nDocker",
    "responsibilities.1": "Design and maintain backend services and REST APIs.",
}
job_nurse = {
    "job_position_name": "Registered Nurse",
    "skills_required": "Patient care\nClinical assessment\nMedication administration",
    "responsibilities.1": "Provide direct patient care in a hospital ward.",
}
cvs = {
    "relevant": {"career_objective": "Backend engineer building REST APIs for 5 years.",
                 "skills": ["Python", "FastAPI", "PostgreSQL", "Docker"]},
    "partial": {"career_objective": "Data analyst with some scripting experience.",
                "skills": ["Python", "Excel", "SQL"]},
    "off_topic": {"career_objective": "Chef with ten years in restaurant kitchens.",
                  "skills": ["Cooking", "Menu design", "Inventory"]},
}
strong_a = {"career_objective": "Backend engineer building REST APIs for 5 years.",
            "skills": ["Python", "FastAPI", "PostgreSQL", "Docker"]}
strong_b = {"career_objective": "Senior software engineer, microservices, cloud deployment, API design.",
            "skills": ["Python", "FastAPI", "PostgreSQL", "Docker", "Kubernetes", "AWS"]}

print("1) Same resume, relevant vs off-topic job (the first must score higher)")
for name, job in [("backend", job_backend), ("nurse", job_nurse)]:
    r = call({**cvs["relevant"], **job})[1]
    print("  ", name, r["matched_score"], r["ranking_score"], r["label"])

print("\n2) The job title must NOT change the score")
for title in ["Backend Developer", "Made-up position XYZ", None]:
    r = call({**cvs["relevant"], **job_backend, "job_position_name": title})[1]
    print("  ", repr(title), r["ranking_score"])

print("\n3) Rank 3 resumes for the same job (sort by ranking_score)")
for name, cv in cvs.items():
    r = call({**cv, **job_backend})[1]
    print("  ", name, r["matched_score"], r["ranking_score"], r["percentile"], r["label"])

print("\n4) Two strong resumes must NOT tie on ranking_score")
for name, cv in [("A", strong_a), ("B", strong_b)]:
    r = call({**cv, **job_backend})[1]
    print("  ", name, r["matched_score"], r["ranking_score"], r["percentile"], r["label"])

print("\n5) Empty request:", call({})[0])
print("6) Unknown field:", call({"certifications": ["AWS"]})[0])

print("\nFull response example:")
print(json.dumps(call({**cvs["relevant"], **job_backend})[1], indent=2, ensure_ascii=False))

print("\n7) Why is B below A? Compare the breakdowns")
for name, cv in [("A", strong_a), ("B", strong_b)]:
    r = call({**cv, **job_backend})[1]
    print("  ", name, "semantic:", r["breakdown"]["semantic_match"]["value"],
          "| skills:", r["breakdown"]["skills_match"]["value"])

print("\n8) Education: a matching degree must score higher than an unrelated one")
edu_job = {**job_backend, "educationaL_requirements": "Bachelor's degree in Computer Science"}
cases = {
    "matching degree": {"degree_names": ["Bachelor of Science"], "major_field_of_studies": ["Computer Science"]},
    "unrelated degree": {"degree_names": ["Diploma in Culinary Arts"], "major_field_of_studies": ["Hospitality"]},
}
for name, edu in cases.items():
    r = call({**cvs["relevant"], **edu_job, **edu})[1]
    print("  ", name, r["breakdown"]["education_match"])
    
print("\n9) Numerical check against the training value (expected skills value: 0.1427)")
r = call({
    "skills": ["Game Theory", "Bounded Rationality", "Cryptography", "Algorithms",
               "Social Networks", "Analysis of Algorithms", "Combinatorial Optimizations"],
    "skills_required": "iOS\niOS App Developer\niOS Application Development\niOS Development\nMobile apps Developer (iOS)\nNative IOS\nSwift (iOS)\nSwift UI",
})[1]
print("  ", r["breakdown"]["skills_match"]["value"])