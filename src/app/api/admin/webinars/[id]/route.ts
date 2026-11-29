import { NextResponse } from "next/server";
import { z } from "zod";
import { audit } from "@/server/audit";
import { guardAdminMutation, UUID_PATTERN } from "@/server/admin/crud-auth";

export const dynamic = "force-dynamic";

const updateWebinarSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  status: z.enum(["DRAFT", "SCHEDULED", "LIVE", "COMPLETED", "PAUSED"]).optional(),
  type: z.enum(["LIVE", "EVERGREEN", "RECURRING", "ON_DEMAND", "AUTOMATED"]).optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: "Webinar not found." }, { status: 404 });

  const guard = await guardAdminMutation(request, "admin.webinars.manage");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = updateWebinarSchema.safeParse(body);
  if (!parsed.success || (!parsed.data.title && !parsed.data.status && !parsed.data.type)) {
    return NextResponse.json({ error: "Provide a valid title, status, or type." }, { status: 400 });
  }

  const existing = await guard.db.webinar.findUnique({ where: { id } });
  if (!existing || existing.deletedAt) return NextResponse.json({ error: "Webinar not found." }, { status: 404 });

  const webinar = await guard.db.webinar.update({
    where: { id },
    data: {
      ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
      ...(parsed.data.type !== undefined ? { type: parsed.data.type } : {}),
      ...(parsed.data.status === "SCHEDULED" && !existing.publishedAt ? { publishedAt: new Date() } : {}),
    },
  });

  await audit({
    organizationId: existing.organizationId,
    actorUserId: guard.session.id,
    actorEmail: guard.session.email,
    action: "admin.webinar.update",
    targetType: "webinar",
    targetId: id,
    metadata: { title: webinar.title, status: webinar.status, type: webinar.type },
  });

  return NextResponse.json({ webinar });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: "Webinar not found." }, { status: 404 });

  const guard = await guardAdminMutation(request, "admin.webinars.manage");
  if (!guard.ok) return guard.response;

  const existing = await guard.db.webinar.findUnique({ where: { id } });
  if (!existing || existing.deletedAt) return NextResponse.json({ error: "Webinar not found." }, { status: 404 });

  await guard.db.webinar.update({
    where: { id },
    data: { deletedAt: new Date(), status: "PAUSED" },
  });

  await audit({
    organizationId: existing.organizationId,
    actorUserId: guard.session.id,
    actorEmail: guard.session.email,
    action: "admin.webinar.delete",
    targetType: "webinar",
    targetId: id,
    metadata: { title: existing.title },
  });

  return NextResponse.json({ ok: true });
}
