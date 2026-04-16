"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  RefreshCcw,
  UploadCloud,
} from "lucide-react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";

type PreviewSlot = {
  slotIndex: number;
  day: string;
  time: string;
  teacherId: string;
  teacherName: string;
};

type PreviewRow = {
  studentId: string;
  excelStudentName: string;
  firestoreStudentName: string;
  excelProgram: string;
  firestoreProgram: string;
  teacherName: string;
  teacherId: string;
  slotCount: number;
  slots: PreviewSlot[];
  status: "valid" | "warning" | "error";
  notes: string[];
};

type SheetListResponse = {
  ok?: boolean;
  message?: string;
  sheets?: string[];
};

type ScheduleImportResponse = {
  ok?: boolean;
  message?: string;
  selectedSheet?: string;
  summary?: {
    totalRows: number;
    validRows: number;
    warningRows: number;
    errorRows: number;
    committedRows?: number;
  };
  items?: PreviewRow[];
};

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function SummaryCard({
  title,
  value,
  helper,
  tone,
}: {
  title: string;
  value: number | string;
  helper: string;
  tone?: "default" | "good" | "warn" | "bad";
}) {
  const toneClass =
    tone === "good"
      ? "border-emerald-200 bg-emerald-50"
      : tone === "warn"
        ? "border-amber-200 bg-amber-50"
        : tone === "bad"
          ? "border-rose-200 bg-rose-50"
          : "border-slate-200 bg-white";

  return (
    <div className={cn("rounded-2xl border p-4 shadow-sm", toneClass)}>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {title}
      </p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{helper}</p>
    </div>
  );
}

