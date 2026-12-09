import { AdminIntegrationsManager } from "@/components/admin/admin-integrations-manager";
import { adminCan } from "@/server/admin/data";
import { listAllPlatformIntegrations, listExternalIntegrations } from "@/server/admin/integrations-store";
import { getPrisma } from "@/server/db/prisma";

export const dynamic = "force-dynamic";

export default async function AdminIntegrationsPage() {
  const canManage = await adminCan("admin.integrations.manage");
  let integrations;
  try {
    integrations = await listAllPlatformIntegrations(getPrisma());
  } catch {
    integrations = listExternalIntegrations();
  }
  return <AdminIntegrationsManager initialIntegrations={integrations} canManage={canManage} />;
}
