import { NextResponse } from "next/server";
import { z } from "zod";
import { audit } from "@/server/audit";
import { guardAdminMutation, guardAdminRead, UUID_PATTERN } from "@/server/admin/crud-auth";
import { adminWebinars } from "@/server/admin/data";

export const dynamic = "force-dynamic";

const createWebinarSchema = z.object({
  organizationId: z.string().regex(UUID_PATTERN),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).default(""),
  type: z.enum(["LIVE", "EVERGREEN", "RECURRING", "ON_DEMAND", "AUTOMATED"]).default("LIVE"),
  status: z.enum(["DRAFT", "SCHEDULED", "LIVE", "COMPLETED", "PAUSED"]).default("DRAFT"),
});

export async function GET() {
  const guard = await guardAdminRead("admin.webinars.view");
  if (!guard.ok) return guard.response;
  const webinars = await adminWebinars();
  return NextResponse.json({ webinars });
}

export async function POST(request: Request) {
  const guard = await guardAdminMutation(request, "admin.webinars.manage");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = createWebinarSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a valid workspace ID, title, type, and status." }, { status: 400 });
  }

  const org = await guard.db.organization.findUnique({ where: { id: parsed.data.organizationId } });
  if (!org || org.deletedAt) {
    return NextResponse.json({ error: "Workspace not found." }, { status: 404 });
  }

  const slugBase = parsed.data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "webinar";
  const suffix = Math.random().toString(36).slice(2, 7);
  const webinar = await guard.db.webinar.create({
    data: {
      organizationId: org.id,
      ownerId: guard.session.id,
      title: parsed.data.title,
      description: parsed.data.description,
      type: parsed.data.type,
      status: parsed.data.status,
      slug: `${slugBase}-${suffix}`,
      publicId: `pub_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
      ...(parsed.data.status === "SCHEDULED" ? { publishedAt: new Date() } : {}),
    },
  });

  await audit({
    organizationId: org.id,
    actorUserId: guard.session.id,
    actorEmail: guard.session.email,
    action: "admin.webinar.create",
    targetType: "webinar",
    targetId: webinar.id,
    metadata: { title: webinar.title, status: webinar.status, type: webinar.type },
  });

  return NextResponse.json({ webinar }, { status: 201 });
}
