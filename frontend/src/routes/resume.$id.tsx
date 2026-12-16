import { createFileRoute } from "@tanstack/react-router";
import { validateCatalogSearch } from "#/lib/catalog-search";
import { ResumeDetailPage } from "../pages/ResumeDetailPage";

export const Route = createFileRoute("/resume/$id")({
	validateSearch: validateCatalogSearch,
	component: ResumeDetailPage,
});
