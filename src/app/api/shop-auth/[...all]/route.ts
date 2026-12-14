/** Shopper sign-in endpoints (email code, Google, passkey, session, sign-out). Separate from admin's /api/auth. */
import { toNextJsHandler } from "better-auth/next-js";

import { customerAuth } from "@/lib/customer-auth";

export const { GET, POST } = toNextJsHandler(customerAuth);
