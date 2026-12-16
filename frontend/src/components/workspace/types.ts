import type { JobCard, ResumeCard } from "#/client";

export type CatalogType = "resumes" | "jobs";
export type SourceType = "dataset" | "custom";
export type DetailSelection = { type: CatalogType; id: number } | null;
export type CatalogEntry =
	| { type: "resume"; item: ResumeCard }
	| { type: "job"; item: JobCard };
