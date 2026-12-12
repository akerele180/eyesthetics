/**
 * drizzle-kit settings (the CLI that writes and runs migrations).
 * Reads DATABASE_URL from .env.local, the same file Next.js uses.
 */

import { existsSync } from "node:fs";

import { defineConfig } from "drizzle-kit";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  // Generated SQL migrations live here and are committed to git.
  out: "./drizzle",
  casing: "snake_case",
  dbCredentials: { url: process.env.DATABASE_URL! },
  strict: true,
  verbose: true,
});
