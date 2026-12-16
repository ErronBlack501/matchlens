import type { JobDetail } from "#/client";
import { Alert, AlertDescription, AlertTitle } from "#/components/ui/alert";
import { Button } from "#/components/ui/button";
import { Dialog, DialogContent } from "#/components/ui/dialog";
import {
	DetailPanel,
	JobDetailsContent,
} from "#/components/workspace/WorkspacePieces";
import { getApiErrorMessage } from "#/lib/api-error";

type JobDetailsDialogProps = {
	open: boolean;
	job: JobDetail | undefined;
	isPending: boolean;
	isError: boolean;
	error: unknown;
	isSelected: boolean;
	onClose: () => void;
	onRetry: () => void;
	onSelect: () => void;
};

export function JobDetailsDialog({
	open,
	job,
	isPending,
	isError,
	error,
	isSelected,
	onClose,
	onRetry,
	onSelect,
}: JobDetailsDialogProps) {
	return (
		<Dialog
			open={open}
			onOpenChange={(isOpen) => {
				if (!isOpen) onClose();
			}}
		>
			<DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
				{isPending ? (
					<p className="py-10 text-center text-sm text-muted-foreground">
						Loading job details...
					</p>
				) : isError ? (
					<Alert variant="destructive">
						<AlertTitle>Could not load job details</AlertTitle>
						<AlertDescription className="flex flex-col items-start gap-2">
							{getApiErrorMessage(error)}
							<Button onClick={onRetry} size="sm" variant="outline">
								Retry
							</Button>
						</AlertDescription>
					</Alert>
				) : (
					job && (
						<DetailPanel
							title={job.title}
							description="Full details of the imported job"
							onSelect={onSelect}
							selected={isSelected}
						>
							<JobDetailsContent job={job} />
						</DetailPanel>
					)
				)}
			</DialogContent>
		</Dialog>
	);
}
