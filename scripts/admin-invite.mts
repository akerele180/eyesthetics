/**
 * Create an admin (if needed) and print a one-time invite link:
 *   npm run admin:invite -- you@example.com "Your Name"
 * The link registers their first passkey. It works once and expires in 24 hours.
 * Run it again to issue a fresh link (e.g. a lost phone, or the real domain).
 * Standalone: doesn't import the Next.js app (server-only modules).
 */

import { createHash, randomBytes } from "node:crypto";
import { existsSync } from "node:fs";

import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "../src/db/schema";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const [email, ...nameParts] = process.argv.slice(2);
const name = nameParts.join(" ").trim();
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name) {
  console.error('Usage: npm run admin:invite -- email@example.com "Full Name"');
  process.exit(1);
}
const base = (process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

const client = postgres(process.env.DATABASE_URL!, { max: 1 });
const db = drizzle(client, { schema, casing: "snake_case" });
const { adminUsers, adminInvites, adminAuditLog } = schema;

const normalised = email.toLowerCase();
let user = await db.query.adminUsers.findFirst({ where: eq(adminUsers.email, normalised) });
if (!user) {
  [user] = await db
    .insert(adminUsers)
    .values({ id: randomBytes(16).toString("hex"), email: normalised, name })
    .returning();
  console.log(`Created admin ${name} <${normalised}>.`);
} else {
  console.log(`Admin ${user.name} <${user.email}> already exists; issuing a new invite.`);
}

const token = randomBytes(32).toString("base64url");
await db.insert(adminInvites).values({
  userId: user.id,
  tokenHash: createHash("sha256").update(token).digest("hex"),
  expiresAt: new Date(Date.now() + 24 * 3600_000),
});
await db.insert(adminAuditLog).values({
  actorEmail: "command line",
  action: "admin.invite_created",
  targetType: "admin",
  targetId: user.id,
  details: { email: user.email, via: "cli" },
});

console.log(`\nOne-time invite link (expires in 24 hours, works once):\n\n  ${base}/admin/setup?token=${token}\n`);
console.log(`Open it on ${new URL(base).host}; passkeys only work on that address.`);
await client.end();
