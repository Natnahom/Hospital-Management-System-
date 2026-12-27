import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { USER_ROLES, type UserRole } from "@/db/schema/auth";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  image?: string | null;
}

export interface AuthSession {
  user: SessionUser;
  isMocked: boolean;
}

export const ROLE_DASHBOARD_PATHS: Record<UserRole, string> = {
  patient: "/patient",
  doctor: "/doctor",
  receptionist: "/receptionist",
  admin: "/admin",
};

const DEV_MOCK_USERS: Record<UserRole, SessionUser> = {
  admin: {
    id: "user-admin-1",
    name: "Evelyn Mercer",
    email: "admin@hospital.local",
    role: "admin",
  },
  receptionist: {
    id: "user-receptionist-1",
    name: "Clara Vance",
    email: "reception@hospital.local",
    role: "receptionist",
  },
  doctor: {
    id: "user-doctor-1",
    name: "Dr. Marcus Sterling",
    email: "m.sterling@hospital.local",
    role: "doctor",
  },
  patient: {
    id: "user-patient-1",
    name: "Liam Henderson",
    email: "liam.henderson@patient.local",
    role: "patient",
  },
};

function isValidRole(value: string | undefined | null): value is UserRole {
  return Boolean(value && (USER_ROLES as readonly string[]).includes(value));
}

/**
 * Resolves the current session from Better Auth.
 * Falls back to DEV_MOCK_ROLE (or the dev cookie `hms_dev_role` when DEV_MOCK_ROLE is set)
 * in non-production environments so Group A dashboards can be tested before Group B merges.
 */
export async function getSession(): Promise<AuthSession | null> {
  try {
    const requestHeaders = await headers();
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });

    if (session?.user) {
      const role = isValidRole((session.user as { role?: string }).role)
        ? ((session.user as { role: UserRole }).role)
        : "patient";

      return {
        user: {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
          role,
          image: session.user.image,
        },
        isMocked: false,
      };
    }
  } catch {
    // Allow dev mock fallback when DB/Better Auth session is unavailable during local testing
  }

  if (process.env.NODE_ENV !== "production") {
    const cookieStore = await cookies();
    const cookieRole = cookieStore.get("hms_dev_role")?.value;
    const envRole = process.env.DEV_MOCK_ROLE;
    const resolvedRole = isValidRole(cookieRole)
      ? cookieRole
      : isValidRole(envRole)
        ? envRole
        : null;

    if (resolvedRole) {
      return {
        user: DEV_MOCK_USERS[resolvedRole],
        isMocked: true,
      };
    }
  }

  return null;
}

/**
 * Server Component / Server Action session guard.
 * Redirects to /login if unauthenticated.
 */
export async function requireSession(): Promise<AuthSession> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

/**
 * Server Component / Server Action RBAC guard.
 * Redirects authenticated users lacking the required role to their own dashboard.
 */
export async function requireRole(
  allowedRoles: readonly UserRole[]
): Promise<AuthSession> {
  const session = await requireSession();
  if (!allowedRoles.includes(session.user.role)) {
    redirect(ROLE_DASHBOARD_PATHS[session.user.role]);
  }
  return session;
}

/**
 * API Route Handler RBAC guard.
 * Returns either `{ session }` or `{ errorResponse }` (401 / 403 JSON).
 */
export async function requireApiRole(
  allowedRoles?: readonly UserRole[]
): Promise<
  | { session: AuthSession; errorResponse?: never }
  | { session?: never; errorResponse: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return {
      errorResponse: NextResponse.json(
        { error: "Unauthorized: Authentication required." },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(session.user.role)) {
    return {
      errorResponse: NextResponse.json(
        {
          error: `Forbidden: Role '${session.user.role}' cannot access this resource.`,
        },
        { status: 403 }
      ),
    };
  }

  return { session };
}
