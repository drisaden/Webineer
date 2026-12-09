import { NextResponse } from "next/server";
import type { AdminPermission } from "@/lib/admin/permissions";
import { isSameOriginRequest } from "@/lib/server/request-origin";
import { AuthorizationError, requirePlatformPermission, type SessionUser } from "@/server/auth/authorize";
import { getSessionUser } from "@/server/auth/session";
import { getPrisma, type Db } from "@/server/db/prisma";

export const UUID_PATTERN = /^[0-9a-f-]{36}$/i;

export type AdminGuardResult =
  | { ok: true; session: SessionUser; db: Db }
  | { ok: false; response: NextResponse };

export async function guardAdminRead(permission: AdminPermission): Promise<AdminGuardResult> {
  try {
    const session = await getSessionUser();
    const db = getPrisma();
    const ctx = await requirePlatformPermission(db, session, permission);
    return { ok: true, session: ctx.user, db };
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return { ok: false, response: NextResponse.json({ error: error.message }, { status: error.status }) };
    }
    return { ok: false, response: NextResponse.json({ error: "Database is unavailable." }, { status: 503 }) };
  }
}

export async function guardAdminMutation(request: Request, permission: AdminPermission): Promise<AdminGuardResult> {
  if (!isSameOriginRequest(request)) {
    return { ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return guardAdminRead(permission);
}
