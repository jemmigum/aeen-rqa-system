import { BellRing, BookOpen, CreditCard, TriangleAlert } from "lucide-react";
import { KpiCard } from "@/components/dashboard/premium/kpi-card";

function formatCurrency(value: number) {
  return `Rp${Math.round(value).toLocaleString("id-ID")}`;
}

export function ParentKpiGrid(props: {
  activeReminderCount: number;
  unreadNotificationCount: number;
  overdueInvoiceCount: number;
  totalOutstandingAmount: number;
}) {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        title="Reminder Aktif"
        value={String(props.activeReminderCount)}
        helper="Perlu perhatian orang tua"
        icon={<BellRing className="h-5 w-5" />}
      />
      <KpiCard
        title="Notif Belum Dibaca"
        value={String(props.unreadNotificationCount)}
        helper="Update terbaru untuk ortu"
        icon={<BookOpen className="h-5 w-5" />}
      />
      <KpiCard
        title="Invoice Overdue"
        value={String(props.overdueInvoiceCount)}
        helper="Perlu ditindaklanjuti"
        icon={<TriangleAlert className="h-5 w-5" />}
        tone="danger"
      />
      <KpiCard
        title="Total Outstanding"
        value={formatCurrency(props.totalOutstandingAmount)}
        helper="Sisa tagihan berjalan"
        icon={<CreditCard className="h-5 w-5" />}
        tone="warning"
      />
    </div>
  );
}