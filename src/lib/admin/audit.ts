/**
 * The admin audit log: who did what, when, from where. Server only.
 * Call recordAudit for every admin action. When ipAddress/userAgent aren't
 * passed, they're read from the current request (if there is one).
 */

import "server-only";

import { headers } from "next/headers";

import { db } from "@/db";
import { adminAuditLog } from "@/db/schema";

export type AuditActor = { id: string; email: string };

export async function requestMeta() {
  try {
    const h = await headers();
    const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || null;
    return { ipAddress: ip, userAgent: h.get("user-agent") };
  } catch {
    return { ipAddress: null, userAgent: null }; // not in a request (e.g. a script)
  }
}

export async function recordAudit(entry: {
  actor: AuditActor | null;
  action: string;
  targetType?: string;
  targetId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string | null;
  userAgent?: string | null;
}) {
  const meta = entry.ipAddress === undefined || entry.userAgent === undefined ? await requestMeta() : null;
  await db.insert(adminAuditLog).values({
    actorId: entry.actor?.id ?? null,
    actorEmail: entry.actor?.email ?? "system",
    action: entry.action,
    targetType: entry.targetType ?? null,
    targetId: entry.targetId ?? null,
    details: entry.details ?? null,
    ipAddress: entry.ipAddress ?? meta?.ipAddress ?? null,
    userAgent: entry.userAgent ?? meta?.userAgent ?? null,
  });
}
