import { Link } from "@tanstack/react-router";
import {
	ArrowRight,
	ChartNoAxesColumnIncreasing,
	FlaskConical,
	Lightbulb,
	Sparkles,
	Target,
} from "lucide-react";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "#/components/ui/card";

export function AboutPage() {
	return (
		<main className="page-enter mx-auto max-w-5xl px-4 pt-24 pb-12 sm:px-6 lg:px-8">
			<div className="mb-8 max-w-3xl">
				<Badge variant="outline" className="mb-4 gap-2">
					<FlaskConical className="size-3.5" />
					Product and model guide
				</Badge>
				<h1 className="text-4xl font-black tracking-tight sm:text-5xl">
					About <span className="text-primary">MatchLens v2</span>
				</h1>
				<p className="mt-4 text-base leading-7 text-muted-foreground">
					Resume Match Lab is the playtest interface for MatchLens v2, an
					experimental resume-to-job matching and ranking model. Explore how it
					compares resume content with a job description, and where its
					predictions still need improvement.
				</p>
				<Button className="mt-5" asChild>
					<Link to="/">
						<FlaskConical />
						Open the playtest
						<ArrowRight data-icon="inline-end" />
					</Link>
				</Button>
			</div>

			<div className="grid gap-4 md:grid-cols-2">
				<Card className="border-2">
					<CardHeader>
						<div className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
							<Target className="size-5" />
						</div>
						<CardTitle>What we’re building</CardTitle>
						<CardDescription>
							An experimental interface and model for resume-to-job matching.
						</CardDescription>
					</CardHeader>
					<CardContent className="text-sm leading-6 text-muted-foreground">
						<p>
							MatchLens v2 estimates how relevant a resume is to a particular
							job posting. In the Playtest, you can inspect sample records or
							bring your own text, then explore the model’s response and
							evidence.
						</p>
					</CardContent>
				</Card>

				<Card className="border-2">
					<CardHeader>
						<div className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
							<Sparkles className="size-5" />
						</div>
						<CardTitle>What MatchLens v2 looks at</CardTitle>
						<CardDescription>
							Three signals compare the candidate and the role.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<ul className="flex flex-col gap-3 text-sm leading-6">
							<li>
								<strong>Semantic similarity</strong>
								<span className="text-muted-foreground">
									{" "}
									between resume and job text, using sentence embeddings.
								</span>
							</li>
							<li>
								<strong>Education similarity</strong>
								<span className="text-muted-foreground">
									{" "}
									between candidate education and job requirements.
								</span>
							</li>
							<li>
								<strong>Soft skills coverage</strong>
								<span className="text-muted-foreground">
									{" "}
									using the closest semantic match for each requested skill.
								</span>
							</li>
						</ul>
					</CardContent>
				</Card>

				<Card className="border-2 md:col-span-2">
					<CardHeader>
						<div className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
							<ChartNoAxesColumnIncreasing className="size-5" />
						</div>
						<CardTitle>How to interpret the score</CardTitle>
						<CardDescription>
							The score is a ranking signal to investigate—not a hiring
							decision.
						</CardDescription>
					</CardHeader>
					<CardContent className="grid gap-6 text-sm leading-6 text-muted-foreground md:grid-cols-2">
						<div className="flex flex-col gap-3">
							<p>
								MatchLens v2 uses Ridge regression trained on within-job
								relative ranks, then calibrates its output to a 0–1 scale. Job
								titles are metadata and do not contribute to the score; the
								model evaluates the supplied content instead.
							</p>
							<p>
								A score is not a probability that someone will succeed or be
								hired. Calibrated scores are relatively compressed, so small
								score differences should not be treated as definitive.
							</p>
						</div>
						<div className="rounded-xl border bg-muted/40 p-4">
							<p className="mb-2 flex items-center gap-2 font-semibold text-foreground">
								<Lightbulb className="size-4 text-primary" />
								Current evidence and limits
							</p>
							<p>
								In the project’s internal blocked evaluation, MatchLens v2
								achieved a within-job Spearman correlation of 0.366 ± 0.093; a
								simple average of the three features scored 0.370 ± 0.093. The
								tested models did not significantly outperform that baseline.
							</p>
							<p className="mt-3">
								External validation showed a 0.706 correlation with one
								independent LLM-judgment dataset overall. Results on more
								datasets and specialized job sectors still need verification.
							</p>
						</div>
					</CardContent>
				</Card>

				<Card className="border-2 md:col-span-2">
					<CardHeader>
						<div className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
							<FlaskConical className="size-5" />
						</div>
						<CardTitle>What you can test</CardTitle>
						<CardDescription>
							Use the Playtest to explore MatchLens v2 and inspect sample
							records.
						</CardDescription>
					</CardHeader>
					<CardContent className="grid gap-3 sm:grid-cols-3">
						{[
							["Dataset records", "Browse example resumes and job postings."],
							[
								"Custom inputs",
								"Paste or import text to try new combinations.",
							],
							[
								"Model behavior",
								"Compare MatchLens v2 signals and inspect example cases.",
							],
						].map(([title, description]) => (
							<div key={title} className="rounded-xl border bg-muted/30 p-4">
								<p className="font-semibold">{title}</p>
								<p className="mt-1 text-sm leading-5 text-muted-foreground">
									{description}
								</p>
							</div>
						))}
						<Button asChild className="sm:col-span-3" variant="outline">
							<Link to="/examples">
								<Sparkles />
								Explore live MatchLens v2 examples
								<ArrowRight data-icon="inline-end" />
							</Link>
						</Button>
					</CardContent>
				</Card>
			</div>

			<p className="mt-6 flex items-start gap-2 text-xs leading-5 text-muted-foreground">
				<span className="mt-0.5 size-2 shrink-0 rounded-full bg-primary" />
				This project is an experimental tool. It should not be used as the sole
				basis for employment decisions.
			</p>
		</main>
	);
}
