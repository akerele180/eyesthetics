/**
 * Admin sign-in: Better Auth with passkeys only. Server only.
 *
 * - No passwords, no email links, no public sign-up. Admin accounts are made by
 *   `npm run admin:invite` (or an admin on the Team page), which also issues a
 *   one-time invite link. Opening it registers the person's first passkey
 *   (Face ID, fingerprint or device PIN) and signs them in.
 * - Passkeys are tied to the host in BETTER_AUTH_URL (the relying party ID).
 * - Every sign-in and passkey registration is written to admin_audit_log.
 */

import "server-only";

import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import {
  adminAccounts,
  adminPasskeys,
  adminSessions,
  adminUsers,
  adminVerifications,
} from "@/db/schema";
import { recordAudit } from "@/lib/admin/audit";
import { consumeInvite, findValidInvite } from "@/lib/admin/invites";
import { SITE_URL } from "@/lib/site";

const baseURL = (process.env.BETTER_AUTH_URL ?? SITE_URL).replace(/\/$/, "");
const rpID = new URL(baseURL).hostname;

export const auth = betterAuth({
  appName: "Eyesthetics admin",
  baseURL,
  basePath: "/api/auth",
  trustedOrigins: [baseURL],
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: adminUsers,
      session: adminSessions,
      account: adminAccounts,
      verification: adminVerifications,
      passkey: adminPasskeys,
    },
  }),
  session: {
    // A working day; refreshed at most hourly while in use.
    expiresIn: 60 * 60 * 12,
    updateAge: 60 * 60,
  },
  databaseHooks: {
    session: {
      create: {
        after: async (session) => {
          const user = await db.query.adminUsers.findFirst({ where: eq(adminUsers.id, session.userId) });
          await recordAudit({
            actor: { id: session.userId, email: user?.email ?? "unknown" },
            action: "auth.sign_in",
            ipAddress: session.ipAddress ?? null,
            userAgent: session.userAgent ?? null,
          });
        },
      },
    },
  },
  plugins: [
    passkey({
      rpID,
      rpName: "Eyesthetics admin",
      origin: baseURL,
      authenticatorSelection: { residentKey: "required", userVerification: "required" },
      registration: {
        // Signed-in admins can add more devices. Without a session, a valid
        // one-time invite token (sent as `context`) is the only way in.
        requireSession: false,
        resolveUser: async ({ context }) => {
          const invite = context ? await findValidInvite(context) : null;
          if (!invite) throw new APIError("UNAUTHORIZED", { message: "This invite link is invalid, used or expired." });
          return { id: invite.user.id, name: invite.user.email, displayName: invite.user.name };
        },
        afterVerification: async ({ user, context }) => {
          if (context) {
            const used = await consumeInvite(context);
            if (!used) throw new APIError("UNAUTHORIZED", { message: "This invite link has already been used." });
          }
          const account = await db.query.adminUsers.findFirst({ where: eq(adminUsers.id, user.id) });
          await recordAudit({
            actor: { id: user.id, email: account?.email ?? user.name },
            action: context ? "auth.passkey_registered_from_invite" : "auth.passkey_added",
          });
        },
      },
    }),
    // Lets server actions set the session cookie. Must be last.
    nextCookies(),
  ],
});

export type AdminSession = typeof auth.$Infer.Session;
