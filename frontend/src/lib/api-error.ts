export function getApiErrorMessage(error: unknown): string {
	if (error instanceof Error) return error.message;
	if (typeof error === "string") return error;
	if (typeof error === "object" && error !== null && "detail" in error) {
		const detail = error.detail;
		if (typeof detail === "string") return detail;
	}
	return "The API request failed. Please try again.";
}
