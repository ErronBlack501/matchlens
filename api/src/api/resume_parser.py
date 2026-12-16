import re
from html.parser import HTMLParser


_BLOCK_TAGS = {
    "address",
    "article",
    "blockquote",
    "br",
    "dd",
    "div",
    "dl",
    "dt",
    "footer",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "header",
    "hr",
    "li",
    "ol",
    "p",
    "section",
    "table",
    "tbody",
    "td",
    "th",
    "tr",
    "ul",
}
_IGNORED_TAGS = {"head", "script", "style", "title"}
_SECTION_ALIASES = {
    "summary": {
        "career objective",
        "career summary",
        "objective",
        "professional summary",
        "profile",
        "summary",
    },
    "skills": {
        "computer skills",
        "core competencies",
        "key skills",
        "skills",
        "technical skills",
    },
    "experience": {
        "employment history",
        "experience",
        "professional background",
        "professional experience",
        "work experience",
    },
    "education": {
        "academic background",
        "education",
        "education and training",
        "educational background",
    },
    "certifications": {"certification", "certifications", "licences", "licenses"},
    "projects": {"project experience", "projects", "selected projects"},
    "languages": {"language skills", "languages"},
}
_HEADING_TO_SECTION = {
    re.sub(r"\s+", " ", re.sub(r"[^a-z0-9]+", " ", alias.casefold())).strip(): section
    for section, aliases in _SECTION_ALIASES.items()
    for alias in aliases
}


class _ResumeTextParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []
        self.ignored_tags: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if self.ignored_tags:
            if tag in _IGNORED_TAGS:
                self.ignored_tags.append(tag)
            return
        if tag in _IGNORED_TAGS:
            self.ignored_tags.append(tag)
        elif tag in _BLOCK_TAGS:
            self.parts.append("\n")

    def handle_endtag(self, tag: str) -> None:
        if self.ignored_tags:
            if tag == self.ignored_tags[-1]:
                self.ignored_tags.pop()
            return
        if tag in _BLOCK_TAGS:
            self.parts.append("\n")

    def handle_data(self, data: str) -> None:
        if not self.ignored_tags:
            self.parts.append(data)


def _normalize_heading(text: str) -> str:
    normalized = re.sub(r"[^a-z0-9]+", " ", text.casefold())
    return re.sub(r"\s+", " ", normalized).strip()


def extract_resume_sections(resume_html: str) -> dict[str, str]:
    parser = _ResumeTextParser()
    parser.feed(resume_html)
    sections: dict[str, list[str]] = {}
    current_section = None

    for raw_line in "".join(parser.parts).splitlines():
        line = re.sub(r"\s+", " ", raw_line).strip()
        if not line:
            continue

        section = _HEADING_TO_SECTION.get(_normalize_heading(line))
        if section is not None:
            current_section = section
            sections.setdefault(section, [])
        elif current_section is not None:
            sections[current_section].append(line)

    return {
        section: "\n".join(lines)
        for section, lines in sections.items()
        if lines
    }


def _split_skills(skills_text: str) -> list[str]:
    skills = []
    for line in skills_text.splitlines():
        for skill in re.split(r"[,;|•·]+", line):
            normalized = re.sub(r"\s+", " ", skill).strip(" \t-*")
            if normalized:
                skills.append(normalized)
    return skills


def split_job_skills(skills_text: str) -> list[str]:
    text = re.sub(r"\s+", " ", skills_text).strip()
    if not text:
        return []

    skills: list[str] = []
    current: list[str] = []
    parentheses_depth = 0
    index = 0

    while index < len(text):
        character = text[index]
        if character == "(":
            parentheses_depth += 1
        elif character == ")":
            parentheses_depth = max(0, parentheses_depth - 1)

        if parentheses_depth == 0 and character in {",", ";", "|", "•", "·"}:
            skill = "".join(current).strip()
            if skill:
                skills.append(skill)
            current.clear()
            index += 1
            continue

        if character.isspace() and parentheses_depth == 0 and current:
            next_index = index
            while next_index < len(text) and text[next_index].isspace():
                next_index += 1
            next_word = re.match(r"[A-Z][a-z][A-Za-z0-9+#.-]*\b", text[next_index:])
            if next_word and (current[-1].islower() or current[-1] == ")"):
                skill = "".join(current).strip()
                if skill:
                    skills.append(skill)
                current.clear()
                index = next_index
                continue

        current.append(character)
        index += 1

    final_skill = "".join(current).strip()
    if final_skill:
        skills.append(final_skill)
    return skills


def build_resume_model_fields(resume_text: str, resume_html: str) -> dict[str, object]:
    sections = extract_resume_sections(resume_html)
    skills = _split_skills(sections.get("skills", ""))
    education = sections.get("education", "").strip()
    return {
        "career_objective": resume_text or None,
        "skills": skills or None,
        "degree_names": [education] if education else None,
    }
