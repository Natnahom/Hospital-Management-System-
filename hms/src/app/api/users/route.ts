import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { USER_ROLES, user, type UserRole } from "@/db/schema/auth";
import { requireApiRole } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const authResult = await requireApiRole(["receptionist", "admin"]);
  if (authResult.errorResponse) return authResult.errorResponse;

  const roleParam = request.nextUrl.searchParams.get("role");

  if (roleParam && !(USER_ROLES as readonly string[]).includes(roleParam)) {
    return NextResponse.json(
      { error: `Invalid role filter '${roleParam}'` },
      { status: 400 }
    );
  }

  const rows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
    })
    .from(user)
    .where(roleParam ? eq(user.role, roleParam as UserRole) : undefined)
    .orderBy(asc(user.name));

  return NextResponse.json({ users: rows });
}
