import { NextResponse } from "next/server";
import { z } from "zod";
import { audit } from "@/server/audit";
import { guardAdminMutation, guardAdminRead } from "@/server/admin/crud-auth";
import {
  listAllPlatformIntegrations,
  readLocalIntegrations,
  writeLocalIntegrations,
  type StoredLocalIntegration,
} from "@/server/admin/integrations-store";

export const dynamic = "force-dynamic";

const createIntegrationSchema = z.object({
  name: z.string().trim().min(2).max(80),
  category: z.string().trim().min(2).max(60),
  mode: z.string().trim().min(2).max(80).default("Local configuration"),
  status: z.enum(["healthy", "configured", "unavailable", "disabled"]).default("configured"),
});

export async function GET() {
  const guard = await guardAdminRead("admin.integrations.manage");
  if (!guard.ok) return guard.response;
  const integrations = await listAllPlatformIntegrations(guard.db);
  return NextResponse.json({ integrations });
}

export async function POST(request: Request) {
  const guard = await guardAdminMutation(request, "admin.integrations.manage");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = createIntegrationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a valid integration name, category, mode, and status." }, { status: 400 });
  }

  const current = await readLocalIntegrations(guard.db);
  const created: StoredLocalIntegration = {
    id: `local_${crypto.randomUUID().slice(0, 8)}`,
    name: parsed.data.name,
    category: parsed.data.category,
    mode: parsed.data.mode,
    status: parsed.data.status,
    updatedAt: new Date().toISOString(),
  };

  await writeLocalIntegrations(guard.db, [created, ...current], guard.session.id);

  await audit({
    actorUserId: guard.session.id,
    actorEmail: guard.session.email,
    action: "admin.integration.create",
    targetType: "integration",
    targetId: created.id,
    metadata: { name: created.name, category: created.category, status: created.status, source: "local" },
  });

  return NextResponse.json({ integration: { ...created, source: "local", editable: true, lastSuccess: created.updatedAt } }, { status: 201 });
}
