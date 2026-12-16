import { createFileRoute } from "@tanstack/react-router";
import { validateCatalogSearch } from "#/lib/catalog-search";
import { Workspace } from "../pages/WorkspacePage";

export const Route = createFileRoute("/")({
	validateSearch: validateCatalogSearch,
	component: Workspace,
});
