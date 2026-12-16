import { createFileRoute } from "@tanstack/react-router";
import { MatchResultPage } from "#/pages/MatchResultPage";

export const Route = createFileRoute("/match-result/$runId")({
	component: MatchResultPage,
});
