import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import {
	ArrowLeft,
	ChevronDown,
	Info,
	LoaderCircle,
	RotateCcw,
	Sparkles,
} from "lucide-react";
import { useEffect } from "react";
import type { SkillMatch } from "#/client";
import { Alert, AlertDescription, AlertTitle } from "#/components/ui/alert";
import { Button } from "#/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "#/components/ui/card";
import { MatchScoreCard } from "#/components/workspace/MatchScoreCard";
import { getApiErrorMessage } from "#/lib/api-error";
import {
	clearMatchSubmission,
	executeMatch,
	fetchMatchInputs,
	getMatchSubmission,
} from "#/lib/match-flow";
import {
	buildResumePreviewDocument,
	getSkillSimilarityLevel,
} from "#/lib/resume-preview";

export function MatchResultPage() {
	const { runId } = useParams({ from: "/match-result/$runId" });
	const submission = getMatchSubmission(runId);
	const matchQuery = useQuery({
		queryKey: ["match-result", runId],
		queryFn: async ({ signal }) => {
			if (!submission) {
				throw new Error(
					"This match session is no longer available. Start a new match.",
				);
			}
			const result = await executeMatch(submission, signal);
			clearMatchSubmission(runId);
			return result;
		},
		retry: false,
		staleTime: Number.POSITIVE_INFINITY,
	});
	const inputsQuery = useQuery({
		queryKey: ["match-inputs", runId],
		queryFn: async ({ signal }) => {
			if (!submission) {
				throw new Error(
					"This match session is no longer available. Start a new match.",
				);
			}
			return fetchMatchInputs(submission, signal);
		},
		retry: false,
		staleTime: Number.POSITIVE_INFINITY,
	});

	useEffect(() => {
		if (matchQuery.isSuccess && inputsQuery.isSuccess) {
			clearMatchSubmission(runId);
		}
	}, [inputsQuery.isSuccess, matchQuery.isSuccess, runId]);

	if (matchQuery.isPending) {
		return (
			<main
				className="page-enter mx-auto flex min-h-[calc(100vh-4rem)] max-w-3xl items-center justify-center px-4 pt-20 pb-12 sm:px-6"
				aria-busy="true"
			>
				<output
					className="flex flex-col items-center text-center"
					aria-live="polite"
				>
					<LoaderCircle className="size-12 animate-spin text-primary" />
					<h1 className="mt-5 text-2xl font-black">Matching in progress</h1>
					<p className="mt-2 max-w-md text-sm text-muted-foreground">
						Your request is being processed. This may take a little while.
					</p>
				</output>
			</main>
		);
	}

	if (matchQuery.isError) {
		return (
			<main className="page-enter mx-auto max-w-3xl px-4 pt-24 pb-12 sm:px-6">
				<Alert variant="destructive">
					<AlertTitle>Could not complete the match</AlertTitle>
					<AlertDescription className="flex flex-col items-start gap-3">
						{getApiErrorMessage(matchQuery.error)}
						<div className="flex flex-wrap gap-2">
							<Button
								onClick={() => void matchQuery.refetch()}
								size="sm"
								variant="outline"
							>
								<RotateCcw />
								Try again
							</Button>
							<Button asChild size="sm" variant="outline">
								<Link to="/" onClick={() => clearMatchSubmission(runId)}>
									<ArrowLeft />
									Back to experiment
								</Link>
							</Button>
						</div>
					</AlertDescription>
				</Alert>
			</main>
		);
	}

	const result = matchQuery.data;
	const inputs = inputsQuery.data;
	const skillMatches = result.score.skill_matches ?? [];
	const resumeFields =
		inputs?.source === "dataset"
			? [
					...inputs.resumeFields,
					{
						label: "Candidate skills extracted from the resume",
						value: result.score.candidate_skills.join("\n") || null,
					},
					{
						label: "Education text sent to the model",
						value: result.score.candidate_education,
					},
				]
			: inputs?.resumeFields;
	const resumePreview =
		inputs?.resumeHtml == null
			? null
			: buildResumePreviewDocument(inputs.resumeHtml, skillMatches);
	const notEvaluatedMetrics: string[] = [];
	if (result.score.breakdown.skills_match.percentile == null) {
		notEvaluatedMetrics.push("Skills match");
	}
	if (result.score.breakdown.education_match.percentile == null) {
		notEvaluatedMetrics.push("Education match");
	}

	return (
		<main className="page-enter mx-auto max-w-3xl px-4 pt-24 pb-12 sm:px-6 lg:px-8">
			<Button asChild className="mb-5" variant="ghost">
				<Link to="/">
					<ArrowLeft />
					Back to experiment
				</Link>
			</Button>
			<Card className="border-2 shadow-[5px_5px_0_var(--border)]">
				<CardHeader className="border-b">
					<div className="flex items-center gap-3">
						<span className="flex size-10 items-center justify-center rounded-full border-2 border-foreground bg-accent">
							<Sparkles className="size-5" />
						</span>
						<div>
							<CardTitle className="text-2xl font-black">
								Match result
							</CardTitle>
							<CardDescription>
								Your resume and job description have been evaluated.
							</CardDescription>
						</div>
					</div>
				</CardHeader>
				<CardContent className="grid gap-5 p-5 sm:grid-cols-[minmax(0,1fr)_minmax(240px,0.8fr)]">
					<div className="space-y-4">
						<MatchInputDetails
							title="Resume used"
							label={inputs?.resumeLabel ?? result.resumeLabel}
							fields={resumeFields}
							isLoading={inputsQuery.isPending}
							isError={inputsQuery.isError}
							error={inputsQuery.error}
							onRetry={() => void inputsQuery.refetch()}
						/>
						<MatchInputDetails
							title="Job used"
							label={inputs?.jobLabel ?? result.jobLabel}
							fields={inputs?.jobFields}
							isLoading={inputsQuery.isPending}
							isError={inputsQuery.isError}
							error={inputsQuery.error}
							onRetry={() => void inputsQuery.refetch()}
							defaultOpen
						/>
						{notEvaluatedMetrics.length > 0 && (
							<Alert>
								<Info />
								<AlertTitle>Why some metrics were not evaluated</AlertTitle>
								<AlertDescription>
									{notEvaluatedMetrics.join(" and ")} require structured
									candidate data. “Not evaluated” means those fields were not
									provided to the model; it does not mean a zero match. Expand
									the inputs above to inspect what was sent.
								</AlertDescription>
							</Alert>
						)}
						<Button asChild>
							<Link to="/">
								<RotateCcw />
								Run another match
							</Link>
						</Button>
					</div>
					<MatchScoreCard score={result.score} />
				</CardContent>
			</Card>
			{(skillMatches.length > 0 || resumePreview) && (
				<MatchEvidence
					resumePreview={resumePreview}
					skillMatches={skillMatches}
				/>
			)}
		</main>
	);
}

