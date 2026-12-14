/**
 * Shopper sign-in: a second Better Auth instance, separate from admin. Server only.
 *
 * - Optional: guests still check out. An account keeps order history, saved
 *   addresses, favourites, a bag that follows you across devices, saved
 *   prescriptions and suggestions.
 * - No passwords. Sign in with a 6-digit code sent by email (Resend), with
 *   Google (only when GOOGLE_CLIENT_ID/SECRET are set), or with a passkey the
 *   shopper added from their account.
 * - Own tables (customers, customer_*), own endpoint (/api/shop-auth) and own
 *   cookie prefix ("eyes-shop"), so a shopper session is never an admin session.
 * - On every sign-in, earlier guest orders placed with the same (verified)
 *   email join the account.
 */

import "server-only";

import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins/email-otp";

import { db } from "@/db";
import {
  customerAccounts,
  customerPasskeys,
  customers,
  customerSessions,
  customerVerifications,
} from "@/db/schema";
import { linkGuestOrders } from "@/lib/account/link-orders";
import { sendSignInCode } from "@/lib/account/sign-in-email";
import { SITE_URL } from "@/lib/site";

export const CUSTOMER_COOKIE_PREFIX = "eyes-shop";
export const CUSTOMER_AUTH_PATH = "/api/shop-auth";

const baseURL = (process.env.BETTER_AUTH_URL ?? SITE_URL).replace(/\/$/, "");

export const googleSignInEnabled = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export const customerAuth = betterAuth({
  appName: "Eyesthetics",
  baseURL,
  basePath: CUSTOMER_AUTH_PATH,
  trustedOrigins: [baseURL],
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: customers,
      session: customerSessions,
      account: customerAccounts,
      verification: customerVerifications,
      passkey: customerPasskeys,
    },
  }),
  advanced: { cookiePrefix: CUSTOMER_COOKIE_PREFIX },
  session: {
    // Stay signed in for a month; refreshed at most daily while in use.
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  socialProviders: googleSignInEnabled()
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
          prompt: "select_account",
        },
      }
    : {},
  account: {
    // Google confirms the email, so signing in with Google joins an account first made with an email code.
    accountLinking: { enabled: true, trustedProviders: ["google"] },
  },
  rateLimit: {
    enabled: process.env.NODE_ENV === "production",
    window: 60,
    max: 60,
    customRules: {
      "/email-otp/send-verification-otp": { window: 60, max: 3 },
      "/sign-in/email-otp": { window: 60, max: 6 },
    },
  },
  databaseHooks: {
    session: {
      create: {
        after: async (session) => {
          await linkGuestOrders(session.userId);
        },
      },
    },
  },
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 10 * 60,
      allowedAttempts: 5,
      storeOTP: "hashed",
      sendVerificationOTP: async ({ email, otp, type }) => {
        if (type !== "sign-in") return;
        await sendSignInCode(email, otp);
      },
    }),
    passkey({
      rpID: new URL(baseURL).hostname,
      rpName: "Eyesthetics",
      origin: baseURL,
      authenticatorSelection: { residentKey: "required", userVerification: "preferred" },
    }),
    // Lets server actions set the session cookie. Must be last.
    nextCookies(),
  ],
});

export type CustomerSession = typeof customerAuth.$Infer.Session;
