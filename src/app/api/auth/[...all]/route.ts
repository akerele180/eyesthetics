/** Better Auth's endpoints (passkey registration and sign-in, session, sign-out). */
import { toNextJsHandler } from "better-auth/next-js";

import { auth } from "@/lib/auth";

export const { GET, POST } = toNextJsHandler(auth);
