import DOMPurify from "dompurify";
import type { SkillMatch } from "#/client";

const STRONG_SIMILARITY = 0.65;
const PARTIAL_SIMILARITY = 0.4;

export function getSkillSimilarityLevel(
	similarity: number,
): "strong" | "partial" | "low" {
	if (similarity >= STRONG_SIMILARITY) return "strong";
	if (similarity >= PARTIAL_SIMILARITY) return "partial";
	return "low";
}

export function buildResumePreviewDocument(
	resumeHtml: string,
	skillMatches: SkillMatch[],
): string {
	const sanitizedHtml = DOMPurify.sanitize(resumeHtml, {
		USE_PROFILES: { html: true },
		FORBID_TAGS: [
			"script",
			"iframe",
			"object",
			"embed",
			"form",
			"link",
			"meta",
			"base",
		],
	});
	const parsed = new DOMParser().parseFromString(sanitizedHtml, "text/html");
	const candidateSkills = new Map<string, number>();

	for (const match of skillMatches) {
		if (!match.candidate_skill || match.similarity == null) continue;
		const key = match.candidate_skill.trim().toLocaleLowerCase();
		candidateSkills.set(
			key,
			Math.max(
				candidateSkills.get(key) ?? Number.NEGATIVE_INFINITY,
				match.similarity,
			),
		);
	}

	const terms = [...candidateSkills.keys()]
		.filter((skill) => skill.length > 1)
		.sort((left, right) => right.length - left.length);
	if (terms.length > 0) {
		const pattern = new RegExp(
			terms
				.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
				.join("|"),
			"gi",
		);
		const walker = parsed.createTreeWalker(parsed.body, NodeFilter.SHOW_TEXT);
		const textNodes: Text[] = [];
		while (walker.nextNode()) {
			const node = walker.currentNode;
			if (node.parentElement?.closest("script, style, mark")) continue;
			textNodes.push(node as Text);
		}

		for (const node of textNodes) {
			const text = node.textContent ?? "";
			pattern.lastIndex = 0;
			let lastIndex = 0;
			const fragment = parsed.createDocumentFragment();

			while (true) {
				const match = pattern.exec(text);
				if (match === null) break;
				fragment.append(text.slice(lastIndex, match.index));
				const mark = parsed.createElement("mark");
				const skill = match[0].toLocaleLowerCase();
				const similarity = candidateSkills.get(skill) ?? 0;
				mark.className = `resume-skill-${getSkillSimilarityLevel(similarity)}`;
				mark.textContent = match[0];
				fragment.append(mark);
				lastIndex = match.index + match[0].length;
			}

			if (lastIndex > 0) {
				fragment.append(text.slice(lastIndex));
				node.replaceWith(fragment);
			}
		}
	}

	const contentSecurityPolicy = parsed.createElement("meta");
	contentSecurityPolicy.httpEquiv = "Content-Security-Policy";
	contentSecurityPolicy.content =
		"default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'";
	parsed.head.prepend(contentSecurityPolicy);

	const styles = parsed.createElement("style");
	styles.textContent = `
		body { margin: 16px; }
		.resume-skill-strong { background: #bbf7d0; color: #14532d; outline: 2px solid #22c55e; }
		.resume-skill-partial { background: #fef08a; color: #713f12; outline: 2px solid #eab308; }
		.resume-skill-low { background: #fecaca; color: #7f1d1d; outline: 2px solid #ef4444; }
		mark { border-radius: 3px; padding: 0 2px; }
	`;
	parsed.head.append(styles);

	return `<!doctype html>${parsed.documentElement.outerHTML}`;
}
