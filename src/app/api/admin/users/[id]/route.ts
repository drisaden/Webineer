import { NextResponse } from "next/server";
import { z } from "zod";
import { audit } from "@/server/audit";
import { guardAdminMutation, UUID_PATTERN } from "@/server/admin/crud-auth";

export const dynamic = "force-dynamic";

const updateUserSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  status: z.enum(["ACTIVE", "SUSPENDED", "DEACTIVATED"]).optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: "User not found." }, { status: 404 });

  const body = await request.json().catch(() => null);
  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success || (!parsed.data.name && !parsed.data.status)) {
    return NextResponse.json({ error: "Provide a valid name or status to update." }, { status: 400 });
  }

  const permission = parsed.data.status && !parsed.data.name ? "admin.users.suspend" : "admin.users.manage";
  const guard = await guardAdminMutation(request, permission);
  if (!guard.ok) return guard.response;

  if (id === guard.session.id && parsed.data.status && parsed.data.status !== "ACTIVE") {
    return NextResponse.json({ error: "You cannot suspend or deactivate your own account." }, { status: 400 });
  }

  const existing = await guard.db.user.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "User not found." }, { status: 404 });

  const updated = await guard.db.user.update({
    where: { id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
    },
  });

  await audit({
    actorUserId: guard.session.id,
    actorEmail: guard.session.email,
    action: "admin.user.update",
    targetType: "user",
    targetId: id,
    metadata: { name: updated.name, status: updated.status },
  });

  return NextResponse.json({ user: updated });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: "User not found." }, { status: 404 });

  const guard = await guardAdminMutation(request, "admin.users.manage");
  if (!guard.ok) return guard.response;

  if (id === guard.session.id) {
    return NextResponse.json({ error: "You cannot delete your own account." }, { status: 400 });
  }

  const existing = await guard.db.user.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "User not found." }, { status: 404 });

  await guard.db.user.delete({ where: { id } });

  await audit({
    actorUserId: guard.session.id,
    actorEmail: guard.session.email,
    action: "admin.user.delete",
    targetType: "user",
    targetId: id,
    metadata: { email: existing.email },
  });

  return NextResponse.json({ ok: true });
}
