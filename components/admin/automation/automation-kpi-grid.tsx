import { Bot, CircleAlert, PlayCircle, XCircle } from "lucide-react";
import { KpiCard } from "@/components/dashboard/premium/kpi-card";
import type { AutomationOverview } from "@/types/automation";

export function AutomationKpiGrid({
  overview,
}: {
  overview: AutomationOverview;
}) {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        title="Rules Aktif"
        value={`${overview.enabledRules}/${overview.totalRules}`}
        helper="Jumlah rules automation"
        icon={<Bot className="h-5 w-5" />}
      />
      <KpiCard
        title="Pending Queue"
        value={String(overview.pendingQueue)}
        helper={`${overview.criticalQueue} critical`}
        icon={<PlayCircle className="h-5 w-5" />}
        tone="warning"
      />
      <KpiCard
        title="Success Hari Ini"
        value={String(overview.successToday)}
        helper="Automasi berhasil dijalankan"
        icon={<CircleAlert className="h-5 w-5" />}
        tone="success"
      />
      <KpiCard
        title="Failed Hari Ini"
        value={String(overview.failedToday)}
        helper="Perlu investigasi"
        icon={<XCircle className="h-5 w-5" />}
        tone="danger"
      />
    </div>
  );
}