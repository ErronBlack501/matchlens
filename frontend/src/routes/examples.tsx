import { createFileRoute } from "@tanstack/react-router";
import { ExamplesPage } from "#/pages/ExamplesPage";

export const Route = createFileRoute("/examples")({
	component: ExamplesPage,
});
