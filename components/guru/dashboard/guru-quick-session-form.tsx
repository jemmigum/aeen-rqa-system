"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Clock3,
  FileText,
  Repeat2,
  Send,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PremiumCard, PremiumCardBody, PremiumCardHeader } from "@/components/dashboard/premium/premium-card";
import type {
  GuruAttendanceStatus,
  GuruQuickSessionDraft,
  GuruQuickSessionOption,
  GuruQuickSessionStatus,
} from "@/types/guru-dashboard";
import { cn } from "@/lib/utils";

type EvalMode = "tahsin" | "tahfizh" | "murajaah";

type GuruQuickSessionFormProps = {
  sessionOptions: GuruQuickSessionOption[];
  defaultSessionId?: string;
  submitting?: boolean;
  onSubmit?: (payload: GuruQuickSessionDraft) => void;
};

const attendanceOptions: Array<{
  value: GuruAttendanceStatus;
  label: string;
}> = [
  { value: "hadir", label: "Hadir" },
  { value: "terlambat", label: "Terlambat" },
  { value: "izin", label: "Izin" },
  { value: "no-show", label: "No-show" },
  { value: "digantikan", label: "Digantikan" },
];

const reportStatusOptions: Array<{
  value: GuruQuickSessionStatus;
  label: string;
}> = [
  { value: "draft", label: "Draft" },
  { value: "submitted", label: "Submitted" },
];

const modeOptions: Array<{
  key: EvalMode;
  label: string;
  icon: React.ReactNode;
}> = [
  {
    key: "tahsin",
    label: "Tahsin",
    icon: <CheckCircle2 className="h-4 w-4" />,
  },
  {
    key: "tahfizh",
    label: "Tahfizh",
    icon: <BookOpen className="h-4 w-4" />,
  },
  {
    key: "murajaah",
    label: "Murajaah",
    icon: <Repeat2 className="h-4 w-4" />,
  },
];

