import { defineConfig } from "@hey-api/openapi-ts"

export default defineConfig({
  input: process.env.OPENAPI_SPEC_URL ?? "http://127.0.0.1:8000/openapi.json",
  output: "src/client",
})
