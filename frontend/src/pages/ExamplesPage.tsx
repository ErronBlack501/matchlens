import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpenText, RotateCcw, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import {
	type MatchRequest,
	type MatchResponse,
	predictPredictPost,
	type SubScore,
} from "#/client";
import { Alert, AlertDescription, AlertTitle } from "#/components/ui/alert";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "#/components/ui/card";
import { getApiErrorMessage } from "#/lib/api-error";

type NamedScore = {
	name: string;
	context: string;
	score: MatchResponse;
};

const backendJob: MatchRequest = {
	job_position_name: "Backend Developer",
	skills_required: "Python\nFastAPI\nPostgreSQL\nDocker",
	"responsibilities.1": "Design and maintain backend services and REST APIs.",
};

const relevantResume: MatchRequest = {
	career_objective: "Backend engineer building REST APIs for 5 years.",
	skills: ["Python", "FastAPI", "PostgreSQL", "Docker"],
};

async function scoreExample(request: MatchRequest): Promise<MatchResponse> {
	const { data } = await predictPredictPost({
		body: request,
		throwOnError: true,
	});
	return data;
}

function useExampleQuery<T>(
	name: string,
	queryFn: () => Promise<T>,
): ReturnType<typeof useQuery<T, Error>> {
	return useQuery<T, Error>({
		queryKey: ["model-example", name],
		queryFn,
		enabled: false,
		retry: false,
		staleTime: Number.POSITIVE_INFINITY,
	});
}

function ScenarioCard({
	number,
	title,
	description,
	query,
	children,
}: {
	number: string;
	title: string;
	description: string;
	query: ReturnType<typeof useQuery<unknown, Error>>;
	children: ReactNode;
}) {
	return (
		<Card className="border-2">
			<CardHeader>
				<div className="flex items-start gap-3">
					<Badge className="mt-1 shrink-0" variant="outline">
						{number}
					</Badge>
					<div>
						<CardTitle>{title}</CardTitle>
						<CardDescription className="mt-1 leading-6">
							{description}
						</CardDescription>
					</div>
				</div>
			</CardHeader>
			<CardContent className="space-y-4">
				<Button
					disabled={query.isFetching}
					onClick={() => void query.refetch()}
					size="sm"
					variant="outline"
				>
					{query.isFetching ? (
						<RotateCcw className="animate-spin" />
					) : query.data ? (
						<RotateCcw />
					) : (
						<ArrowRight />
					)}
					{query.isFetching
						? "Calling the model…"
						: query.data
							? "Run again"
							: "Run this example"}
				</Button>
				{query.isError && (
					<Alert variant="destructive">
						<AlertTitle>Example could not be evaluated</AlertTitle>
						<AlertDescription>
							{getApiErrorMessage(query.error)}
						</AlertDescription>
					</Alert>
				)}
				{query.data ? (
					children
				) : (
					<p className="text-sm text-muted-foreground">
						Run this scenario to see the live API response and its evidence.
					</p>
				)}
			</CardContent>
		</Card>
	);
}

function FeatureValue({ label, result }: { label: string; result: SubScore }) {
	return (
		<div className="rounded-lg border bg-muted/30 p-3">
			<p className="text-xs font-semibold text-muted-foreground">{label}</p>
			<p className="mt-1 font-mono text-lg font-bold">
				{result.value == null ? "Not evaluated" : result.value.toFixed(4)}
			</p>
			<p className="text-xs text-muted-foreground">raw feature value</p>
		</div>
	);
}

function ScoreResult({ item }: { item: NamedScore }) {
	const { score } = item;

	return (
		<div className="rounded-xl border bg-background p-4">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<h3 className="font-bold">{item.name}</h3>
					<p className="mt-1 text-sm text-muted-foreground">{item.context}</p>
				</div>
				<Badge variant="outline">{score.label}</Badge>
			</div>
			<div className="mt-4 grid gap-2 sm:grid-cols-3">
				<div className="rounded-lg bg-accent/60 p-3">
					<p className="text-xs font-semibold text-muted-foreground">
						Displayed match score
					</p>
					<p className="mt-1 text-2xl font-black">
						{(score.matched_score * 100).toFixed(1)}%
					</p>
				</div>
				<div className="rounded-lg border p-3">
					<p className="text-xs font-semibold text-muted-foreground">
						Continuous ranking_score
					</p>
					<p className="mt-1 font-mono text-lg font-bold">
						{score.ranking_score.toFixed(6)}
					</p>
				</div>
				<div className="rounded-lg border p-3">
					<p className="text-xs font-semibold text-muted-foreground">
						Reference-pair percentile
					</p>
					<p className="mt-1 text-lg font-bold">
						{score.percentile.toFixed(1)}th
					</p>
				</div>
			</div>
			<div className="mt-3 grid gap-2 sm:grid-cols-3">
				<FeatureValue
					label="Semantic similarity"
					result={score.breakdown.semantic_match}
				/>
				<FeatureValue
					label="Skills coverage"
					result={score.breakdown.skills_match}
				/>
				<FeatureValue
					label="Education similarity"
					result={score.breakdown.education_match}
				/>
			</div>
			<details className="mt-3 rounded-lg border px-3 py-2">
				<summary className="cursor-pointer text-sm font-semibold">
					Inspect skill-by-skill evidence
				</summary>
				{score.skill_matches.length > 0 ? (
					<div className="mt-3 divide-y">
						{score.skill_matches.map((match) => (
							<div
								className="grid gap-1 py-2 text-sm sm:grid-cols-[1fr_auto_1fr_auto]"
								key={match.required_skill}
							>
								<span>{match.required_skill}</span>
								<span className="text-muted-foreground">matched to</span>
								<span className="font-semibold">
									{match.candidate_skill ?? "No candidate skill"}
								</span>
								<span className="font-mono text-muted-foreground">
									{match.similarity == null ? "—" : match.similarity.toFixed(3)}
								</span>
							</div>
						))}
					</div>
				) : (
					<p className="mt-2 text-sm text-muted-foreground">
						The API returned no skill comparisons for this input.
					</p>
				)}
				<p className="mt-2 text-xs text-muted-foreground">
					Cosine similarity is a raw model signal, not a probability.
				</p>
			</details>
			{score.warnings && score.warnings.length > 0 && (
				<ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
					{score.warnings.map((warning) => (
						<li key={warning}>{warning}</li>
					))}
				</ul>
			)}
		</div>
	);
}

