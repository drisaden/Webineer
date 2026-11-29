import { AdminUsersManager } from "@/components/admin/admin-users-manager";
import { adminCan, adminUsers } from "@/server/admin/data";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const [platformUsers, canManage, canSuspend] = await Promise.all([
    adminUsers(),
    adminCan("admin.users.manage"),
    adminCan("admin.users.suspend"),
  ]);
  return <AdminUsersManager initialUsers={platformUsers} canManage={canManage} canSuspend={canSuspend} />;
}
