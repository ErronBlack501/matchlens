import {
	BriefcaseBusiness,
	ChevronLeft,
	ChevronRight,
	Database,
	Search,
	UserRound,
} from "lucide-react";
import type { JobCard, ResumeCard } from "#/client";
import { Alert, AlertDescription, AlertTitle } from "#/components/ui/alert";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "#/components/ui/card";
import { Input } from "#/components/ui/input";
import {
	Pagination,
	PaginationContent,
	PaginationItem,
} from "#/components/ui/pagination";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/components/ui/select";
import { Skeleton } from "#/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "#/components/ui/tabs";
import type { CatalogEntry, CatalogType } from "#/components/workspace/types";
import {
	JobCardView,
	ResumeCardView,
} from "#/components/workspace/WorkspacePieces";
import { getApiErrorMessage } from "#/lib/api-error";

type DatasetExplorerProps = {
	catalog: CatalogType;
	search: string;
	page: number;
	pageSize: number;
	items: CatalogEntry[];
	categories: string[];
	totalRecords: number;
	totalPages: number;
	categoryFilter: string;
	sortBy: "id" | "category" | "title";
	sortOrder: "asc" | "desc";
	selectedResumeId: number | null;
	selectedJobId: number | null;
	isLoading: boolean;
	isError: boolean;
	isFetching: boolean;
	error: unknown;
	onSearchChange: (value: string) => void;
	onCategoryChange: (value: string) => void;
	onSortByChange: (value: string) => void;
	onSortOrderChange: (value: string) => void;
	onCatalogChange: (value: string) => void;
	onPageChange: (page: number) => void;
	onPageSizeChange: (value: string) => void;
	onRetry: () => void;
	onSelectResume: (resume: ResumeCard) => void;
	onSelectJob: (job: JobCard) => void;
	onOpenResume: (resume: ResumeCard) => void;
	onOpenJob: (job: JobCard) => void;
};

