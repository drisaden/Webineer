import { AlertCircle, ArrowUpRight, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getIntegrationStatuses } from "@/server/workspace-pages";

export const dynamic = "force-dynamic";

export default async function IntegrationsPage() {
  const connectors = await getIntegrationStatuses([]);
  return (
    <DashboardShell title="Integrations">
      <div className="space-y-6">
        <div className="flex justify-end">
          <Link href="/dashboard/payments" className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-3 py-2 text-sm font-medium hover:bg-[#EEF2F7]">
            Configure payments <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {connectors.map((connector) => {
            const active = connector.status === "Connected" || connector.status === "Active" || connector.status === "Available" || connector.status === "Protected";
            return (
              <Card key={connector.name}>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium uppercase tracking-[0.12em] text-secondaryText">{connector.category}</span>
                    <Badge label={connector.status} tone={active ? "success" : "warning"} />
                  </div>
                  <h3 className="text-lg font-semibold">{connector.name}</h3>
                  <p className="text-sm text-secondaryText">{connector.description}</p>
                  <div className="flex items-center gap-2 text-sm font-medium text-[#17294B]">
                    {active ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-[#16A36A]" aria-hidden /> Active
                      </>
                    ) : (
                      <>
                        <AlertCircle className="h-4 w-4 text-[#E7A23B]" aria-hidden /> Configuration required
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </section>
      </div>
    </DashboardShell>
  );
}
