import { Check, Sparkles } from "lucide-react";
import type { MatchResponse } from "#/client";
import { Badge } from "#/components/ui/badge";

export function MatchScoreCard({ score }: { score: MatchResponse }) {
	const breakdown = [
		{ label: "Semantic match", result: score.breakdown.semantic_match },
		{ label: "Skills match", result: score.breakdown.skills_match },
		{ label: "Education match", result: score.breakdown.education_match },
	];

	return (
		<div className="relative rounded-xl border-2 border-foreground bg-primary p-4 text-primary-foreground">
			<Sparkles
				aria-hidden="true"
				className="absolute top-3 right-3 size-4 opacity-80"
			/>
			<p className="text-[10px] font-bold uppercase tracking-[0.18em]">
				Match score
			</p>
			<div className="mt-1 flex items-end gap-1">
				<span className="text-5xl font-black leading-none">
					{(score.matched_score * 100).toFixed(1)}
				</span>
				<span className="mb-1 text-sm font-bold">%</span>
			</div>
			<Badge
				className="mt-3 border-primary-foreground/40 bg-primary-foreground text-primary"
				variant="outline"
			>
				<Check className="size-3" />
				{score.label} · {score.percentile.toFixed(1)}th percentile
			</Badge>
			<div className="mt-4 grid gap-2 border-t border-primary-foreground/30 pt-3 text-xs">
				{breakdown.map(({ label, result }) => (
					<div key={label} className="flex justify-between gap-2">
						<span>{label}</span>
						<span>
							{result.percentile === null || result.percentile === undefined
								? "Not evaluated"
								: `${result.percentile.toFixed(1)}th percentile`}
						</span>
					</div>
				))}
			</div>
			{score.warnings && score.warnings.length > 0 && (
				<ul className="mt-3 list-disc space-y-1 border-t border-primary-foreground/30 pt-3 pl-4 text-xs">
					{score.warnings.map((warning) => (
						<li key={warning}>{warning}</li>
					))}
				</ul>
			)}
		</div>
	);
}
