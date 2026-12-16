import {
	evaluateEvaluatePost,
	getLibraryJobApiLibraryJobsJobIdGet,
	getLibraryResumeApiLibraryResumesResumeIdGet,
	type MatchRequest,
	type MatchResponse,
	predictPredictPost,
} from "#/client";

export type MatchSubmission =
	| {
			source: "dataset";
			resumeId: number;
			jobId: number;
			resumeLabel: string;
			jobLabel: string;
	  }
	| {
			source: "custom";
			request: MatchRequest;
			resumeLabel: string;
			jobLabel: string;
	  };

export type MatchResult = {
	score: MatchResponse;
	resumeLabel: string;
	jobLabel: string;
};

export type MatchInputField = {
	label: string;
	value: string | null;
	note?: string;
};

export type MatchInputs = {
	source: MatchSubmission["source"];
	resumeLabel: string;
	jobLabel: string;
	resumeHtml: string | null;
	resumeFields: MatchInputField[];
	jobFields: MatchInputField[];
};

const pendingMatches = new Map<string, MatchSubmission>();

export function createMatchRun(submission: MatchSubmission): string {
	const runId = crypto.randomUUID();
	pendingMatches.set(runId, submission);
	return runId;
}

export function getMatchSubmission(runId: string): MatchSubmission | undefined {
	return pendingMatches.get(runId);
}

export function clearMatchSubmission(runId: string): void {
	pendingMatches.delete(runId);
}

export async function executeMatch(
	submission: MatchSubmission,
	signal: AbortSignal,
): Promise<MatchResult> {
	let score: MatchResponse;

	if (submission.source === "dataset") {
		const { data } = await evaluateEvaluatePost({
			body: {
				resume_id: submission.resumeId,
				job_id: submission.jobId,
			},
			signal,
			throwOnError: true,
		});
		score = data;
	} else {
		const { data } = await predictPredictPost({
			body: submission.request,
			signal,
			throwOnError: true,
		});
		score = data;
	}

	return {
		score,
		resumeLabel: submission.resumeLabel,
		jobLabel: submission.jobLabel,
	};
}

export async function fetchMatchInputs(
	submission: MatchSubmission,
	signal: AbortSignal,
): Promise<MatchInputs> {
	if (submission.source === "custom") {
		const request = submission.request;
		return {
			source: "custom",
			resumeLabel: submission.resumeLabel,
			jobLabel: submission.jobLabel,
			resumeHtml: null,
			resumeFields: [
				{
					label: "Resume text (career_objective)",
					value: request.career_objective ?? null,
				},
				{
					label: "Candidate skills",
					value: request.skills?.join("\n") ?? null,
				},
				{
					label: "Candidate degrees",
					value: request.degree_names?.join("\n") ?? null,
				},
				{
					label: "Candidate fields of study",
					value: request.major_field_of_studies?.join("\n") ?? null,
				},
			],
			jobFields: [
				{
					label: "Required skills (skills_required)",
					value: request.skills_required ?? null,
				},
				{
					label: "Education requirements",
					value: request.educationaL_requirements ?? null,
				},
				{
					label: "Responsibilities",
					value: request["responsibilities.1"] ?? null,
				},
				{
					label: "Job title",
					value: request.job_position_name ?? null,
					note: "Provided for context; it does not affect the v2 score.",
				},
			],
		};
	}

	const [resumeResponse, jobResponse] = await Promise.all([
		getLibraryResumeApiLibraryResumesResumeIdGet({
			path: { resume_id: submission.resumeId },
			signal,
			throwOnError: true,
		}),
		getLibraryJobApiLibraryJobsJobIdGet({
			path: { job_id: submission.jobId },
			signal,
			throwOnError: true,
		}),
	]);
	const resume = resumeResponse.data;
	const job = jobResponse.data;

	return {
		source: "dataset",
		resumeLabel: `Resume #${resume.id} · ${resume.category}`,
		jobLabel: `Job #${job.id} · ${job.title}`,
		resumeHtml: resume.resume_html,
		resumeFields: [
			{
				label: "Resume text (career_objective)",
				value: resume.resume_text,
			},
		],
		jobFields: [
			{
				label: "Required skills (skills_required)",
				value: job.skills,
			},
			{
				label: "Education requirements",
				value: job.qualifications,
			},
			{
				label: "Responsibilities and description",
				value: [job.description, job.responsibilities]
					.filter(Boolean)
					.join(" "),
			},
			{
				label: "Job title",
				value: job.title,
				note: "Provided for context; it does not affect the v2 score.",
			},
		],
	};
}
