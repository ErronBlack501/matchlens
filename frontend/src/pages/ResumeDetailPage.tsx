import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
	Link,
	useNavigate,
	useParams,
	useSearch,
} from "@tanstack/react-router";
import DOMPurify from "dompurify";
import {
	ArrowLeft,
	BriefcaseBusiness,
	ChevronLeft,
	ChevronRight,
	FileText,
	UserRound,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "#/components/ui/alert";
import { Button } from "#/components/ui/button";
import { Card } from "#/components/ui/card";
import { getApiErrorMessage } from "#/lib/api-error";
import { resumeDetailQueryOptions } from "#/lib/resume-queries";

export function ResumeDetailPage() {
	const { id } = useParams({ from: "/resume/$id" });
	const search = useSearch({ from: "/resume/$id" });
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const resumeId = Number(id);
	const isValidResumeId = Number.isInteger(resumeId) && resumeId > 0;
	const resumeQuery = useQuery({
		...resumeDetailQueryOptions(resumeId),
		enabled: isValidResumeId,
	});
	const resume = resumeQuery.data;
	const formattedResume = resume?.resume_html
		? DOMPurify.sanitize(resume.resume_html, {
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
			})
		: null;
	const resumeDocument = formattedResume
		? `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body>${formattedResume}</body>
</html>`
		: null;

	function navigateToResume(targetId: number) {
		void navigate({
			to: "/resume/$id",
			params: { id: String(targetId) },
			search,
		});
	}

	function prefetchResume(targetId: number | null | undefined) {
		if (targetId === null || targetId === undefined) return;
		void queryClient.prefetchQuery(resumeDetailQueryOptions(targetId));
	}

	if (resumeQuery.isPending) {
		return (
			<main className="page-enter mx-auto max-w-3xl px-4 pt-28 pb-12 sm:px-6">
				<p className="text-center text-sm text-muted-foreground">
					Loading resume...
				</p>
			</main>
		);
	}

	if (resumeQuery.isError || !resume) {
		return (
			<main className="page-enter mx-auto max-w-3xl px-4 pt-28 pb-12 sm:px-6">
				<Alert variant="destructive">
					<AlertTitle>Could not load resume</AlertTitle>
					<AlertDescription className="flex flex-col items-start gap-2">
						{getApiErrorMessage(resumeQuery.error)}
						<Button
							onClick={() => void resumeQuery.refetch()}
							size="sm"
							variant="outline"
						>
							Retry
						</Button>
					</AlertDescription>
				</Alert>
				<Button asChild className="mt-4" variant="outline">
					<Link to="/" search={search}>
						<ArrowLeft />
						Back to Playtest
					</Link>
				</Button>
			</main>
		);
	}

	return (
		<main className="page-enter mx-auto max-w-5xl px-4 pt-24 pb-12 sm:px-6 lg:px-8">
			<Button asChild variant="ghost" className="mb-5">
				<Link to="/" search={search}>
					<ArrowLeft />
					Back to Playtest
				</Link>
			</Button>

			<div className="relative">
				<Card className="overflow-hidden border-2 shadow-[5px_5px_0_var(--border)]">
					<div className="grid md:grid-cols-[250px_minmax(0,1fr)]">
						<aside className="flex flex-col gap-6 border-b bg-muted/40 p-6 md:border-r md:border-b-0">
							<div className="flex flex-col items-center text-center">
								<div
									role="img"
									aria-label="Profile photo unavailable"
									className="mb-4 flex size-28 items-center justify-center rounded-full border-4 border-card bg-accent text-primary ring-1 ring-border"
								>
									<UserRound className="size-14" />
								</div>
								<p className="text-xs font-semibold text-muted-foreground">
									DATASET RESUME
								</p>
								<h2 className="mt-3 text-xl font-black">
									Candidate #{String(resume.id).padStart(3, "0")}
								</h2>
								<p className="mt-1 text-sm text-muted-foreground">
									{resume.category}
								</p>
							</div>

							<div className="flex flex-col gap-3 border-t pt-5 text-sm">
								<p className="flex items-center gap-2 text-muted-foreground">
									<BriefcaseBusiness className="size-4 shrink-0 text-primary" />
									Resume #{resume.id}
								</p>
							</div>
						</aside>

						<div className="flex flex-col gap-7 p-6 sm:p-9">
							<header className="flex flex-wrap items-start justify-between gap-4 border-b pb-6">
								<div>
									<p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
										Curriculum vitae · Dataset
									</p>
									<h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
										Candidate #{String(resume.id).padStart(3, "0")}
									</h1>
									<p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
										{resume.category} · Resume #
										{String(resume.id).padStart(3, "0")}
									</p>
								</div>
								<nav
									aria-label="Resume navigation"
									className="flex shrink-0 items-center gap-2"
								>
									<Button
										aria-label="Previous resume"
										className="size-10 rounded-full"
										disabled={resume.previous_id == null}
										onClick={() => {
											if (resume.previous_id != null) {
												navigateToResume(resume.previous_id);
											}
										}}
										onPointerEnter={() => prefetchResume(resume.previous_id)}
										onFocus={() => prefetchResume(resume.previous_id)}
										size="icon"
										variant="outline"
									>
										<ChevronLeft className="size-5" />
									</Button>
									<Button
										aria-label="Next resume"
										className="size-10 rounded-full"
										disabled={resume.next_id == null}
										onClick={() => {
											if (resume.next_id != null) {
												navigateToResume(resume.next_id);
											}
										}}
										onPointerEnter={() => prefetchResume(resume.next_id)}
										onFocus={() => prefetchResume(resume.next_id)}
										size="icon"
										variant="outline"
									>
										<ChevronRight className="size-5" />
									</Button>
								</nav>
							</header>

							<section>
								<h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider">
									<FileText className="size-4 text-primary" />
									Resume
								</h2>
								{resumeDocument ? (
									<iframe
										className="h-[75vh] min-h-[640px] w-full rounded-md border bg-white"
										sandbox=""
										srcDoc={resumeDocument}
										title={`Formatted resume ${resume.id}`}
									/>
								) : (
									<pre className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
										{resume.resume_text}
									</pre>
								)}
							</section>

							<div className="mt-auto rounded-lg border border-dashed bg-muted/30 p-4 text-xs leading-5 text-muted-foreground">
								This formatted view is isolated from the application and
								external page resources are blocked.
							</div>
						</div>
					</div>
				</Card>
			</div>
		</main>
	);
}