export function GuruQuickSessionForm({
  sessionOptions,
  defaultSessionId,
  submitting = false,
  onSubmit,
}: GuruQuickSessionFormProps) {
  const initialSessionId = defaultSessionId ?? sessionOptions[0]?.id ?? "";

  const [selectedMode, setSelectedMode] = useState<EvalMode>("tahfizh");
  const [sessionId, setSessionId] = useState(initialSessionId);
  const [teacherAttendance, setTeacherAttendance] =
    useState<GuruAttendanceStatus>("hadir");
  const [reportStatus, setReportStatus] =
    useState<GuruQuickSessionStatus>("submitted");
  const [evaluatedStudentCount, setEvaluatedStudentCount] = useState<number>(0);
  const [followUpStudentCount, setFollowUpStudentCount] = useState<number>(0);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!sessionId && sessionOptions[0]?.id) {
      setSessionId(sessionOptions[0].id);
    }
  }, [sessionId, sessionOptions]);

  const selectedSession = useMemo(
    () => sessionOptions.find((item) => item.id === sessionId),
    [sessionId, sessionOptions]
  );

  useEffect(() => {
    if (!selectedSession) return;
    setEvaluatedStudentCount(
      Math.max(
        0,
        selectedSession.studentCount - selectedSession.needsEvaluationCount
      )
    );
    setFollowUpStudentCount(selectedSession.needsFollowUpCount);
  }, [selectedSession]);

  function handleSubmit() {
    if (!selectedSession) return;

    onSubmit?.({
      sessionId: selectedSession.id,
      teacherAttendance,
      reportStatus,
      evaluatedStudentCount,
      followUpStudentCount,
      note: note.trim(),
    });
  }

  function handleReset() {
    if (!selectedSession) return;
    setTeacherAttendance("hadir");
    setReportStatus("submitted");
    setEvaluatedStudentCount(
      Math.max(
        0,
        selectedSession.studentCount - selectedSession.needsEvaluationCount
      )
    );
    setFollowUpStudentCount(selectedSession.needsFollowUpCount);
    setNote("");
    setSelectedMode("tahfizh");
  }

  return (
    <PremiumCard className="overflow-hidden">
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-slate-800">
        <PremiumCardHeader
          eyebrow="Quick Session Action"
          title="Form evaluasi paling atas"
          description="Flow utama guru dimulai dari sini: pilih sesi, tentukan mode evaluasi, isi status guru, lalu submit laporan sesi."
          action={
            selectedSession ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <TopInfoChip
                  icon={<Clock3 className="h-3.5 w-3.5" />}
                  label="Jam"
                  value={`${selectedSession.startTime} - ${selectedSession.endTime}`}
                />
                <TopInfoChip
                  icon={<Users className="h-3.5 w-3.5" />}
                  label="Siswa"
                  value={`${selectedSession.studentCount}`}
                />
                <TopInfoChip
                  icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                  label="Belum dinilai"
                  value={`${selectedSession.needsEvaluationCount}`}
                />
                <TopInfoChip
                  icon={<FileText className="h-3.5 w-3.5" />}
                  label="Follow-up"
                  value={`${selectedSession.needsFollowUpCount}`}
                />
              </div>
            ) : null
          }
        />
      </div>

      <PremiumCardBody className="space-y-5">
        <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <FieldBlock label="Pilih sesi">
                <select
                  value={sessionId}
                  onChange={(event) => setSessionId(event.target.value)}
                  className="h-10 w-full rounded-md border border-default-200 bg-background px-3 text-sm text-default-700 outline-hidden transition focus:border-default-500/50"
                >
                  {sessionOptions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.className} • {item.scheduleLabel}
                    </option>
                  ))}
                </select>
              </FieldBlock>

              <FieldBlock label="Mode evaluasi">
                <div className="grid grid-cols-3 gap-2">
                  {modeOptions.map((mode) => {
                    const active = selectedMode === mode.key;

                    return (
                      <button
                        key={mode.key}
                        type="button"
                        onClick={() => setSelectedMode(mode.key)}
                        className={cn(
                          "flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-all",
                          active
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-default-200 bg-white text-default-700 hover:bg-default-50"
                        )}
                      >
                        {mode.icon}
                        <span>{mode.label}</span>
                      </button>
                    );
                  })}
                </div>
              </FieldBlock>
            </div>

            <FieldBlock label="Status kehadiran guru">
              <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {attendanceOptions.map((item) => {
                  const active = teacherAttendance === item.value;

                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setTeacherAttendance(item.value)}
                      className={cn(
                        "rounded-lg border px-3 py-2 text-sm font-medium transition-all",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-default-200 bg-white text-default-700 hover:bg-default-50"
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </FieldBlock>

            <div className="grid gap-4 md:grid-cols-3">
              <FieldBlock label="Status laporan">
                <div className="grid grid-cols-2 gap-2">
                  {reportStatusOptions.map((item) => {
                    const active = reportStatus === item.value;

                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => setReportStatus(item.value)}
                        className={cn(
                          "rounded-lg border px-3 py-2 text-sm font-medium transition-all",
                          active
                            ? "border-success bg-success text-success-foreground"
                            : "border-default-200 bg-white text-default-700 hover:bg-default-50"
                        )}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </FieldBlock>

              <FieldBlock label="Siswa sudah dievaluasi">
                <Input
                  type="number"
                  min={0}
                  value={evaluatedStudentCount}
                  onChange={(event) =>
                    setEvaluatedStudentCount(Number(event.target.value))
                  }
                />
              </FieldBlock>

              <FieldBlock label="Siswa perlu follow-up">
                <Input
                  type="number"
                  min={0}
                  value={followUpStudentCount}
                  onChange={(event) =>
                    setFollowUpStudentCount(Number(event.target.value))
                  }
                />
              </FieldBlock>
            </div>

            <FieldBlock label="Catatan singkat sesi">
              <textarea
                rows={5}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Contoh: 3 siswa perlu murajaah halaman lama, 1 siswa izin, sesi berjalan tepat waktu."
                className="min-h-[110px] w-full rounded-md border border-default-200 bg-background px-3 py-[10px] text-sm text-default-700 outline-hidden transition focus:border-default-500/50"
              />
            </FieldBlock>

            <div className="flex flex-col gap-3 border-t border-[var(--border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-[var(--muted-foreground)]">
                Tahap 1 ini fokus ke struktur UI. Tahap berikutnya tinggal disambungkan ke helper, repository, dan endpoint guru.
              </p>

              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={handleReset}>
                    Reset
                </Button>
                <Button onClick={handleSubmit} disabled={!selectedSession || submitting}>
                    <Send className="mr-2 h-4 w-4" />
                    {submitting ? "Menyimpan..." : "Submit session"}
                </Button>
              </div>
            </div>
          </div>

          <div className="rounded-[22px] border border-[var(--border)] bg-[var(--muted)] p-4">
            <div className="mb-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
                Ringkasan sesi
              </p>
              <h3 className="mt-2 text-[18px] font-semibold tracking-tight text-[var(--foreground)]">
                Context block ala Dashcode
              </h3>
              <p className="mt-1 text-[13px] leading-6 text-[var(--muted-foreground)]">
                Blok samping ini sengaja dibuat padat agar guru langsung lihat konteks penting tanpa pindah halaman.
              </p>
            </div>

            {selectedSession ? (
              <div className="space-y-3">
                <SummaryRow label="Kelas" value={selectedSession.className} />
                <SummaryRow label="Program" value={selectedSession.programName} />
                <SummaryRow label="Pengajar" value={selectedSession.teacherName} />
                <SummaryRow label="Jadwal" value={selectedSession.scheduleLabel} />
                <SummaryRow
                  label="Jam"
                  value={`${selectedSession.startTime} - ${selectedSession.endTime}`}
                />
                <SummaryRow
                  label="Roster"
                  value={`${selectedSession.studentCount} siswa`}
                />
                <SummaryRow
                  label="Belum dinilai"
                  value={`${selectedSession.needsEvaluationCount} siswa`}
                />
                <SummaryRow
                  label="Follow-up"
                  value={`${selectedSession.needsFollowUpCount} siswa`}
                />
              </div>
            ) : (
              <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-white p-5 text-sm text-[var(--muted-foreground)]">
                Belum ada sesi terpilih.
              </div>
            )}
          </div>
        </div>
      </PremiumCardBody>
    </PremiumCard>
  );
}

function FieldBlock({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-[var(--foreground)]">{label}</span>
      {children}
    </label>
  );
}

function TopInfoChip({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-[16px] border border-white/10 bg-white/10 px-3 py-2 text-white backdrop-blur-sm">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
        {icon}
        {label}
      </div>
      <div className="mt-1 text-sm font-semibold">{value}</div>
    </div>
  );
}

function SummaryRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-[18px] border border-[var(--border)] bg-white px-4 py-3">
      <span className="text-sm text-[var(--muted-foreground)]">{label}</span>
      <span className="text-right text-sm font-semibold text-[var(--foreground)]">{value}</span>
    </div>
  );
}