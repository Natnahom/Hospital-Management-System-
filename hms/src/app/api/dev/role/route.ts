import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { USER_ROLES } from "@/db/schema/auth";

const roleSwitchSchema = z.object({
  role: z.enum(USER_ROLES),
});

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Dev role switching is disabled in production." },
      { status: 404 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = roleSwitchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }

  const response = NextResponse.json({ role: parsed.data.role });
  response.cookies.set("hms_dev_role", parsed.data.role, {
    httpOnly: false,
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
  });

  return response;
}
