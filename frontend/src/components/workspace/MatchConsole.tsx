import {
	ArrowRight,
	BriefcaseBusiness,
	LoaderCircle,
	RotateCcw,
	Sparkles,
	Target,
	UserRound,
	X,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "#/components/ui/alert";
import { Button } from "#/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "#/components/ui/card";

type MatchConsoleProps = {
	resumeLabel: string;
	jobLabel: string;
	canClearResume: boolean;
	canClearJob: boolean;
	hasResume: boolean;
	hasJob: boolean;
	isPending: boolean;
	startError: string | null;
	onClearResume: () => void;
	onClearJob: () => void;
	onReset: () => void;
	onRun: () => void;
};

export function MatchConsole({
	resumeLabel,
	jobLabel,
	canClearResume,
	canClearJob,
	hasResume,
	hasJob,
	isPending,
	startError,
	onClearResume,
	onClearJob,
	onReset,
	onRun,
}: MatchConsoleProps) {
	return (
		<aside
			className="xl:sticky xl:top-21 xl:h-fit"
			aria-label="Evaluation panel"
		>
			<Card className="overflow-hidden border-2 border-foreground bg-card py-0 shadow-[5px_5px_0_var(--foreground)]">
				<CardHeader className="rounded-t-[inherit] border-b bg-foreground px-4 py-3 text-background">
					<div className="flex items-center justify-between">
						<div className="flex items-center gap-2">
							<Target className="size-4" />
							<CardTitle className="text-sm text-background">
								MATCH CONSOLE
							</CardTitle>
						</div>
						<button
							type="button"
							aria-label="Reset experiment"
							onClick={onReset}
							className="flex size-8 items-center justify-center rounded-full border border-background/30 hover:bg-background/10"
						>
							<RotateCcw className="size-4" />
						</button>
					</div>
				</CardHeader>
				<CardContent className="flex flex-col gap-4 p-4">
					<SelectionSummary
						label="Resume"
						icon={<UserRound className="size-4" />}
						value={resumeLabel}
						canClear={canClearResume}
						onClear={onClearResume}
					/>
					<SelectionSummary
						label="Job"
						icon={<BriefcaseBusiness className="size-4" />}
						value={jobLabel}
						canClear={canClearJob}
						onClear={onClearJob}
					/>

					{startError && (
						<Alert variant="destructive">
							<AlertTitle>Could not open match results</AlertTitle>
							<AlertDescription>{startError}</AlertDescription>
						</Alert>
					)}

					<Button
						className="h-12 w-full text-sm font-black"
						disabled={!hasResume || !hasJob || isPending}
						onClick={onRun}
					>
						{isPending ? (
							<LoaderCircle className="size-4 animate-spin" />
						) : (
							<Sparkles className="size-4" />
						)}
						{isPending ? "Opening results..." : "Run match"}
						<ArrowRight data-icon="inline-end" className="ml-auto" />
					</Button>
				</CardContent>
			</Card>
		</aside>
	);
}

function SelectionSummary({
	label,
	icon,
	value,
	canClear,
	onClear,
}: {
	label: string;
	icon: React.ReactNode;
	value: string;
	canClear: boolean;
	onClear: () => void;
}) {
	return (
		<div className="grid grid-cols-[42px_minmax(0,1fr)_32px] items-center gap-3 rounded-lg border bg-muted/40 p-3">
			<span className="flex size-10 items-center justify-center rounded-full border border-primary/40 bg-accent text-primary">
				{icon}
			</span>
			<div className="min-w-0">
				<p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
					{label}
				</p>
				<p className="truncate text-sm font-bold">{value}</p>
			</div>
			{canClear && (
				<button
					type="button"
					aria-label={`Clear ${label.toLowerCase()}`}
					onClick={onClear}
				>
					<X className="size-4 text-muted-foreground" />
				</button>
			)}
		</div>
	);
}
