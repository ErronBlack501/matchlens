import { BriefcaseBusiness, UserRound, Zap } from "lucide-react";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "#/components/ui/card";
import { CustomInput } from "#/components/workspace/WorkspacePieces";

type CustomExperimentFormProps = {
	resume: string;
	job: string;
	onResumeChange: (value: string) => void;
	onJobChange: (value: string) => void;
	onResumeImport: (file: File) => void;
	onJobImport: (file: File) => void;
};

export function CustomExperimentForm({
	resume,
	job,
	onResumeChange,
	onJobChange,
	onResumeImport,
	onJobImport,
}: CustomExperimentFormProps) {
	return (
		<Card className="border-2 shadow-[5px_5px_0_var(--border)]">
			<CardHeader className="border-b">
				<div className="flex items-center gap-3">
					<span className="flex size-9 items-center justify-center rounded-full border-2 border-foreground bg-accent">
						<Zap className="size-4" />
					</span>
					<div>
						<CardTitle>Custom experiment</CardTitle>
						<CardDescription>
							Paste or import a resume and a job description.
						</CardDescription>
					</div>
				</div>
			</CardHeader>
			<CardContent className="grid gap-5 p-5 lg:grid-cols-2">
				<CustomInput
					label="Resume"
					icon={<UserRound className="size-4" />}
					value={resume}
					onChange={onResumeChange}
					onImport={onResumeImport}
					placeholder="Paste candidate experience, skills, education, certifications..."
				/>
				<CustomInput
					label="Job description"
					icon={<BriefcaseBusiness className="size-4" />}
					value={job}
					onChange={onJobChange}
					onImport={onJobImport}
					placeholder="Paste responsibilities, required skills, qualifications..."
				/>
			</CardContent>
		</Card>
	);
}
