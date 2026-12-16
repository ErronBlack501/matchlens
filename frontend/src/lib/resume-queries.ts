import { queryOptions } from "@tanstack/react-query";
import { getLibraryResumeApiLibraryResumesResumeIdGet } from "#/client";

export function resumeDetailQueryOptions(resumeId: number) {
	return queryOptions({
		queryKey: ["library", "resume", resumeId],
		queryFn: async ({ signal }) => {
			if (!Number.isInteger(resumeId) || resumeId < 1) {
				throw new Error("Resume ID must be a positive number.");
			}
			const { data } = await getLibraryResumeApiLibraryResumesResumeIdGet({
				path: { resume_id: resumeId },
				signal,
				throwOnError: true,
			});
			return data;
		},
	});
}
