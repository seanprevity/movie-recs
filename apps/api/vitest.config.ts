import { defineConfig } from "vitest/config";

// Load test settings (a local database, never production)
process.loadEnvFile(".env.test");

export default defineConfig({
  test: {},
});
