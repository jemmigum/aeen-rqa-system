import { AlertTriangle, GitMerge, Siren, Users } from "lucide-react";
import { KpiCard } from "@/components/dashboard/premium/kpi-card";
import type { DecisionOverview } from "@/types/decision";

function formatCurrency(value: number) {
  return `Rp${Math.round(value).toLocaleString("id-ID")}`;
}

export function DecisionKpiGrid({ overview }: { overview: DecisionOverview }) {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        title="Siswa At Risk"
        value={String(overview.totalStudentsAtRisk)}
        helper={`${overview.criticalStudentCount} critical`}
        icon={<Users className="h-5 w-5" />}
        tone="warning"
      />
      <KpiCard
        title="Kelas Perlu Merge"
        value={String(overview.totalClassesToMerge)}
        helper={`${overview.criticalClassCount} critical`}
        icon={<GitMerge className="h-5 w-5" />}
        tone="warning"
      />
      <KpiCard
        title="Guru Perlu Review"
        value={String(overview.totalTeachersToReview)}
        helper={`${overview.criticalTeacherCount} critical`}
        icon={<AlertTriangle className="h-5 w-5" />}
        tone="danger"
      />
      <KpiCard
        title="Outstanding At Risk"
        value={formatCurrency(overview.totalOutstandingAmountAtRisk)}
        helper="Tagihan yang terkait siswa berisiko"
        icon={<Siren className="h-5 w-5" />}
        tone="danger"
      />
    </div>
  );
}