function MatchEvidence({
	resumePreview,
	skillMatches,
}: {
	resumePreview: string | null;
	skillMatches: SkillMatch[];
}) {
	return (
		<Card className="mt-6 border-2 shadow-[5px_5px_0_var(--border)]">
			<CardHeader className="border-b">
				<CardTitle>Resume and skill evidence</CardTitle>
				<CardDescription>
					Each requirement is paired with its closest skill from the resume.
					Cosine similarity is the model’s raw semantic similarity, not a
					probability or a hiring decision.
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-5 p-5">
				{skillMatches.length > 0 ? (
					<div className="space-y-3">
						{skillMatches.map((match) => {
							const similarity = match.similarity;
							const level =
								similarity == null
									? "low"
									: getSkillSimilarityLevel(similarity);
							const width =
								similarity == null
									? 0
									: Math.max(0, Math.min(100, similarity * 100));

							return (
								<div
									key={match.required_skill}
									className="rounded-lg border bg-muted/30 p-3"
								>
									<div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] sm:items-center">
										<div>
											<p className="text-xs font-bold text-muted-foreground">
												Required skill
											</p>
											<p className="font-semibold">{match.required_skill}</p>
										</div>
										<span
											aria-hidden="true"
											className="hidden text-muted-foreground sm:block"
										>
											→
										</span>
										<div>
											<p className="text-xs font-bold text-muted-foreground">
												Closest resume skill
											</p>
											<p className="font-semibold">
												{match.candidate_skill ?? "No skill section extracted"}
											</p>
										</div>
										<p className="text-sm font-bold tabular-nums">
											{similarity == null
												? "No comparison"
												: similarity.toFixed(2)}
										</p>
									</div>
									<div
										className="mt-3 h-2 overflow-hidden rounded-full bg-muted"
										role="img"
										aria-label={`Cosine similarity for ${match.required_skill}`}
									>
										<div
											aria-hidden="true"
											className={`h-full rounded-full ${
												level === "strong"
													? "bg-emerald-500"
													: level === "partial"
														? "bg-amber-400"
														: "bg-rose-500"
											}`}
											style={{ width: `${width}%` }}
										/>
									</div>
								</div>
							);
						})}
						<p className="text-xs text-muted-foreground">
							Green: ≥0.65 · Yellow: 0.40–0.64 · Red: &lt;0.40. These colors are
							a visual guide; they are not model decision thresholds.
						</p>
					</div>
				) : (
					<p className="text-sm text-muted-foreground">
						No required skills were supplied for a skill-by-skill comparison.
					</p>
				)}
				{resumePreview && (
					<section>
						<div className="mb-3">
							<h3 className="font-bold">Formatted resume used</h3>
							<p className="text-xs text-muted-foreground">
								Highlighted terms are the closest extracted resume skills;
								highlight color follows the cosine similarity guide above.
							</p>
						</div>
						<iframe
							className="h-[75vh] min-h-[640px] w-full rounded-md border bg-white"
							sandbox=""
							srcDoc={resumePreview}
							title="Formatted resume used for this match"
						/>
					</section>
				)}
			</CardContent>
		</Card>
	);
}

