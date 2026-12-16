import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";

import { tanstackRouter } from "@tanstack/router-plugin/vite";

import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const config = defineConfig({
	resolve: { tsconfigPaths: true },
	plugins: [
		devtools(),
		tailwindcss(),
		tanstackRouter({ target: "react", autoCodeSplitting: true }),
		viteReact(),
	],
	server: {
		proxy: {
			"/api": "http://127.0.0.1:8000",
			"/evaluate": "http://127.0.0.1:8000",
			"/predict": "http://127.0.0.1:8000",
			"/health": "http://127.0.0.1:8000",
		},
	},
});

export default config;
