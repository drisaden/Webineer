import { NextResponse } from "next/server";
import { z } from "zod";
import { audit } from "@/server/audit";
import { guardAdminMutation, guardAdminRead } from "@/server/admin/crud-auth";
import { adminUsers } from "@/server/admin/data";

export const dynamic = "force-dynamic";

const createUserSchema = z.object({
  email: z.string().trim().email().max(254),
  name: z.string().trim().min(1).max(120),
  status: z.enum(["ACTIVE", "SUSPENDED", "DEACTIVATED"]).default("ACTIVE"),
});

export async function GET() {
  const guard = await guardAdminRead("admin.users.view");
  if (!guard.ok) return guard.response;
  const users = await adminUsers();
  return NextResponse.json({ users });
}

export async function POST(request: Request) {
  const guard = await guardAdminMutation(request, "admin.users.manage");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a valid email, name, and status." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await guard.db.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "A user with this email already exists." }, { status: 409 });
  }

  const user = await guard.db.user.create({
    data: {
      id: crypto.randomUUID(),
      email,
      name: parsed.data.name,
      status: parsed.data.status,
    },
  });

  await audit({
    actorUserId: guard.session.id,
    actorEmail: guard.session.email,
    action: "admin.user.create",
    targetType: "user",
    targetId: user.id,
    metadata: { email: user.email, status: user.status },
  });

  return NextResponse.json({ user }, { status: 201 });
}
