import {
	ArrowRight,
	BriefcaseBusiness,
	Check,
	Eye,
	Upload,
	UserRound,
} from "lucide-react";
import type { ReactNode } from "react";
import type { JobCard, JobDetail, ResumeCard } from "#/client";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
	CardTitle,
} from "#/components/ui/card";
import {
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "#/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "#/components/ui/field";
import { Textarea } from "#/components/ui/textarea";

function CustomInput({
	label,
	icon,
	value,
	onChange,
	onImport,
	placeholder,
}: {
	label: string;
	icon: ReactNode;
	value: string;
	onChange: (value: string) => void;
	onImport: (file: File) => void;
	placeholder: string;
}) {
	return (
		<Field>
			<div className="flex items-center justify-between">
				<FieldLabel
					htmlFor={`custom-${label}`}
					className="flex items-center gap-2"
				>
					{icon}
					{label}
				</FieldLabel>
				<label className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-md border bg-background px-2.5 text-xs font-bold hover:bg-muted">
					<Upload className="size-3" />
					Import .txt
					<input
						type="file"
						accept=".txt,.md,text/plain,text/markdown"
						className="hidden"
						onChange={(event) => {
							const file = event.target.files?.[0];
							if (file) onImport(file);
							event.currentTarget.value = "";
						}}
					/>
				</label>
			</div>
			<Textarea
				id={`custom-${label}`}
				className="min-h-64 resize-y rounded-xl bg-muted/30 p-4 text-sm leading-6"
				value={value}
				onChange={(event) => onChange(event.target.value)}
				placeholder={placeholder}
			/>
			<FieldDescription>
				{value.length} characters · minimum 21 characters
			</FieldDescription>
		</Field>
	);
}

function ResumeCardView({
	item,
	selected,
	onDetails,
	onSelect,
}: {
	item: ResumeCard;
	selected: boolean;
	onDetails: () => void;
	onSelect: () => void;
}) {
	return (
		<Card
			className={`group relative h-full gap-0 overflow-hidden border shadow-none transition hover:-translate-y-1 hover:shadow-[3px_3px_0_var(--foreground)] ${selected ? "border-2 border-primary ring-2 ring-primary/15" : ""}`}
		>
			<button
				type="button"
				aria-label={`Open resume details for ${item.category}, sample ${item.id}`}
				className="absolute inset-0 z-10 rounded-xl"
				onClick={onDetails}
			/>
			<CardHeader className="border-b bg-card pb-3">
				<div className="flex items-center justify-between">
					<Badge variant="outline" className="max-w-[72%] truncate text-sm">
						{item.category}
					</Badge>
					<span className="font-mono text-xs font-bold text-muted-foreground">
						#{String(item.id).padStart(3, "0")}
					</span>
				</div>
				<CardTitle className="mt-2 line-clamp-1 text-base">
					{item.category} Profile
				</CardTitle>
			</CardHeader>
			<CardContent className="flex-1 p-4">
				<p className="line-clamp-4 text-base leading-6 text-muted-foreground">
					{item.excerpt}
				</p>
			</CardContent>
			<CardFooter className="gap-2 border-t p-3">
				<Button
					className="relative z-20 flex-1"
					onClick={(event) => {
						event.stopPropagation();
						onSelect();
					}}
					size="sm"
					variant={selected ? "secondary" : "default"}
				>
					{selected ? <Check /> : <UserRound />}
					{selected ? "Selected" : "Select"}
				</Button>
				<Button
					aria-label={`View resume ${item.id}`}
					className="relative z-20"
					onClick={(event) => {
						event.stopPropagation();
						onDetails();
					}}
					size="icon-sm"
					variant="outline"
				>
					<Eye />
				</Button>
			</CardFooter>
		</Card>
	);
}

function JobCardView({
	item,
	selected,
	onDetails,
	onSelect,
}: {
	item: JobCard;
	selected: boolean;
	onDetails: () => void;
	onSelect: () => void;
}) {
	return (
		<Card
			className={`group relative h-full gap-0 overflow-hidden border shadow-none transition hover:-translate-y-1 hover:shadow-[3px_3px_0_var(--foreground)] ${selected ? "border-2 border-primary ring-2 ring-primary/15" : ""}`}
		>
			<button
				type="button"
				aria-label={`Open job details for ${item.title}`}
				className="absolute inset-0 z-10 rounded-xl"
				onClick={onDetails}
			/>
			<CardHeader className="border-b bg-card pb-3">
				<div className="flex items-center justify-between">
					<Badge variant="secondary" className="text-sm">
						Job listing
					</Badge>
					<span className="font-mono text-xs font-bold text-muted-foreground">
						#{String(item.id).padStart(3, "0")}
					</span>
				</div>
				<CardTitle className="mt-2 line-clamp-2 min-h-10 text-base">
					{item.title}
				</CardTitle>
			</CardHeader>
			<CardContent className="flex-1 p-4">
				<p className="line-clamp-4 text-base leading-6 text-muted-foreground">
					{item.excerpt}
				</p>
			</CardContent>
			<CardFooter className="gap-2 border-t p-3">
				<Button
					className="relative z-20 flex-1"
					onClick={(event) => {
						event.stopPropagation();
						onSelect();
					}}
					size="sm"
					variant={selected ? "secondary" : "default"}
				>
					{selected ? <Check /> : <BriefcaseBusiness />}
					{selected ? "Selected" : "Select"}
				</Button>
				<Button
					aria-label={`View job ${item.id}`}
					className="relative z-20"
					onClick={(event) => {
						event.stopPropagation();
						onDetails();
					}}
					size="icon-sm"
					variant="outline"
				>
					<Eye />
				</Button>
			</CardFooter>
		</Card>
	);
}

function DetailPanel({
	title,
	description,
	selected,
	onSelect,
	children,
}: {
	title: string;
	description: string;
	selected: boolean;
	onSelect: () => void;
	children: ReactNode;
}) {
	return (
		<>
			<DialogHeader className="pr-8">
				<DialogTitle className="text-xl">{title}</DialogTitle>
				<DialogDescription>{description}</DialogDescription>
			</DialogHeader>
			<div className="min-h-40 rounded-xl border bg-muted/30 p-4 text-sm leading-7">
				{children}
			</div>
			<div className="flex justify-end">
				<Button
					disabled={selected}
					onClick={onSelect}
					variant={selected ? "secondary" : "default"}
				>
					{selected ? <Check /> : <ArrowRight />}
					{selected ? "Already selected" : "Use for matching"}
				</Button>
			</div>
		</>
	);
}

function JobDetailsContent({ job }: { job: JobDetail }) {
	const sections = [
		["Description", job.description],
		["Required skills", job.skills],
		["Qualifications", job.qualifications],
		["Responsibilities", job.responsibilities],
	].filter((section): section is [string, string] =>
		Boolean(section[1]?.trim()),
	);

	return (
		<div className="space-y-5">
			{sections.map(([title, content]) => (
				<section key={title}>
					<h3 className="mb-1 font-semibold">{title}</h3>
					<p className="whitespace-pre-wrap text-muted-foreground">{content}</p>
				</section>
			))}
		</div>
	);
}

export {
	CustomInput,
	DetailPanel,
	JobCardView,
	JobDetailsContent,
	ResumeCardView,
};
