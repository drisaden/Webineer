import { NextResponse } from "next/server";
import { z } from "zod";
import { audit } from "@/server/audit";
import { guardAdminMutation, UUID_PATTERN } from "@/server/admin/crud-auth";

export const dynamic = "force-dynamic";

const updateWorkspaceSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  plan: z.enum(["FREE", "STARTER", "PROFESSIONAL", "BUSINESS"]).optional(),
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: "Workspace not found." }, { status: 404 });

  const guard = await guardAdminMutation(request, "admin.workspaces.manage");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = updateWorkspaceSchema.safeParse(body);
  if (!parsed.success || (!parsed.data.name && !parsed.data.plan && !parsed.data.status)) {
    return NextResponse.json({ error: "Provide a valid name, plan, or status." }, { status: 400 });
  }

  const existing = await guard.db.organization.findUnique({ where: { id } });
  if (!existing || existing.deletedAt) return NextResponse.json({ error: "Workspace not found." }, { status: 404 });

  const workspace = await guard.db.organization.update({
    where: { id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.plan !== undefined ? { plan: parsed.data.plan, planSelectedAt: new Date() } : {}),
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
    },
  });

  await audit({
    organizationId: id,
    actorUserId: guard.session.id,
    actorEmail: guard.session.email,
    action: "admin.workspace.update",
    targetType: "workspace",
    targetId: id,
    metadata: { name: workspace.name, plan: workspace.plan, status: workspace.status },
  });

  return NextResponse.json({ workspace });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: "Workspace not found." }, { status: 404 });

  const guard = await guardAdminMutation(request, "admin.workspaces.manage");
  if (!guard.ok) return guard.response;

  const existing = await guard.db.organization.findUnique({ where: { id } });
  if (!existing || existing.deletedAt) return NextResponse.json({ error: "Workspace not found." }, { status: 404 });

  await guard.db.organization.update({
    where: { id },
    data: { deletedAt: new Date(), status: "SUSPENDED" },
  });

  await audit({
    organizationId: id,
    actorUserId: guard.session.id,
    actorEmail: guard.session.email,
    action: "admin.workspace.delete",
    targetType: "workspace",
    targetId: id,
    metadata: { name: existing.name },
  });

  return NextResponse.json({ ok: true });
}
