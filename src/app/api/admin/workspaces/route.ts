import { NextResponse } from "next/server";
import { z } from "zod";
import { audit } from "@/server/audit";
import { guardAdminMutation, guardAdminRead, UUID_PATTERN } from "@/server/admin/crud-auth";
import { adminWorkspaces } from "@/server/admin/data";

export const dynamic = "force-dynamic";

const createWorkspaceSchema = z.object({
  name: z.string().trim().min(2).max(120),
  ownerUserId: z.string().regex(UUID_PATTERN),
  plan: z.enum(["FREE", "STARTER", "PROFESSIONAL", "BUSINESS"]).default("FREE"),
});

export async function GET() {
  const guard = await guardAdminRead("admin.workspaces.view");
  if (!guard.ok) return guard.response;
  const workspaces = await adminWorkspaces();
  return NextResponse.json({ workspaces });
}

export async function POST(request: Request) {
  const guard = await guardAdminMutation(request, "admin.workspaces.manage");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = createWorkspaceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a workspace name, valid owner user ID, and plan." }, { status: 400 });
  }

  const owner = await guard.db.user.findUnique({ where: { id: parsed.data.ownerUserId } });
  if (!owner) return NextResponse.json({ error: "Owner user not found." }, { status: 404 });

  const slugBase = parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "workspace";
  const slug = `${slugBase}-${Math.random().toString(36).slice(2, 6)}`;

  const workspace = await guard.db.$transaction(async (tx) => {
    const org = await tx.organization.create({
      data: {
        name: parsed.data.name,
        slug,
        plan: parsed.data.plan,
        status: "ACTIVE",
        planSelectedAt: new Date(),
      },
    });
    await tx.membership.create({
      data: {
        organizationId: org.id,
        userId: owner.id,
        role: "OWNER",
        status: "ACTIVE",
      },
    });
    return org;
  });

  await audit({
    organizationId: workspace.id,
    actorUserId: guard.session.id,
    actorEmail: guard.session.email,
    action: "admin.workspace.create",
    targetType: "workspace",
    targetId: workspace.id,
    metadata: { name: workspace.name, plan: workspace.plan, ownerUserId: owner.id },
  });

  return NextResponse.json({ workspace }, { status: 201 });
}
