import { AdminWebinarsManager } from "@/components/admin/admin-webinars-manager";
import { adminCan, adminWebinars } from "@/server/admin/data";

export const dynamic = "force-dynamic";

export default async function AdminWebinarsPage() {
  const [platformWebinars, canManage] = await Promise.all([
    adminWebinars(),
    adminCan("admin.webinars.manage"),
  ]);
  return <AdminWebinarsManager initialWebinars={platformWebinars} canManage={canManage} />;
}