function MatchInputDetails({
	title,
	label,
	fields,
	isLoading,
	isError,
	error,
	onRetry,
	defaultOpen = false,
}: {
	title: string;
	label: string;
	fields:
		| Array<{
				label: string;
				value: string | null;
				note?: string;
		  }>
		| undefined;
	isLoading: boolean;
	isError: boolean;
	error: unknown;
	onRetry: () => void;
	defaultOpen?: boolean;
}) {
	return (
		<details className="group rounded-lg border bg-muted/40" open={defaultOpen}>
			<summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
				<span className="min-w-0">
					<span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
						{title}
					</span>
					<span className="mt-1 block break-words font-bold">{label}</span>
				</span>
				<ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" />
			</summary>
			<div className="max-h-80 space-y-4 overflow-y-auto border-t p-4">
				{isLoading ? (
					<p className="text-sm text-muted-foreground">
						Loading source text...
					</p>
				) : isError ? (
					<div className="space-y-2">
						<p className="text-sm text-destructive">
							{getApiErrorMessage(error)}
						</p>
						<Button onClick={onRetry} size="sm" variant="outline">
							<RotateCcw />
							Retry loading inputs
						</Button>
					</div>
				) : (
					fields?.map((field) => (
						<div key={field.label} className="space-y-1">
							<p className="text-xs font-bold text-muted-foreground">
								{field.label}
							</p>
							<p className="whitespace-pre-wrap break-words text-sm">
								{field.value?.trim() || "Not provided"}
							</p>
							{field.note && (
								<p className="text-xs text-muted-foreground">{field.note}</p>
							)}
						</div>
					))
				)}
			</div>
		</details>
	);
}
