import { AdminWorkspacesManager } from "@/components/admin/admin-workspaces-manager";
import { adminCan, adminWorkspaces } from "@/server/admin/data";

export const dynamic = "force-dynamic";

export default async function AdminWorkspacesPage() {
  const [platformWorkspaces, canManage] = await Promise.all([
    adminWorkspaces(),
    adminCan("admin.workspaces.manage"),
  ]);
  return <AdminWorkspacesManager initialWorkspaces={platformWorkspaces} canManage={canManage} />;
}