export default function AdminJadwalImportPage() {
  const [file, setFile] = useState<File | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState("");

  const [items, setItems] = useState<PreviewRow[]>([]);
  const [summary, setSummary] = useState<ScheduleImportResponse["summary"]>();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [isReadingSheets, setIsReadingSheets] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isCommitting, setIsCommitting] = useState(false);

  const hasErrors = useMemo(() => {
    return items.some((item) => item.status === "error");
  }, [items]);

  async function loadSheetNames(nextFile: File) {
    try {
      setIsReadingSheets(true);
      setError("");
      setMessage("");
      setItems([]);
      setSummary(undefined);

      const formData = new FormData();
      formData.append("file", nextFile);

      const response = await fetch("/api/schedules/import?action=sheets", {
        method: "POST",
        body: formData,
      });

      const json = (await response.json()) as SheetListResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal membaca daftar sheet.");
      }

      const sheets = Array.isArray(json.sheets) ? json.sheets : [];
      setSheetNames(sheets);
      setSelectedSheet(sheets[0] || "");
      setMessage(
        sheets.length
          ? `File terbaca. Pilih sheet yang ingin dipakai.`
          : "File berhasil dibaca, tetapi tidak ada sheet."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membaca sheet.");
      setSheetNames([]);
      setSelectedSheet("");
    } finally {
      setIsReadingSheets(false);
    }
  }

  async function submitImport(action: "preview" | "commit") {
    if (!file) {
      setError("Pilih file Excel dulu.");
      return;
    }

    if (!selectedSheet) {
      setError("Pilih sheet yang ingin dipakai.");
      return;
    }

    try {
      setError("");
      setMessage("");

      if (action === "preview") {
        setIsPreviewing(true);
      } else {
        setIsCommitting(true);
      }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("sheetName", selectedSheet);
      formData.append("action", action);

      const response = await fetch("/api/schedules/import", {
        method: "POST",
        body: formData,
      });

      const json = (await response.json()) as ScheduleImportResponse;

      if (!response.ok || !json.ok) {
        setItems(Array.isArray(json.items) ? json.items : []);
        setSummary(json.summary);
        throw new Error(json.message || "Gagal memproses import jadwal.");
      }

      setItems(Array.isArray(json.items) ? json.items : []);
      setSummary(json.summary);
      setMessage(
        json.message ||
          (action === "preview"
            ? "Preview jadwal berhasil dibuat."
            : "Import jadwal berhasil disimpan.")
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memproses import.");
    } finally {
      setIsPreviewing(false);
      setIsCommitting(false);
    }
  }

  function resetAll() {
    setFile(null);
    setSheetNames([]);
    setSelectedSheet("");
    setItems([]);
    setSummary(undefined);
    setMessage("");
    setError("");
  }

  return (
    <DashboardShell>
      <Topbar
        title="Import Jadwal"
        subtitle="Upload Excel, pilih sheet yang ingin dipakai, preview dulu, lalu commit ke jadwal final."
      />

      <div className="space-y-6">
        <div className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3">
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke dashboard admin
            </Link>

            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Import Jadwal Siswa
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Sistem tidak lagi bergantung pada nama sheet tertentu. Anda bisa
                pilih sheet mana yang mau dipakai.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              className="rounded-xl"
              onClick={resetAll}
              disabled={isReadingSheets || isPreviewing || isCommitting}
            >
              <RefreshCcw className="mr-2 h-4 w-4" />
              Reset
            </Button>
          </div>
        </div>

        <PremiumCard>
          <PremiumCardHeader
            title="Upload File Excel"
            description="Upload dulu file Excel, lalu pilih sheet yang mau dipakai untuk preview dan commit."
          />
          <PremiumCardBody className="space-y-5">
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex items-start gap-3">
                  <div className="rounded-2xl bg-white p-3 shadow-sm">
                    <FileSpreadsheet className="h-5 w-5 text-slate-700" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Pilih file Excel jadwal
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      Setelah file dipilih, sistem akan membaca daftar sheet.
                    </p>
                  </div>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50">
                  <UploadCloud className="h-4 w-4" />
                  Pilih File
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    className="hidden"
                    onChange={async (event) => {
                      const nextFile = event.target.files?.[0] || null;
                      setFile(nextFile);
                      setItems([]);
                      setSummary(undefined);
                      setMessage("");
                      setError("");
                      setSheetNames([]);
                      setSelectedSheet("");

                      if (nextFile) {
                        await loadSheetNames(nextFile);
                      }
                    }}
                  />
                </label>
              </div>

              <div className="mt-4 rounded-2xl bg-white px-4 py-3 text-sm text-slate-700 shadow-sm">
                <span className="font-semibold">File terpilih:</span>{" "}
                {file ? file.name : "Belum ada file"}
              </div>
            </div>

            {sheetNames.length > 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <label className="mb-2 block text-sm font-semibold text-slate-800">
                  Pilih Sheet
                </label>
                <select
                  value={selectedSheet}
                  onChange={(event) => setSelectedSheet(event.target.value)}
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none focus:border-slate-400"
                >
                  {sheetNames.map((sheet) => (
                    <option key={sheet} value={sheet}>
                      {sheet}
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-slate-500">
                  Preview dan commit akan memakai sheet ini.
                </p>
              </div>
            ) : null}

            {message ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                {message}
              </div>
            ) : null}

            {error ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                {error}
              </div>
            ) : null}

            <div className="flex flex-wrap gap-3">
              <Button
                className="rounded-xl"
                onClick={() => void submitImport("preview")}
                disabled={
                  !file ||
                  !selectedSheet ||
                  isReadingSheets ||
                  isPreviewing ||
                  isCommitting
                }
              >
                {isPreviewing ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <UploadCloud className="mr-2 h-4 w-4" />
                )}
                Preview Import
              </Button>

              <Button
                variant="secondary"
                className="rounded-xl"
                onClick={() => void submitImport("commit")}
                disabled={
                    !file ||
                    !selectedSheet ||
                    items.length === 0 ||
                    hasErrors ||
                    isReadingSheets ||
                    isPreviewing ||
                    isCommitting
                }
                >
                {isCommitting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                )}
                {isCommitting ? "Memproses..." : "Proses"}
                </Button>
            </div>
          </PremiumCardBody>
        </PremiumCard>

        {summary ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              title="Total Baris"
              value={summary.totalRows || 0}
              helper="Jumlah siswa terbaca dari sheet terpilih"
            />
            <SummaryCard
              title="Valid"
              value={summary.validRows || 0}
              helper="Bisa di-commit"
              tone="good"
            />
            <SummaryCard
              title="Warning"
              value={summary.warningRows || 0}
              helper="Masih bisa lanjut, tapi perlu dicek"
              tone="warn"
            />
            <SummaryCard
              title="Error"
              value={summary.errorRows || 0}
              helper="Harus dibetulkan dulu"
              tone="bad"
            />
          </div>
        ) : null}

        <PremiumCard>
          <PremiumCardHeader
            title="Hasil Preview"
            description="Student ID menjadi acuan utama. Anda bebas memilih sheet mana yang dipakai."
          />
          <PremiumCardBody>
            {items.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
                Belum ada data preview.
              </div>
            ) : (
              <div className="space-y-4">
                {items.map((item, index) => {
                  const toneClass =
                    item.status === "valid"
                      ? "border-emerald-200 bg-emerald-50"
                      : item.status === "warning"
                        ? "border-amber-200 bg-amber-50"
                        : "border-rose-200 bg-rose-50";

                  return (
                    <div
                      key={`${item.studentId}-${index}`}
                      className={cn("rounded-2xl border p-4", toneClass)}
                    >
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {item.studentId} —{" "}
                            {item.firestoreStudentName || item.excelStudentName || "-"}
                          </p>
                          <p className="mt-1 text-xs text-slate-600">
                            Excel: {item.excelStudentName || "-"} • Program Excel:{" "}
                            {item.excelProgram || "-"} • Program Firestore:{" "}
                            {item.firestoreProgram || "-"}
                          </p>
                          <p className="mt-1 text-xs text-slate-600">
                            Guru: {item.teacherName || "-"}{" "}
                            {item.teacherId ? `(${item.teacherId})` : ""}
                          </p>
                        </div>

                        <div
                          className={cn(
                            "inline-flex rounded-full px-3 py-1 text-xs font-semibold",
                            item.status === "valid"
                              ? "bg-emerald-100 text-emerald-700"
                              : item.status === "warning"
                                ? "bg-amber-100 text-amber-700"
                                : "bg-rose-100 text-rose-700"
                          )}
                        >
                          {item.status === "valid"
                            ? "Valid"
                            : item.status === "warning"
                              ? "Warning"
                              : "Error"}
                        </div>
                      </div>

                      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                        {item.slots.map((slot) => (
                          <div
                            key={`${item.studentId}-${slot.slotIndex}-${slot.day}`}
                            className="rounded-xl border border-white/70 bg-white/70 px-3 py-2 text-sm text-slate-700"
                          >
                            <span className="font-semibold">Slot {slot.slotIndex}</span>
                            <div className="mt-1">
                              {slot.day} • {slot.time}
                            </div>
                          </div>
                        ))}
                      </div>

                      {item.notes.length ? (
                        <div className="mt-4 space-y-2">
                          {item.notes.map((note, noteIndex) => (
                            <div
                              key={`${item.studentId}-note-${noteIndex}`}
                              className="flex items-start gap-2 rounded-xl bg-white/70 px-3 py-2 text-sm text-slate-700"
                            >
                              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                              <span>{note}</span>
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </PremiumCardBody>
        </PremiumCard>
      </div>
    </DashboardShell>
  );
}