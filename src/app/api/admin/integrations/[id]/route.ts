import { NextResponse } from "next/server";
import { z } from "zod";
import { audit } from "@/server/audit";
import { guardAdminMutation } from "@/server/admin/crud-auth";
import { readLocalIntegrations, writeLocalIntegrations } from "@/server/admin/integrations-store";

export const dynamic = "force-dynamic";

const updateIntegrationSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  category: z.string().trim().min(2).max(60).optional(),
  mode: z.string().trim().min(2).max(80).optional(),
  status: z.enum(["healthy", "configured", "unavailable", "disabled"]).optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (id.startsWith("ext-")) {
    return NextResponse.json({ error: "Externally configured integrations are managed via environment variables." }, { status: 400 });
  }

  const guard = await guardAdminMutation(request, "admin.integrations.manage");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = updateIntegrationSchema.safeParse(body);
  if (!parsed.success || (!parsed.data.name && !parsed.data.category && !parsed.data.mode && !parsed.data.status)) {
    return NextResponse.json({ error: "Provide valid fields to update." }, { status: 400 });
  }

  const current = await readLocalIntegrations(guard.db);
  const index = current.findIndex((item) => item.id === id);
  if (index === -1) return NextResponse.json({ error: "Integration not found." }, { status: 404 });

  const updated = {
    ...current[index],
    ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
    ...(parsed.data.category !== undefined ? { category: parsed.data.category } : {}),
    ...(parsed.data.mode !== undefined ? { mode: parsed.data.mode } : {}),
    ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
    updatedAt: new Date().toISOString(),
  };
  current[index] = updated;
  await writeLocalIntegrations(guard.db, current, guard.session.id);

  await audit({
    actorUserId: guard.session.id,
    actorEmail: guard.session.email,
    action: "admin.integration.update",
    targetType: "integration",
    targetId: id,
    metadata: { name: updated.name, status: updated.status, source: "local" },
  });

  return NextResponse.json({ integration: { ...updated, source: "local", editable: true, lastSuccess: updated.updatedAt } });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (id.startsWith("ext-")) {
    return NextResponse.json({ error: "Externally configured integrations cannot be deleted." }, { status: 400 });
  }

  const guard = await guardAdminMutation(request, "admin.integrations.manage");
  if (!guard.ok) return guard.response;

  const current = await readLocalIntegrations(guard.db);
  const target = current.find((item) => item.id === id);
  if (!target) return NextResponse.json({ error: "Integration not found." }, { status: 404 });

  await writeLocalIntegrations(
    guard.db,
    current.filter((item) => item.id !== id),
    guard.session.id,
  );

  await audit({
    actorUserId: guard.session.id,
    actorEmail: guard.session.email,
    action: "admin.integration.delete",
    targetType: "integration",
    targetId: id,
    metadata: { name: target.name, source: "local" },
  });

  return NextResponse.json({ ok: true });
}
