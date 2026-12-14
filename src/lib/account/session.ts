/**
 * Shopper session checks. Server only. Every account page and action calls
 * these itself; Proxy only does a quick cookie redirect.
 */

import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { customerAuth } from "@/lib/customer-auth";

export async function getCustomer() {
  return customerAuth.api.getSession({ headers: await headers() });
}

/** For pages: sends anyone not signed in to sign-in, then back here. */
export async function requireCustomer(returnTo = "/account") {
  const session = await getCustomer();
  if (!session) redirect(`/account/sign-in?next=${encodeURIComponent(returnTo)}`);
  return session;
}

/** For server actions and route handlers: throws instead of redirecting. */
export async function assertCustomer() {
  const session = await getCustomer();
  if (!session) throw new NotSignedIn();
  return session;
}

export class NotSignedIn extends Error {
  constructor() {
    super("Not signed in.");
  }
}