export function DatasetExplorer({
	catalog,
	search,
	page,
	pageSize,
	items,
	categories,
	totalRecords,
	totalPages,
	categoryFilter,
	sortBy,
	sortOrder,
	selectedResumeId,
	selectedJobId,
	isLoading,
	isError,
	isFetching,
	error,
	onSearchChange,
	onCategoryChange,
	onSortByChange,
	onSortOrderChange,
	onCatalogChange,
	onPageChange,
	onPageSizeChange,
	onRetry,
	onSelectResume,
	onSelectJob,
	onOpenResume,
	onOpenJob,
}: DatasetExplorerProps) {
	const skeletonKeys = ["one", "two", "three", "four"].slice(
		0,
		Math.min(pageSize, 4),
	);

	return (
		<Card className="overflow-hidden border-2 shadow-[5px_5px_0_var(--border)]">
			<CardHeader className="border-b bg-card pb-3">
				<div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
					<div>
						<div className="flex items-center gap-2">
							<span className="flex size-8 items-center justify-center rounded-full border-2 border-foreground bg-accent">
								<Database className="size-4" />
							</span>
							<CardTitle>Dataset explorer</CardTitle>
						</div>
						<CardDescription className="mt-1">
							Browse the imported records and choose a pair.
						</CardDescription>
					</div>
					<Tabs value={catalog} onValueChange={onCatalogChange}>
						<TabsList className="h-11 w-full rounded-full border bg-background p-1 sm:w-auto">
							<TabsTrigger
								value="resumes"
								className="gap-2 rounded-full px-4 aria-selected:bg-accent aria-selected:font-bold aria-selected:text-accent-foreground aria-selected:shadow-sm"
							>
								<UserRound className="size-4" />
								Resumes
							</TabsTrigger>
							<TabsTrigger
								value="jobs"
								className="gap-2 rounded-full px-4 aria-selected:bg-accent aria-selected:font-bold aria-selected:text-accent-foreground aria-selected:shadow-sm"
							>
								<BriefcaseBusiness className="size-4" />
								Jobs
							</TabsTrigger>
						</TabsList>
					</Tabs>
				</div>
				<div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-center">
					<div className="relative min-w-0 flex-1">
						<Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
						<Input
							aria-label={
								catalog === "resumes" ? "Search resumes" : "Search jobs"
							}
							className="h-11 pl-9"
							onChange={(event) => onSearchChange(event.target.value)}
							placeholder={
								catalog === "resumes"
									? "Search resumes..."
									: "Search job titles or skills..."
							}
							value={search}
						/>
					</div>
					{catalog === "resumes" && (
						<Select
							value={categoryFilter || "all"}
							onValueChange={(value) =>
								onCategoryChange(value === "all" ? "" : value)
							}
						>
							<SelectTrigger
								aria-label="Filter resumes by category"
								className="w-40"
							>
								<SelectValue placeholder="All categories" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All categories</SelectItem>
								{categories.map((category) => (
									<SelectItem key={category} value={category}>
										{category}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					)}
					<Select value={sortBy} onValueChange={onSortByChange}>
						<SelectTrigger aria-label="Sort records by" className="w-32">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{catalog === "resumes" ? (
								<>
									<SelectItem value="id">Sort by ID</SelectItem>
									<SelectItem value="category">Sort by category</SelectItem>
								</>
							) : (
								<>
									<SelectItem value="title">Sort by title</SelectItem>
									<SelectItem value="id">Sort by ID</SelectItem>
								</>
							)}
						</SelectContent>
					</Select>
					<Select value={sortOrder} onValueChange={onSortOrderChange}>
						<SelectTrigger aria-label="Sort order" className="w-32">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="asc">Ascending</SelectItem>
							<SelectItem value="desc">Descending</SelectItem>
						</SelectContent>
					</Select>
					<Badge variant="outline" className="h-11 justify-center px-4">
						{isLoading ? `Loading ${catalog}...` : `${totalRecords} records`}
					</Badge>
				</div>
			</CardHeader>

			<CardContent className="bg-muted/30 p-4 sm:p-5" aria-busy={isLoading}>
				{isLoading ? (
					<output className="block space-y-4" aria-live="polite">
						<p className="text-center text-sm text-muted-foreground">
							Loading {catalog}...
						</p>
						<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
							{skeletonKeys.map((key) => (
								<Card key={key} className="space-y-4 p-4">
									<Skeleton className="h-5 w-2/3" />
									<Skeleton className="h-4 w-1/3" />
									<Skeleton className="h-24 w-full" />
									<Skeleton className="h-9 w-full" />
								</Card>
							))}
						</div>
					</output>
				) : isError ? (
					<Alert variant="destructive">
						<AlertTitle>Could not load records</AlertTitle>
						<AlertDescription className="flex flex-col items-start gap-2">
							{getApiErrorMessage(error)}
							<Button onClick={onRetry} size="sm" variant="outline">
								Retry
							</Button>
						</AlertDescription>
					</Alert>
				) : items.length > 0 ? (
					<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
						{items.map((entry) =>
							entry.type === "resume" ? (
								<ResumeCardView
									key={entry.item.id}
									item={entry.item}
									selected={selectedResumeId === entry.item.id}
									onDetails={() => onOpenResume(entry.item)}
									onSelect={() => onSelectResume(entry.item)}
								/>
							) : (
								<JobCardView
									key={entry.item.id}
									item={entry.item}
									selected={selectedJobId === entry.item.id}
									onDetails={() => onOpenJob(entry.item)}
									onSelect={() => onSelectJob(entry.item)}
								/>
							),
						)}
					</div>
				) : (
					<div className="flex min-h-72 flex-col items-center justify-center rounded-xl border-2 border-dashed text-center">
						<Search className="mb-3 size-7 text-muted-foreground" />
						<p className="font-bold">No records found</p>
						<p className="mt-1 text-sm text-muted-foreground">
							Try another search term.
						</p>
					</div>
				)}
			</CardContent>

			<CardFooter className="flex-col gap-3 border-t sm:flex-row sm:justify-between">
				<div className="flex flex-wrap items-center gap-3">
					<div className="flex items-center gap-2">
						<span className="whitespace-nowrap text-xs font-medium text-muted-foreground">
							Rows per page
						</span>
						<Select value={String(pageSize)} onValueChange={onPageSizeChange}>
							<SelectTrigger
								aria-label="Rows per page"
								className="h-8 w-[72px]"
								size="sm"
							>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="4">4</SelectItem>
								<SelectItem value="8">8</SelectItem>
								<SelectItem value="12">12</SelectItem>
							</SelectContent>
						</Select>
					</div>
					<p className="whitespace-nowrap text-xs text-muted-foreground">
						Page {page} of {totalPages}
					</p>
				</div>
				<Pagination className="mx-0 w-auto">
					<PaginationContent>
						<PaginationItem>
							<Button
								aria-label="Previous page"
								disabled={page <= 1 || isFetching}
								onClick={() => onPageChange(Math.max(1, page - 1))}
								size="sm"
								variant="outline"
							>
								<ChevronLeft />
								Previous
							</Button>
						</PaginationItem>
						<PaginationItem>
							<Button
								aria-label="Next page"
								disabled={page >= totalPages || isFetching}
								onClick={() => onPageChange(Math.min(totalPages, page + 1))}
								size="sm"
								variant="outline"
							>
								Next
								<ChevronRight />
							</Button>
						</PaginationItem>
					</PaginationContent>
				</Pagination>
			</CardFooter>
		</Card>
	);
}
