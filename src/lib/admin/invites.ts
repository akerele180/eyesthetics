/**
 * One-time admin invite links. Server only.
 * The raw token appears only in the link; the database keeps its SHA-256 hash,
 * so a database leak can't be turned into working invite links.
 */

import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { and, eq, gt, isNull } from "drizzle-orm";

import { db } from "@/db";
import { adminInvites, adminUsers } from "@/db/schema";

export const INVITE_TTL_HOURS = 24;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createInvite(userId: string, createdBy: string | null) {
  const token = randomBytes(32).toString("base64url");
  await db.insert(adminInvites).values({
    userId,
    tokenHash: hash(token),
    expiresAt: new Date(Date.now() + INVITE_TTL_HOURS * 3600_000),
    createdBy,
  });
  return token;
}

export async function findValidInvite(token: string) {
  const [row] = await db
    .select({ invite: adminInvites, user: adminUsers })
    .from(adminInvites)
    .innerJoin(adminUsers, eq(adminInvites.userId, adminUsers.id))
    .where(
      and(
        eq(adminInvites.tokenHash, hash(token)),
        isNull(adminInvites.usedAt),
        gt(adminInvites.expiresAt, new Date()),
      ),
    );
  return row ?? null;
}

/** Marks the invite used. Returns false if it was already used or expired (single use, race-safe). */
export async function consumeInvite(token: string) {
  const used = await db
    .update(adminInvites)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(adminInvites.tokenHash, hash(token)),
        isNull(adminInvites.usedAt),
        gt(adminInvites.expiresAt, new Date()),
      ),
    )
    .returning({ id: adminInvites.id });
  return used.length > 0;
}
