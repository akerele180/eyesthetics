"use client";

/** Browser side of shopper sign-in. Separate from the admin client (src/lib/auth-client.ts). */
import { passkeyClient } from "@better-auth/passkey/client";
import { createAuthClient } from "better-auth/react";
import { emailOTPClient } from "better-auth/client/plugins";

export const customerAuthClient = createAuthClient({
  basePath: "/api/shop-auth",
  plugins: [emailOTPClient(), passkeyClient()],
});
