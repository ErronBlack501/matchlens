import { useQuery } from "@tanstack/react-query";
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { BookOpenText, Bot, FlaskConical, Sparkles } from "lucide-react";
import { healthHealthGet } from "#/client";
import { Badge } from "#/components/ui/badge";

export function AppShell() {
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const healthQuery = useQuery({
		queryKey: ["health"],
		queryFn: async () => {
			const { data } = await healthHealthGet({
				throwOnError: true,
			});
			return data;
		},
		refetchInterval: 30_000,
	});

	return (
		<div className="min-h-screen bg-background text-foreground">
			<header className="fixed inset-x-0 top-0 z-40 border-b border-border bg-card/95 backdrop-blur">
				<div className="mx-auto flex h-16 max-w-[1600px] items-center gap-4 px-4 sm:px-6">
					<Link
						to="/"
						className="flex items-center gap-3"
						aria-label="Resume Match Lab home"
					>
						<span className="flex size-10 items-center justify-center rounded-full border-2 border-foreground bg-primary text-primary-foreground shadow-[2px_2px_0_var(--foreground)]">
							<Bot className="size-5" />
						</span>
						<span className="leading-tight">
							<span className="block text-sm font-black tracking-tight">
								MATCH LAB
							</span>
							<span className="block text-[10px] font-semibold text-muted-foreground">
								MODEL EXPERIMENTS
							</span>
						</span>
					</Link>

					<nav
						className="ml-auto flex items-center gap-1 rounded-full border bg-background p-1"
						aria-label="Primary navigation"
					>
						<Link
							to="/"
							activeOptions={{ exact: true }}
							className={`flex h-9 items-center gap-2 rounded-full px-3 text-xs font-bold transition-colors ${
								pathname === "/" ||
								pathname.startsWith("/resume/") ||
								pathname.startsWith("/match-result/")
									? "bg-accent text-accent-foreground"
									: "text-muted-foreground hover:text-foreground"
							}`}
						>
							<FlaskConical className="size-4" />
							<span>Playtest</span>
						</Link>
						<Link
							to="/about"
							className={`flex h-9 items-center gap-2 rounded-full px-3 text-xs font-bold transition-colors ${
								pathname === "/about"
									? "bg-accent text-accent-foreground"
									: "text-muted-foreground hover:text-foreground"
							}`}
						>
							<BookOpenText className="size-4" />
							<span>About</span>
						</Link>
						<Link
							to="/examples"
							className={`flex h-9 items-center gap-2 rounded-full px-3 text-xs font-bold transition-colors ${
								pathname === "/examples"
									? "bg-accent text-accent-foreground"
									: "text-muted-foreground hover:text-foreground"
							}`}
						>
							<Sparkles className="size-4" />
							<span>Examples</span>
						</Link>
					</nav>

					<Badge
						className="hidden border-primary/30 bg-accent text-accent-foreground md:flex"
						variant="outline"
					>
						<span
							className={`size-2 rounded-full ${
								healthQuery.data?.model_loaded ? "bg-primary" : "bg-destructive"
							}`}
						/>
						{healthQuery.isError
							? "API unavailable"
							: healthQuery.data?.model_loaded
								? "Model online"
								: "Model loading"}
					</Badge>
				</div>
			</header>
			<Outlet />
		</div>
	);
}
