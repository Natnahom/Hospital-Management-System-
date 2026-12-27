"use client";

import { createAuthClient } from "better-auth/react";

/**
 * [Group B - Better Auth React Client Stub]
 * Group B owns this file.
 */
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
});

export const { signIn, signUp, signOut, useSession } = authClient;
