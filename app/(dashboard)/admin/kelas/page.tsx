"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  GraduationCap,
  Users,
  AlertTriangle,
  Wallet,
  RefreshCcw,
  Layers3,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { KpiCard } from "@/components/dashboard/premium/kpi-card";
import { StatusPill } from "@/components/data-table/status-pill";
import { DataTableShell } from "@/components/data-table/data-table-shell";
import {
  PremiumTable,
  PremiumTableCell,
  PremiumTableRow,
} from "@/components/data-table/premium-table";
import { FormSection } from "@/components/forms/form-section";
import { Field, TextareaField } from "@/components/forms/field";
import { SelectField } from "@/components/forms/select-field";
import { RadioGroupField } from "@/components/forms/radio-group-field";
import { CheckboxGroupField } from "@/components/forms/checkbox-group-field";
import { SwitchField } from "@/components/forms/switch-field";
import { UploadDropzone } from "@/components/forms/upload-dropzone";
import { FormMessage } from "@/components/forms/form-message";
import { FormStepper } from "@/components/forms/form-stepper";
import { FilterChip } from "@/components/filters/filter-chip";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import type { ClassOperationalSnapshot } from "@/types/class";
import { getClassesApi, rebuildClassHealthApi } from "@/lib/api/classes";

export default function ClassesPage() {
  const [program, setProgram] = useState("OSHA");
  const [meetingType, setMeetingType] = useState("group");
  const [channels, setChannels] = useState<string[]>(["zoom", "dashboard"]);
  const [showZoom, setShowZoom] = useState(true);
  const [healthFilter, setHealthFilter] = useState<
    "all" | "Sehat" | "Pantau" | "Warning" | "Regroup"
  >("all");

  const [items, setItems] = useState<ClassOperationalSnapshot[]>([]);
  const [source, setSource] = useState("unknown");
  const [isLoading, setIsLoading] = useState(true);
  const [isRebuilding, setIsRebuilding] = useState(false);
  const [error, setError] = useState("");

  const loadClasses = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");

      const response = await getClassesApi();
      setItems(response.operational);
      setSource(response.source);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data kelas");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleRebuild = useCallback(async () => {
    try {
      setIsRebuilding(true);
      await rebuildClassHealthApi();
      await loadClasses();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal rebuild class health");
    } finally {
      setIsRebuilding(false);
    }
  }, [loadClasses]);

  useEffect(() => {
    void loadClasses();
  }, [loadClasses]);

  const filteredClasses = useMemo(() => {
    if (healthFilter === "all") return items;
    return items.filter((item) => item.healthLevel === healthFilter);
  }, [items, healthFilter]);

  const total = filteredClasses.length;
  const healthy = filteredClasses.filter((c) => c.healthLevel === "Sehat").length;
  const pantau = filteredClasses.filter((c) => c.healthLevel === "Pantau").length;
  const warning = filteredClasses.filter((c) => c.healthLevel === "Warning").length;
  const regroup = filteredClasses.filter((c) => c.healthLevel === "Regroup").length;
  const totalStudents = filteredClasses.reduce((acc, c) => acc + c.record.active, 0);
  const totalUnpaid = filteredClasses.reduce((acc, c) => acc + c.record.unpaid, 0);

  return (
    <DashboardShell>
      <Topbar
        title="Kelas & Jadwal"
        subtitle={`Class health dashboard dari data layer aktif. Source: ${source}.`}
      />

      {isLoading ? (
        <LoadingState title="Memuat kelas dan class health" />
      ) : error ? (
        <ErrorState
          title="Gagal memuat data kelas"
          description={error}
          onAction={() => void loadClasses()}
        />
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-6">
            <KpiCard
              title="Total Kelas"
              value={String(total)}
              helper="Unit operasional aktif"
              icon={<CalendarDays className="h-5 w-5" />}
            />
            <KpiCard
              title="Sehat"
              value={String(healthy)}
              helper="Kelas stabil"
              icon={<Users className="h-5 w-5" />}
              tone="success"
            />
            <KpiCard
              title="Pantau"
              value={String(pantau)}
              helper="Perlu follow-up ringan"
              icon={<Layers3 className="h-5 w-5" />}
            />
            <KpiCard
              title="Warning"
              value={String(warning)}
              helper="Mulai menurun"
              icon={<AlertTriangle className="h-5 w-5" />}
              tone="warning"
            />
            <KpiCard
              title="Regroup"
              value={String(regroup)}
              helper="Butuh tindakan cepat"
              icon={<GraduationCap className="h-5 w-5" />}
              tone="danger"
            />
            <KpiCard
              title="Unpaid"
              value={String(totalUnpaid)}
              helper={`${totalStudents} siswa dalam kelas terfilter`}
              icon={<Wallet className="h-5 w-5" />}
              tone="danger"
            />
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Class Health Logic"
                title="Cara membaca kesehatan kelas"
                description="Kelas adalah unit layanan sekaligus unit ekonomi. Jadi indikatornya bukan cuma ramai atau sepi."
              />
              <PremiumCardBody className="grid gap-4 md:grid-cols-2">
                <div className="rounded-[22px] bg-emerald-50 p-4">
                  <p className="font-medium text-emerald-700">Sehat</p>
                  <p className="mt-2 text-sm leading-6 text-emerald-700/90">
                    Siswa cukup, unpaid rendah, dan siswa berisiko tidak mendominasi.
                  </p>
                </div>
                <div className="rounded-[22px] bg-[var(--muted)] p-4">
                  <p className="font-medium">Pantau</p>
                  <p className="mt-2 text-sm leading-6 text-[var(--muted-foreground)]">
                    Belum bermasalah, tetapi ada tanda awal yang harus diikuti.
                  </p>
                </div>
                <div className="rounded-[22px] bg-amber-50 p-4">
                  <p className="font-medium text-amber-700">Warning</p>
                  <p className="mt-2 text-sm leading-6 text-amber-700/90">
                    Occupancy turun, unpaid naik, atau siswa at-risk sudah cukup banyak.
                  </p>
                </div>
                <div className="rounded-[22px] bg-red-50 p-4">
                  <p className="font-medium text-red-700">Regroup</p>
                  <p className="mt-2 text-sm leading-6 text-red-700/90">
                    Kelas berpotensi rugi atau tidak stabil sehingga perlu digabung / dirombak.
                  </p>
                </div>
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Quick Health Filter"
                title="Filter status kesehatan"
                description="Untuk fokus ke kelas yang benar-benar perlu tindakan."
              />
              <PremiumCardBody className="flex flex-wrap gap-2.5">
                <FilterChip label="Semua" active={healthFilter === "all"} onClick={() => setHealthFilter("all")} />
                <FilterChip label="Sehat" active={healthFilter === "Sehat"} onClick={() => setHealthFilter("Sehat")} />
                <FilterChip label="Pantau" active={healthFilter === "Pantau"} onClick={() => setHealthFilter("Pantau")} />
                <FilterChip label="Warning" active={healthFilter === "Warning"} onClick={() => setHealthFilter("Warning")} />
                <FilterChip label="Regroup" active={healthFilter === "Regroup"} onClick={() => setHealthFilter("Regroup")} />
              </PremiumCardBody>
            </PremiumCard>
          </div>

          <div className="mt-5">
            <DataTableShell
              title="Class Health Monitor"
              description="Baca occupancy, unpaid, at-risk, dan alasan status untuk menentukan follow-up atau regroup."
              primaryAction={
                <div className="flex gap-2.5">
                  <Button variant="secondary" onClick={() => void loadClasses()}>
                    <RefreshCcw className="h-4 w-4" />
                    Refresh
                  </Button>
                  <Button variant="secondary" onClick={() => void handleRebuild()} disabled={isRebuilding}>
                    <RefreshCcw className="h-4 w-4" />
                    {isRebuilding ? "Rebuilding..." : "Rebuild Health"}
                  </Button>
                  <Button>+ Tambah Kelas</Button>
                </div>
              }
            >
              <PremiumTable
                headers={[
                  "Kelas",
                  "Program",
                  "Guru",
                  "Occupancy",
                  "At Risk",
                  "Unpaid",
                  "Health",
                  "Prioritas",
                  "Insight",
                ]}
              >
                {filteredClasses.map((item: ClassOperationalSnapshot) => {
                  const danger = item.healthLevel === "Regroup";
                  const warningBg = item.healthLevel === "Warning";
                  const monitor = item.healthLevel === "Pantau";

                  return (
                    <PremiumTableRow
                      key={item.record.id}
                      className={
                        danger
                          ? "bg-red-50"
                          : warningBg
                          ? "bg-amber-50"
                          : monitor
                          ? "bg-slate-50"
                          : ""
                      }
                    >
                      <PremiumTableCell>
                        <Link
                          href={`/admin/kelas/${item.record.id}`}
                          className="font-medium hover:underline"
                        >
                          {item.record.name}
                        </Link>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          {item.record.schedule}
                        </p>
                      </PremiumTableCell>

                      <PremiumTableCell>{item.record.program}</PremiumTableCell>
                      <PremiumTableCell>{item.record.teacher}</PremiumTableCell>

                      <PremiumTableCell>
                        <p className="font-medium">
                          {item.record.active}/{item.record.maxCapacity}
                        </p>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          {item.occupancyRate}% terisi
                        </p>
                      </PremiumTableCell>

                      <PremiumTableCell>
                        <p className="font-medium">{item.record.atRisk}</p>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          {item.atRiskRate}% kelas
                        </p>
                      </PremiumTableCell>

                      <PremiumTableCell className="text-red-600">
                        <p className="font-medium">{item.record.unpaid}</p>
                        <p className="text-xs text-red-600/80">
                          {item.unpaidRate}% siswa
                        </p>
                      </PremiumTableCell>

                      <PremiumTableCell>
                        <div className="space-y-2">
                          <StatusPill value={item.healthLevel} />
                          <p className="text-xs text-[var(--muted-foreground)]">
                            Score {item.healthScore}
                          </p>
                        </div>
                      </PremiumTableCell>

                      <PremiumTableCell>
                        <p className="font-medium">{item.actionPriority}</p>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          Tekanan finansial {item.financialPressure}
                        </p>
                      </PremiumTableCell>

                      <PremiumTableCell>
                        <p className="text-sm">{item.primaryReason}</p>
                        <p className="text-xs text-[var(--muted-foreground)] mt-1">
                          Gap min: {item.seatGapToMinimum > 0 ? item.seatGapToMinimum : 0} • Gap ideal:{" "}
                          {item.seatGapToIdeal > 0 ? item.seatGapToIdeal : 0}
                        </p>
                      </PremiumTableCell>
                    </PremiumTableRow>
                  );
                })}
              </PremiumTable>
            </DataTableShell>
          </div>

          <div className="mt-5">
            <FormSection
              title="Buat / Edit Kelas"
              description="Form operasional kelas dengan orientasi stabilitas dan kesiapan kanal belajar."
            >
              <FormStepper
                items={[
                  { title: "Identitas", description: "Nama, program, guru.", isDone: true },
                  { title: "Jadwal & Kanal", description: "Format belajar dan delivery.", isActive: true },
                  { title: "Finalisasi", description: "Review kapasitas dan lampiran." },
                ]}
              />

              <div className="mt-5 grid gap-5 xl:grid-cols-2">
                <div className="space-y-4">
                  <Field
                    label="Nama kelas"
                    placeholder="OSHA Jumat 19.00"
                    helper="Gunakan nama yang langsung terbaca oleh admin dan orang tua."
                  />
                  <SelectField
                    label="Program"
                    value={program}
                    onChange={setProgram}
                    options={[
                      { label: "OSHA", value: "OSHA" },
                      { label: "RQA Lite", value: "RQA Lite" },
                      { label: "TNO", value: "TNO" },
                    ]}
                    helper="Program akan mempengaruhi pola jadwal dan billing."
                  />
                  <Field
                    label="Guru"
                    placeholder="Ustadz / Ustadzah"
                    helper="Pilih pengajar utama kelas."
                  />
                </div>

                <div className="space-y-4">
                  <RadioGroupField
                    label="Tipe kelas"
                    value={meetingType}
                    onChange={setMeetingType}
                    options={[
                      {
                        label: "Group",
                        value: "group",
                        description: "Fokus pada efisiensi kelas dan kesehatan kapasitas.",
                      },
                      {
                        label: "Private",
                        value: "private",
                        description: "Lebih personal, tapi biaya per siswa berbeda.",
                      },
                    ]}
                  />

                  <CheckboxGroupField
                    label="Channel belajar"
                    values={channels}
                    onChange={setChannels}
                    options={[
                      {
                        label: "Zoom",
                        value: "zoom",
                        description: "Kelas sinkron online.",
                      },
                      {
                        label: "Dashboard",
                        value: "dashboard",
                        description: "Materi, catatan, dan reminder di portal.",
                      },
                    ]}
                  />

                  <SwitchField
                    label="Auto Zoom aktif"
                    description="Jika aktif, kelas dianggap siap untuk reminder pre-class berbasis link Zoom."
                    checked={showZoom}
                    onChange={setShowZoom}
                  />
                </div>
              </div>

              <div className="mt-5">
                <UploadDropzone label="Lampiran kelas" description="Upload SOP kelas, daftar siswa, atau dokumen operasional lainnya." />
              </div>

              <div className="mt-5">
                <TextareaField
                  label="Catatan operasional"
                  placeholder="Tulis catatan terkait kebutuhan regroup, kondisi guru, atau stabilitas kelas."
                />
              </div>

              <div className="mt-5">
                <FormMessage
                  type="warning"
                  message="Sebelum membuat kelas baru, pastikan kapasitas minimum dan strategi stabilisasi siswa sudah jelas agar kelas tidak cepat masuk zona warning."
                />
              </div>

              <div className="mt-5 flex gap-2">
                <Button>Simpan</Button>
                <Button variant="secondary">Draft</Button>
              </div>
            </FormSection>
          </div>
        </>
      )}
    </DashboardShell>
  );
}