function ComparisonNote({ children }: { children: ReactNode }) {
	return (
		<div className="rounded-lg border border-primary/30 bg-accent/40 p-3 text-sm leading-6">
			<p className="font-semibold">What this example shows</p>
			<p className="mt-1 text-muted-foreground">{children}</p>
		</div>
	);
}

export function ExamplesPage() {
	const roleQuery = useExampleQuery("same-resume-different-jobs", async () => {
		const backend = await scoreExample({ ...relevantResume, ...backendJob });
		const nurse = await scoreExample({
			...relevantResume,
			job_position_name: "Registered Nurse",
			skills_required:
				"Patient care\nClinical assessment\nMedication administration",
			"responsibilities.1": "Provide direct patient care in a hospital ward.",
		});
		return [
			{
				name: "Backend Developer",
				context: "Same backend resume; backend requirements.",
				score: backend,
			},
			{
				name: "Registered Nurse",
				context: "Same backend resume; nursing requirements.",
				score: nurse,
			},
		] satisfies NamedScore[];
	});

	const rankingQuery = useExampleQuery("rank-resumes-for-one-job", async () => {
		const profiles = [
			{
				name: "Relevant profile",
				context: "Backend engineer; Python, FastAPI, PostgreSQL, Docker.",
				request: relevantResume,
			},
			{
				name: "Partial profile",
				context: "Data analyst; Python, Excel, SQL.",
				request: {
					career_objective: "Data analyst with some scripting experience.",
					skills: ["Python", "Excel", "SQL"],
				} satisfies MatchRequest,
			},
			{
				name: "Off-topic profile",
				context: "Chef; cooking, menu design, inventory.",
				request: {
					career_objective: "Chef with ten years in restaurant kitchens.",
					skills: ["Cooking", "Menu design", "Inventory"],
				} satisfies MatchRequest,
			},
		];
		const results: NamedScore[] = [];
		for (const profile of profiles) {
			results.push({
				name: profile.name,
				context: profile.context,
				score: await scoreExample({ ...profile.request, ...backendJob }),
			});
		}
		return results.sort(
			(first, second) => second.score.ranking_score - first.score.ranking_score,
		);
	});

	const educationQuery = useExampleQuery("education-requirement", async () => {
		const job: MatchRequest = {
			...backendJob,
			educationaL_requirements: "Bachelor's degree in Computer Science",
		};
		const matching = await scoreExample({
			...relevantResume,
			...job,
			degree_names: ["Bachelor of Science"],
			major_field_of_studies: ["Computer Science"],
		});
		const unrelated = await scoreExample({
			...relevantResume,
			...job,
			degree_names: ["Diploma in Culinary Arts"],
			major_field_of_studies: ["Hospitality"],
		});
		return [
			{
				name: "Related education",
				context: "Bachelor of Science · Computer Science.",
				score: matching,
			},
			{
				name: "Unrelated education",
				context: "Diploma in Culinary Arts · Hospitality.",
				score: unrelated,
			},
		] satisfies NamedScore[];
	});

	const titleQuery = useExampleQuery("job-title-only", async () => {
		const withTitle = await scoreExample({
			...relevantResume,
			...backendJob,
		});
		const withOtherTitle = await scoreExample({
			...relevantResume,
			...backendJob,
			job_position_name: "Made-up position XYZ",
		});
		return [
			{
				name: "Backend Developer",
				context: "Original job title.",
				score: withTitle,
			},
			{
				name: "Made-up position XYZ",
				context: "Only the job title changed.",
				score: withOtherTitle,
			},
		] satisfies NamedScore[];
	});

	const roleResults = roleQuery.data;
	const educationResults = educationQuery.data;
	const titleResults = titleQuery.data;

	return (
		<main className="page-enter mx-auto max-w-5xl px-4 pt-24 pb-12 sm:px-6 lg:px-8">
			<div className="mb-8 max-w-3xl">
				<Badge variant="outline" className="mb-4 gap-2">
					<Sparkles className="size-3.5" />
					Live model demonstrations
				</Badge>
				<h1 className="text-4xl font-black tracking-tight sm:text-5xl">
					See what changes the <span className="text-primary">match</span>
				</h1>
				<p className="mt-4 text-base leading-7 text-muted-foreground">
					These controlled, synthetic profiles call the real prediction API; the
					results are live, not hard-coded. Run a scenario to compare the
					inputs, the model’s signals, and the skill-by-skill evidence—not just
					a headline number.
				</p>
			</div>

			<div className="mb-6 flex items-start gap-3 rounded-xl border-2 bg-muted/30 p-4">
				<BookOpenText className="mt-0.5 size-5 shrink-0 text-primary" />
				<p className="text-sm leading-6 text-muted-foreground">
					<strong className="text-foreground">How to read this:</strong> the
					displayed match score is calibrated and can tie. The continuous{" "}
					<code>ranking_score</code> is the value intended for ordering
					candidates. Feature values and cosine similarities are raw signals,
					not probabilities or hiring decisions.
				</p>
			</div>

			<div className="grid gap-5">
				<ScenarioCard
					number="01"
					title="One resume, two different jobs"
					description="Keep the backend resume fixed; change the job requirements and responsibilities."
					query={roleQuery}
				>
					<div className="space-y-3">
						<div className="rounded-lg border bg-muted/30 p-3 text-sm leading-6">
							<p>
								<strong>Fixed resume:</strong> Backend engineer building REST
								APIs for 5 years; Python, FastAPI, PostgreSQL, Docker.
							</p>
							<p className="mt-1">
								<strong>Changed job:</strong> backend APIs versus patient care,
								clinical assessment, and medication administration.
							</p>
						</div>
						{roleResults?.map((item) => (
							<ScoreResult key={item.name} item={item} />
						))}
						{roleResults && (
							<ComparisonNote>
								The candidate profile is identical in both requests. Compare
								semantic similarity and skills coverage to see how the changed
								job requirements affect the model response.
							</ComparisonNote>
						)}
					</div>
				</ScenarioCard>

				<ScenarioCard
					number="02"
					title="Rank three resumes for one job"
					description="Keep the backend role fixed; vary the candidate’s experience and skills."
					query={rankingQuery}
				>
					<div className="space-y-3">
						<div className="rounded-lg border bg-muted/30 p-3 text-sm leading-6">
							<p>
								<strong>Fixed job:</strong> Backend Developer requiring Python,
								FastAPI, PostgreSQL, and Docker.
							</p>
							<p className="mt-1">
								<strong>Changed resume:</strong> backend engineer, data analyst,
								or chef.
							</p>
						</div>
						{rankingQuery.data?.map((item, index) => (
							<div key={item.name}>
								<p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
									Rank {index + 1}
								</p>
								<ScoreResult item={item} />
							</div>
						))}
						{rankingQuery.data && (
							<ComparisonNote>
								The profiles are ordered by the API’s continuous ranking_score.
								Open the skill evidence to see which requirements found close
								matches—and which did not.
							</ComparisonNote>
						)}
					</div>
				</ScenarioCard>

				<ScenarioCard
					number="03"
					title="Change only the candidate’s education"
					description="Keep the resume skills and backend role fixed; compare a related degree with an unrelated one."
					query={educationQuery}
				>
					<div className="space-y-3">
						<div className="rounded-lg border bg-muted/30 p-3 text-sm leading-6">
							<p>
								<strong>Fixed job:</strong> Backend Developer; Bachelor’s degree
								in Computer Science required.
							</p>
							<p className="mt-1">
								<strong>Fixed resume:</strong> same backend experience and
								skills; only degree and field of study change.
							</p>
						</div>
						{educationResults?.map((item) => (
							<ScoreResult key={item.name} item={item} />
						))}
						{educationResults && (
							<ComparisonNote>
								Look at education similarity and ranking_score alongside the
								displayed match score. Calibration can make two displayed scores
								tie even when a feature and the continuous ranking differ.
							</ComparisonNote>
						)}
					</div>
				</ScenarioCard>

				<ScenarioCard
					number="04"
					title="Change only the job title"
					description="Keep the candidate, skills, and job content fixed; replace the title with a made-up one."
					query={titleQuery}
				>
					<div className="space-y-3">
						<div className="rounded-lg border bg-muted/30 p-3 text-sm leading-6">
							<p>
								<strong>Fixed content:</strong> backend resume, skills, required
								backend skills, and job responsibilities.
							</p>
							<p className="mt-1">
								<strong>Changed field:</strong> job_position_name only.
							</p>
						</div>
						{titleResults?.map((item) => (
							<ScoreResult key={item.name} item={item} />
						))}
						{titleResults && (
							<ComparisonNote>
								The v2 model treats job_position_name as context only; it is not
								a scoring feature. This is a useful limitation to know: changing
								a title alone should not change the result.
							</ComparisonNote>
						)}
					</div>
				</ScenarioCard>
			</div>
		</main>
	);
}
