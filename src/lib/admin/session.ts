/**
 * Admin access checks. Server only. Every admin page and server action calls
 * requireAdmin() itself (Proxy is not relied on for authorisation).
 */

import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

import type { AuditActor } from "./audit";

export async function getAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session ? { ...session, actor: { id: session.user.id, email: session.user.email } as AuditActor } : null;
}

/** For pages: sends anyone not signed in to the sign-in page. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/sign-in");
  return admin;
}

/** For server actions: throws instead of redirecting. */
export async function assertAdmin() {
  const admin = await getAdmin();
  if (!admin) throw new Error("Not signed in.");
  return admin;
}
