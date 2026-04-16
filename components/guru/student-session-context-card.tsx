"use client";

import { BookOpen, CalendarCheck2, Clock3, User2 } from "lucide-react";

import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { StatusPill } from "@/components/data-table/status-pill";
import { cn } from "@/lib/utils";

type StudentSessionContextCardProps = {
  className: string;
  program: string;
  teacherName: string;
  scheduledDay: string;
  scheduledTime: string;
  sessionDate: string;
  isTransferContext?: boolean;
  sourceLabel?: string;
  compact?: boolean;
};

function formatDateLabel(value?: string) {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function ContextItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-[18px] border border-[var(--border)] bg-white px-3 py-3">
      <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-[12px] bg-[var(--muted)] text-[var(--brand-primary-strong)]">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
          {label}
        </p>
        <p className="mt-1 text-sm font-medium text-[var(--foreground)]">
          {value || "-"}
        </p>
      </div>
    </div>
  );
}

export function StudentSessionContextCard({
  className,
  program,
  teacherName,
  scheduledDay,
  scheduledTime,
  sessionDate,
  isTransferContext = false,
  sourceLabel = "",
  compact = false,
}: StudentSessionContextCardProps) {
  return (
    <PremiumCard
      className={cn(
        "border-[var(--border)] bg-[linear-gradient(180deg,rgba(251,173,63,0.05),rgba(255,255,255,0.98))]",
        compact && "shadow-none",
      )}
    >
      <PremiumCardHeader
        eyebrow="Session Context"
        title="Konteks sesi saat ini"
        description="Hari dan jam belajar siswa pada sesi yang sedang diinput."
        action={
          <div className="flex flex-wrap gap-2">
            {program ? <StatusPill value={program} /> : null}
            {isTransferContext ? <StatusPill value="siswa pindahan" /> : null}
          </div>
        }
      />
      <PremiumCardBody className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2">
          <ContextItem
            icon={<BookOpen className="h-4 w-4" />}
            label="Kelas"
            value={className || "-"}
          />
          <ContextItem
            icon={<User2 className="h-4 w-4" />}
            label="Guru"
            value={teacherName || "-"}
          />
          <ContextItem
            icon={<CalendarCheck2 className="h-4 w-4" />}
            label="Hari & tanggal"
            value={`${scheduledDay || "-"} • ${formatDateLabel(sessionDate)}`}
          />
          <ContextItem
            icon={<Clock3 className="h-4 w-4" />}
            label="Jam sesi"
            value={scheduledTime || "-"}
          />
        </div>

        {sourceLabel ? (
          <div className="rounded-[18px] border border-[var(--border)] bg-white px-4 py-3">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
              Sumber konteks
            </p>
            <p className="mt-2 text-sm leading-6 text-[var(--foreground)]">
              {sourceLabel}
            </p>
          </div>
        ) : null}

        <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--muted-2)] px-4 py-3">
          <p className="text-sm leading-6 text-[var(--muted-foreground)]">
            Histori siswa harus menyimpan <span className="font-medium text-[var(--foreground)]">hari</span>,{" "}
            <span className="font-medium text-[var(--foreground)]">jam</span>,{" "}
            <span className="font-medium text-[var(--foreground)]">guru</span>, dan{" "}
            <span className="font-medium text-[var(--foreground)]">kelas</span> pada saat sesi terjadi,
            agar saat siswa pindah jadwal atau pindah guru, jejak belajarnya tetap utuh.
          </p>
        </div>
      </PremiumCardBody>
    </PremiumCard>
  );
}