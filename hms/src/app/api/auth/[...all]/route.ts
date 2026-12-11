import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

/**
 * [Group B - Better Auth Catch-All Route Handler Stub]
 */
export const { GET, POST } = toNextJsHandler(auth);
