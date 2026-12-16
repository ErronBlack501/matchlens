export type CatalogSearch = {
	q?: string;
	page?: number;
	page_size?: number;
	category?: string;
	sort_by?: "id" | "category" | "title";
	sort_order?: "asc" | "desc";
};

function positiveInteger(value: unknown, fallback: number): number {
	const parsed = Number(value);
	return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function validateCatalogSearch(
	search: Record<string, unknown>,
): CatalogSearch {
	const pageSize = positiveInteger(search.page_size, 8);

	return {
		q: typeof search.q === "string" ? search.q : "",
		page: positiveInteger(search.page, 1),
		page_size: [4, 8, 12].includes(pageSize) ? pageSize : 8,
		category: typeof search.category === "string" ? search.category : undefined,
		sort_by:
			search.sort_by === "id" ||
			search.sort_by === "category" ||
			search.sort_by === "title"
				? search.sort_by
				: undefined,
		sort_order: search.sort_order === "desc" ? "desc" : "asc",
	};
}
