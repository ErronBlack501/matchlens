import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { ChevronRight, Database, FileText } from "lucide-react";
import { useState } from "react";
import {
	getLibraryJobApiLibraryJobsJobIdGet,
	type JobCard,
	listLibraryJobsApiLibraryJobsGet,
	listLibraryResumesApiLibraryResumesGet,
	type ResumeCard,
} from "#/client";
import { Tabs, TabsList, TabsTrigger } from "#/components/ui/tabs";
import { CustomExperimentForm } from "#/components/workspace/CustomExperimentForm";
import { DatasetExplorer } from "#/components/workspace/DatasetExplorer";
import { JobDetailsDialog } from "#/components/workspace/JobDetailsDialog";
import { MatchConsole } from "#/components/workspace/MatchConsole";
import type {
	CatalogType,
	DetailSelection,
	SourceType,
} from "#/components/workspace/types";
import { getApiErrorMessage } from "#/lib/api-error";
import {
	clearMatchSubmission,
	createMatchRun,
	type MatchSubmission,
} from "#/lib/match-flow";

export function Workspace() {
	const navigate = useNavigate();
	const routeSearch = useSearch({ from: "/" });
	const [source, setSource] = useState<SourceType>("dataset");
	const [catalog, setCatalog] = useState<CatalogType>("resumes");
	const [search, setSearch] = useState(routeSearch.q ?? "");
	const [page, setPage] = useState(routeSearch.page ?? 1);
	const [categoryFilter, setCategoryFilter] = useState(
		routeSearch.category ?? "",
	);
	const [sortBy, setSortBy] = useState<"id" | "category" | "title">(
		routeSearch.sort_by === "category" ? "category" : "id",
	);
	const [sortOrder, setSortOrder] = useState<"asc" | "desc">(
		routeSearch.sort_order ?? "asc",
	);
	const [selectedResume, setSelectedResume] = useState<ResumeCard | null>(null);
	const [selectedJob, setSelectedJob] = useState<JobCard | null>(null);
	const [customResume, setCustomResume] = useState("");
	const [customJob, setCustomJob] = useState("");
	const [isStartingMatch, setIsStartingMatch] = useState(false);
	const [startError, setStartError] = useState<string | null>(null);
	const [detail, setDetail] = useState<DetailSelection>(null);
	const [pageSize, setPageSize] = useState(routeSearch.page_size ?? 8);

	const catalogQuery = useQuery({
		queryKey: [
			"library",
			catalog,
			search.trim(),
			categoryFilter,
			sortBy,
			sortOrder,
			page,
			pageSize,
		],
		queryFn: async ({ signal }) => {
			if (catalog === "resumes") {
				const { data } = await listLibraryResumesApiLibraryResumesGet({
					query: {
						q: search.trim(),
						category: categoryFilter || undefined,
						page,
						page_size: pageSize,
						sort_by: sortBy === "category" ? "category" : "id",
						sort_order: sortOrder,
					},
					signal,
					throwOnError: true,
				});
				return {
					items: data.items.map((item) => ({
						type: "resume" as const,
						item,
					})),
					total: data.total,
					categories: data.categories,
				};
			}

			const { data } = await listLibraryJobsApiLibraryJobsGet({
				query: {
					q: search.trim(),
					page,
					page_size: pageSize,
					sort_by: sortBy === "id" ? "id" : "title",
					sort_order: sortOrder,
				},
				signal,
				throwOnError: true,
			});
			return {
				items: data.items.map((item) => ({ type: "job" as const, item })),
				total: data.total,
				categories: [],
			};
		},
		placeholderData: keepPreviousData,
	});

	const selectedJobId = detail?.type === "jobs" ? detail.id : null;
	const jobDetailQuery = useQuery({
		queryKey: ["library", "job", selectedJobId],
		queryFn: async ({ signal }) => {
			if (selectedJobId === null) throw new Error("No job selected.");
			const { data } = await getLibraryJobApiLibraryJobsJobIdGet({
				path: { job_id: selectedJobId },
				signal,
				throwOnError: true,
			});
			return data;
		},
		enabled: selectedJobId !== null,
	});

	const visibleItems = catalogQuery.isPlaceholderData
		? []
		: (catalogQuery.data?.items ?? []);
	const totalRecords = catalogQuery.data?.total ?? 0;
	const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
	const hasResume =
		source === "dataset"
			? selectedResume !== null
			: customResume.trim().length > 20;
	const hasJob =
		source === "dataset" ? selectedJob !== null : customJob.trim().length > 20;

	function changeSource(value: string) {
		if (value !== "dataset" && value !== "custom") return;
		setSource(value);
	}

	function changeCatalog(value: string) {
		if (value !== "resumes" && value !== "jobs") return;
		setCatalog(value);
		setPage(1);
		setSearch("");
		setCategoryFilter("");
		setSortBy(value === "resumes" ? "id" : "title");
		setSortOrder("asc");
	}

	function changeSortBy(value: string) {
		if (catalog === "resumes") {
			if (value !== "id" && value !== "category") return;
			setSortBy(value);
		} else {
			if (value !== "id" && value !== "title") return;
			setSortBy(value);
		}
		setPage(1);
	}

	function changePageSize(value: string) {
		const nextPageSize = Number(value);
		if (![4, 8, 12].includes(nextPageSize)) return;
		setPageSize(nextPageSize);
		setPage(1);
	}

	function resetSelection() {
		setSelectedResume(null);
		setSelectedJob(null);
		setCustomResume("");
		setCustomJob("");
	}

	function toggleResume(resume: ResumeCard) {
		setSelectedResume((current) => (current?.id === resume.id ? null : resume));
	}

	function toggleJob(job: JobCard) {
		setSelectedJob((current) => (current?.id === job.id ? null : job));
	}

	function runEvaluation() {
		if (!hasResume || !hasJob || isStartingMatch) return;

		let submission: MatchSubmission;
		if (source === "dataset") {
			if (!selectedResume || !selectedJob) return;
			submission = {
				source,
				resumeId: selectedResume.id,
				jobId: selectedJob.id,
				resumeLabel,
				jobLabel,
			};
		} else {
			submission = {
				source,
				request: {
					career_objective: customResume.trim(),
					"responsibilities.1": customJob.trim(),
				},
				resumeLabel,
				jobLabel,
			};
		}
		const runId = createMatchRun(submission);
		setIsStartingMatch(true);
		setStartError(null);
		void navigate({
			to: "/match-result/$runId",
			params: { runId },
		}).catch((error: unknown) => {
			clearMatchSubmission(runId);
			setIsStartingMatch(false);
			setStartError(getApiErrorMessage(error));
		});
	}

	async function importText(file: File, target: "resume" | "job") {
		const text = await file.text();
		if (target === "resume") setCustomResume(text);
		else setCustomJob(text);
	}

	const resumeLabel =
		source === "custom"
			? customResume.trim()
				? "Custom text ready"
				: "Waiting for text"
			: (selectedResume?.category ?? "Not selected");
	const jobLabel =
		source === "custom"
			? customJob.trim()
				? "Custom text ready"
				: "Waiting for text"
			: (selectedJob?.title ?? "Not selected");

	return (
		<>
			<main className="page-enter mx-auto max-w-[1600px] px-4 pt-20 pb-10 sm:px-6 lg:px-8">
				<div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
					<div>
						<div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">
							<span>AI Testing Console</span>
							<ChevronRight className="size-3" />
							<span className="text-foreground">Match experiment</span>
						</div>
						<h1 className="text-3xl font-black tracking-tight sm:text-4xl">
							Test the <span className="text-primary">matching model</span>
						</h1>
					</div>
					<Tabs value={source} onValueChange={changeSource}>
						<TabsList className="h-11 w-full rounded-full border bg-background p-1 sm:w-auto">
							<TabsTrigger
								value="dataset"
								className="gap-2 rounded-full px-4 aria-selected:bg-accent aria-selected:font-bold aria-selected:text-accent-foreground aria-selected:shadow-sm"
							>
								<Database className="size-4" />
								Use datasets
							</TabsTrigger>
							<TabsTrigger
								value="custom"
								className="gap-2 rounded-full px-4 aria-selected:bg-accent aria-selected:font-bold aria-selected:text-accent-foreground aria-selected:shadow-sm"
							>
								<FileText className="size-4" />
								Write your own
							</TabsTrigger>
						</TabsList>
					</Tabs>
				</div>

				<div
					id="experiment"
					className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]"
				>
					<section
						id="library"
						aria-label="Experiment input"
						className="min-w-0"
					>
						{source === "dataset" ? (
							<DatasetExplorer
								catalog={catalog}
								search={search}
								page={page}
								pageSize={pageSize}
								items={visibleItems}
								categories={catalogQuery.data?.categories ?? []}
								totalRecords={totalRecords}
								totalPages={totalPages}
								categoryFilter={categoryFilter}
								sortBy={
									catalog === "resumes"
										? sortBy
										: sortBy === "id"
											? "id"
											: "title"
								}
								sortOrder={sortOrder}
								selectedResumeId={selectedResume?.id ?? null}
								selectedJobId={selectedJob?.id ?? null}
								isLoading={
									catalogQuery.isPending || catalogQuery.isPlaceholderData
								}
								isError={catalogQuery.isError}
								isFetching={catalogQuery.isFetching}
								error={catalogQuery.error}
								onSearchChange={(value) => {
									setSearch(value);
									setPage(1);
								}}
								onCategoryChange={(value) => {
									setCategoryFilter(value);
									setPage(1);
								}}
								onSortByChange={changeSortBy}
								onSortOrderChange={(value) => {
									if (value !== "asc" && value !== "desc") return;
									setSortOrder(value);
									setPage(1);
								}}
								onCatalogChange={changeCatalog}
								onPageChange={setPage}
								onPageSizeChange={changePageSize}
								onRetry={() => void catalogQuery.refetch()}
								onSelectResume={toggleResume}
								onSelectJob={toggleJob}
								onOpenResume={(resume) =>
									navigate({
										to: "/resume/$id",
										params: { id: String(resume.id) },
										search: {
											q: search.trim(),
											page,
											page_size: pageSize,
											category: categoryFilter || undefined,
											sort_by: sortBy === "title" ? "id" : sortBy,
											sort_order: sortOrder,
										},
									})
								}
								onOpenJob={(job) => setDetail({ type: "jobs", id: job.id })}
							/>
						) : (
							<CustomExperimentForm
								resume={customResume}
								job={customJob}
								onResumeChange={(value) => {
									setCustomResume(value);
								}}
								onJobChange={(value) => {
									setCustomJob(value);
								}}
								onResumeImport={(file) => importText(file, "resume")}
								onJobImport={(file) => importText(file, "job")}
							/>
						)}
					</section>

					<MatchConsole
						resumeLabel={resumeLabel}
						jobLabel={jobLabel}
						canClearResume={
							source === "dataset"
								? selectedResume !== null
								: Boolean(customResume.trim())
						}
						canClearJob={
							source === "dataset"
								? selectedJob !== null
								: Boolean(customJob.trim())
						}
						hasResume={hasResume}
						hasJob={hasJob}
						isPending={isStartingMatch}
						startError={startError}
						onClearResume={() =>
							source === "dataset"
								? setSelectedResume(null)
								: setCustomResume("")
						}
						onClearJob={() =>
							source === "dataset" ? setSelectedJob(null) : setCustomJob("")
						}
						onReset={resetSelection}
						onRun={runEvaluation}
					/>
				</div>
			</main>

			<JobDetailsDialog
				open={detail?.type === "jobs"}
				job={jobDetailQuery.data}
				isPending={jobDetailQuery.isPending}
				isError={jobDetailQuery.isError}
				error={jobDetailQuery.error}
				isSelected={selectedJob?.id === jobDetailQuery.data?.id}
				onClose={() => setDetail(null)}
				onRetry={() => void jobDetailQuery.refetch()}
				onSelect={() => {
					const job = jobDetailQuery.data;
					if (!job) return;
					toggleJob({
						id: job.id,
						title: job.title,
						excerpt: job.description.slice(0, 280),
					});
					setSource("dataset");
					setCatalog("jobs");
					setDetail(null);
				}}
			/>
		</>
	);
}
