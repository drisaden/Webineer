import type { Prisma } from "@/generated/prisma/client";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import type { Db } from "@/server/db/prisma";
import { smtpConfig } from "@/server/email/smtp";
import { flutterwaveConfig } from "@/server/payments/flutterwave";
import { cloudinaryConfig } from "@/server/uploads/cloudinary";

export interface PlatformIntegrationRecord {
  id: string;
  name: string;
  category: string;
  mode: string;
  status: "healthy" | "configured" | "unavailable" | "disabled";
  lastSuccess: string;
  source: "external" | "local";
  editable: boolean;
}

const SETTING_KEY = "platform_integrations";

export interface StoredLocalIntegration {
  id: string;
  name: string;
  category: string;
  mode: string;
  status: "healthy" | "configured" | "unavailable" | "disabled";
  updatedAt: string;
}

export function listExternalIntegrations(): PlatformIntegrationRecord[] {
  const supabase = getSupabasePublicConfig();
  const smtp = smtpConfig();
  const flw = flutterwaveConfig();
  const cloud = cloudinaryConfig();

  return [
    {
      id: "ext-supabase-auth",
      name: "Supabase Auth",
      category: "Authentication",
      mode: supabase ? "Environment configured" : "Not configured",
      status: supabase ? "healthy" : "unavailable",
      lastSuccess: supabase ? "Environment active" : "Configuration required",
      source: "external",
      editable: false,
    },
    {
      id: "ext-smtp-email",
      name: "SMTP Mailer",
      category: "Email",
      mode: smtp ? `Environment (${smtp.host}:${smtp.port})` : "Not configured",
      status: smtp ? "healthy" : "unavailable",
      lastSuccess: smtp ? "Environment active" : "Configuration required",
      source: "external",
      editable: false,
    },
    {
      id: "ext-flutterwave",
      name: "Flutterwave",
      category: "Payments",
      mode: flw ? (!flw.testMode ? "Live (Environment)" : "Sandbox (Environment)") : "Not configured",
      status: flw ? "healthy" : "unavailable",
      lastSuccess: flw ? "Environment active" : "Configuration required",
      source: "external",
      editable: false,
    },
    {
      id: "ext-cloudinary",
      name: "Cloudinary",
      category: "Media Uploads",
      mode: cloud ? "Environment configured" : "Not configured",
      status: cloud ? "healthy" : "unavailable",
      lastSuccess: cloud ? "Environment active" : "Configuration required",
      source: "external",
      editable: false,
    },
  ];
}

export async function readLocalIntegrations(db: Db): Promise<StoredLocalIntegration[]> {
  const row = await db.platformSetting.findUnique({ where: { key: SETTING_KEY } });
  if (!row || !Array.isArray(row.value)) return [];
  return (row.value as unknown[]).filter(
    (item): item is StoredLocalIntegration =>
      Boolean(item && typeof item === "object" && typeof (item as StoredLocalIntegration).id === "string"),
  );
}

export async function writeLocalIntegrations(db: Db, items: StoredLocalIntegration[], actorUserId: string): Promise<void> {
  await db.platformSetting.upsert({
    where: { key: SETTING_KEY },
    create: {
      key: SETTING_KEY,
      value: items as unknown as Prisma.InputJsonValue,
      updatedBy: actorUserId,
    },
    update: {
      value: items as unknown as Prisma.InputJsonValue,
      updatedBy: actorUserId,
    },
  });
}

export async function listAllPlatformIntegrations(db: Db): Promise<PlatformIntegrationRecord[]> {
  const external = listExternalIntegrations();
  const local = (await readLocalIntegrations(db)).map<PlatformIntegrationRecord>((item) => ({
    id: item.id,
    name: item.name,
    category: item.category,
    mode: item.mode,
    status: item.status,
    lastSuccess: item.updatedAt,
    source: "local",
    editable: true,
  }));
  return [...external, ...local];
}
