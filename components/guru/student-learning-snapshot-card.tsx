"use client";

import { BookOpen, Clock3, Repeat2, RotateCcw, User2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { StatusPill } from "@/components/data-table/status-pill";
import type { StudentLearningSnapshot } from "@/types/guru-learning-snapshot";
import { cn } from "@/lib/utils";

type StudentLearningSnapshotCardProps = {
  snapshot: StudentLearningSnapshot | null;
  loading?: boolean;
  compact?: boolean;
  onContinue?: () => void;
  onRepeat?: () => void;
  onViewHistory?: () => void;
};

function qualityLabel(value?: string) {
  if (value === "excellent") return "Sangat baik";
  if (value === "good") return "Baik";
  if (value === "fair") return "Cukup";
  if (value === "needs_improvement") return "Perlu perbaikan";
  return "Belum ada";
}

function qualityTone(value?: string) {
  if (value === "excellent" || value === "good") return "success";
  if (value === "fair") return "warning";
  if (value === "needs_improvement") return "danger";
  return "default";
}

function formatDateLabel(value?: string) {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function SnapshotMetaRow({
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

export function StudentLearningSnapshotCard({
  snapshot,
  loading = false,
  compact = false,
  onContinue,
  onRepeat,
  onViewHistory,
}: StudentLearningSnapshotCardProps) {
  if (loading) {
    return (
      <PremiumCard>
        <PremiumCardHeader
          eyebrow="Snapshot"
          title="Hafalan terakhir"
          description="Memuat snapshot lintas guru..."
        />
        <PremiumCardBody className="space-y-3">
          <div className="h-20 animate-pulse rounded-[20px] bg-[var(--muted)]" />
          <div className="grid gap-3 md:grid-cols-2">
            <div className="h-16 animate-pulse rounded-[18px] bg-[var(--muted)]" />
            <div className="h-16 animate-pulse rounded-[18px] bg-[var(--muted)]" />
            <div className="h-16 animate-pulse rounded-[18px] bg-[var(--muted)]" />
            <div className="h-16 animate-pulse rounded-[18px] bg-[var(--muted)]" />
          </div>
        </PremiumCardBody>
      </PremiumCard>
    );
  }

  if (!snapshot || !snapshot.lastSessionDate) {
    return (
      <PremiumCard>
        <PremiumCardHeader
          eyebrow="Snapshot"
          title="Hafalan terakhir"
          description="Lintas kelas dan lintas guru."
        />
        <PremiumCardBody className="space-y-4">
          <div className="rounded-[20px] border border-dashed border-[var(--border)] bg-[var(--muted-2)] px-4 py-5">
            <p className="text-sm font-medium text-[var(--foreground)]">
              Belum ada histori hafalan sebelumnya
            </p>
            <p className="mt-1 text-[13px] leading-6 text-[var(--muted-foreground)]">
              Siswa ini belum punya snapshot belajar yang valid. Guru bisa mulai
              input dari awal untuk membentuk histori pertama.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {onViewHistory ? (
              <Button variant="secondary" onClick={onViewHistory}>
                Lihat histori
              </Button>
            ) : null}
          </div>
        </PremiumCardBody>
      </PremiumCard>
    );
  }

  const mainTahfizhLabel =
    snapshot.lastTahfizhSurah && snapshot.lastTahfizhAyahFrom && snapshot.lastTahfizhAyahTo
      ? `${snapshot.lastTahfizhSurah} • ${snapshot.lastTahfizhAyahFrom}–${snapshot.lastTahfizhAyahTo}`
      : snapshot.lastTahfizhSurah || "Belum ada data tahfizh";

  return (
    <PremiumCard
      className={cn(
        "border-[rgba(37,134,154,0.16)] bg-[linear-gradient(180deg,rgba(37,134,154,0.05),rgba(255,255,255,0.96))]",
        compact && "shadow-none",
      )}
    >
      <PremiumCardHeader
        eyebrow="Snapshot"
        title="Hafalan terakhir"
        description="Lintas kelas dan lintas guru."
        action={
          <div className="flex flex-wrap gap-2">
            <StatusPill value={qualityLabel(snapshot.lastTahfizhQuality)} />
            <StatusPill value={snapshot.recommendedNextAction} />
          </div>
        }
      />
      <PremiumCardBody className="space-y-4">
        <div className="rounded-[22px] border border-[rgba(37,134,154,0.16)] bg-white px-4 py-4 shadow-[0_10px_24px_rgba(37,134,154,0.05)]">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
            Posisi terakhir
          </p>
          <h3 className="mt-2 text-[20px] font-semibold tracking-tight text-[var(--foreground)]">
            {mainTahfizhLabel}
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            <span
              className={cn(
                "inline-flex rounded-full px-3 py-1 text-[11px] font-semibold",
                qualityTone(snapshot.lastTahfizhQuality) === "success" &&
                  "bg-emerald-50 text-emerald-700",
                qualityTone(snapshot.lastTahfizhQuality) === "warning" &&
                  "bg-amber-50 text-amber-700",
                qualityTone(snapshot.lastTahfizhQuality) === "danger" &&
                  "bg-red-50 text-red-700",
                qualityTone(snapshot.lastTahfizhQuality) === "default" &&
                  "bg-[var(--muted)] text-[var(--foreground)]",
              )}
            >
              Kualitas: {qualityLabel(snapshot.lastTahfizhQuality)}
            </span>

            {snapshot.lastMurajaahSummary ? (
              <span className="inline-flex rounded-full bg-[var(--muted)] px-3 py-1 text-[11px] font-medium text-[var(--foreground)]">
                Murajaah: {snapshot.lastMurajaahSummary}
              </span>
            ) : null}
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <SnapshotMetaRow
            icon={<Clock3 className="h-4 w-4" />}
            label="Sesi terakhir"
            value={`${formatDateLabel(snapshot.lastSessionDate)} • ${
              snapshot.lastScheduledDay || "-"
            } • ${snapshot.lastScheduledTime || "-"}`}
          />
          <SnapshotMetaRow
            icon={<User2 className="h-4 w-4" />}
            label="Guru terakhir"
            value={snapshot.lastTeacherName || "-"}
          />
          <SnapshotMetaRow
            icon={<BookOpen className="h-4 w-4" />}
            label="Kelas terakhir"
            value={snapshot.lastClassName || "-"}
          />
          <SnapshotMetaRow
            icon={<Repeat2 className="h-4 w-4" />}
            label="Saran sistem"
            value={snapshot.recommendedLabel || "-"}
          />
        </div>

        {snapshot.lastTahfizhNote ? (
          <div className="rounded-[18px] border border-[var(--border)] bg-white px-4 py-3">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
              Catatan terakhir
            </p>
            <p className="mt-2 text-sm leading-6 text-[var(--foreground)]">
              {snapshot.lastTahfizhNote}
            </p>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {onContinue ? (
            <Button onClick={onContinue}>
              <BookOpen className="h-4 w-4" />
              Lanjut dari terakhir
            </Button>
          ) : null}

          {onRepeat ? (
            <Button variant="secondary" onClick={onRepeat}>
              <RotateCcw className="h-4 w-4" />
              Ulang dari terakhir
            </Button>
          ) : null}

          {onViewHistory ? (
            <Button variant="secondary" onClick={onViewHistory}>
              Lihat histori
            </Button>
          ) : null}
        </div>
      </PremiumCardBody>
    </PremiumCard>
  );
}