import Link from "next/link";
import { CalendarClock, Plus } from "lucide-react";
import { formatDateTime } from "@/lib/datetime";
import { partitionWebinarsBySchedule } from "@/lib/webinars/tab-classification";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { getStore } from "@/server/repositories";
import { getCurrentUser } from "@/lib/auth/demo-session";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function UpcomingWebinarsPage() {
  const user = await getCurrentUser();
  // Tenant-scoped: only the active workspace's webinars.
  const allWebinars = user ? await getStore().listWebinars(user.workspaceId) : [];
  const { upcoming: webinars } = partitionWebinarsBySchedule(allWebinars);

  return (
    <DashboardShell title="Upcoming">
      {webinars.length === 0 ? (
        <div className="rounded-[1.5rem] border border-border bg-white p-6 text-center shadow-soft md:p-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF5FF] text-[#17294B]">
            <CalendarClock className="h-6 w-6" aria-hidden />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-primaryText">No upcoming webinars yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-secondaryText">
            Scheduled and published webinars will appear here once you set a session date and publish them.
          </p>
          <div className="mt-6 flex justify-center">
            <Button asChild className="min-h-11">
              <Link href="/dashboard/webinars/new">
                <Plus className="mr-2 h-4 w-4" aria-hidden />
                Create webinar
              </Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {webinars.map((webinar) => (
            <Link
              key={webinar.id}
              href={`/dashboard/webinars/${webinar.id}`}
              className="block rounded-[1.5rem] border border-border bg-white p-5 shadow-soft transition-colors hover:border-[#16D6B2]/50"
            >
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="min-w-0 break-words text-lg font-semibold text-primaryText md:text-xl">{webinar.title}</h2>
                    <Badge label={webinar.status} tone="info" />
                  </div>
                  {webinar.description && <p className="mt-2 line-clamp-2 text-sm text-secondaryText">{webinar.description}</p>}
                </div>
                <div className="shrink-0 text-sm text-secondaryText">
                  {formatDateTime(webinar.schedule.startsAt, webinar.schedule.timezone)}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
