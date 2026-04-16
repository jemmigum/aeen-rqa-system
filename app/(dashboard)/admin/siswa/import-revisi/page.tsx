"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";
import {
  ArrowLeft,
  Download,
  FileSpreadsheet,
  RefreshCcw,
  Upload,
  Users,
  FileUp,
} from "lucide-react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";

type ImportMode = "update_only" | "create_if_missing";

type PreviewRow = {
  studentId: string;
  fullName?: string;
  phone?: string;
  preferredDay?: string;
  preferredTime?: string;
  program?: string;
  className?: string;
  gender?: string;
  parentName?: string;
  startDate?: string;
  email?: string;
  city?: string;
};

type BulkImportResponse = {
  ok?: boolean;
  message?: string;
  summary?: {
    totalRows: number;
    updated: number;
    created: number;
    skipped: number;
    notFound: number;
    invalid: number;
    mode: ImportMode;
  };
  results?: Array<{
    rowNumber: number;
    studentId: string;
    status: "updated" | "created" | "skipped" | "not_found" | "invalid";
    message: string;
    changedFields?: string[];
  }>;
};

function clean(value: unknown) {
  return String(value || "").trim();
}

function normalizeObjectKeys(row: Record<string, unknown>) {
  const normalized: Record<string, unknown> = {};

  Object.entries(row).forEach(([key, value]) => {
    normalized[String(key || "").trim()] = value;
  });

  return normalized;
}

function excelFractionToTime(value: number) {
  const totalMinutes = Math.round(value * 24 * 60);
  const hour = Math.floor(totalMinutes / 60) % 24;
  const minute = totalMinutes % 60;
  return `${String(hour).padStart(2, "0")}.${String(minute).padStart(2, "0")}`;
}

function normalizeTimeValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "";

  if (typeof value === "number" && Number.isFinite(value)) {
    if (value >= 0 && value < 1) {
      return excelFractionToTime(value);
    }

    const numericText = String(value);
    if (/^\d{1,2}(\.\d{1,2})?$/.test(numericText)) {
      const [h, m = "00"] = numericText.split(".");
      return `${h.padStart(2, "0")}.${m.padEnd(2, "0").slice(0, 2)}`;
    }

    return numericText;
  }

  const text = clean(value);

  if (!text) return "";

  const numeric = Number(text);
  if (!Number.isNaN(numeric) && numeric >= 0 && numeric < 1) {
    return excelFractionToTime(numeric);
  }

  if (/^\d{1,2}:\d{1,2}$/.test(text)) {
    const [h, m] = text.split(":");
    return `${h.padStart(2, "0")}.${m.padStart(2, "0")}`;
  }

  if (/^\d{1,2}\.\d{1,2}$/.test(text)) {
    const [h, m] = text.split(".");
    return `${h.padStart(2, "0")}.${m.padStart(2, "0")}`;
  }

  if (/^\d{1,2}$/.test(text)) {
    return `${text.padStart(2, "0")}.00`;
  }

  return text;
}

function normalizePreviewRow(rawRow: Record<string, unknown>): PreviewRow {
  const row = normalizeObjectKeys(rawRow);

  return {
    studentId: clean(row.studentId || row.StudentID).toUpperCase(),
    fullName: clean(row.fullName || row["Nama Lengkap"]),
    phone: clean(
      row.phone || row.NoWhatsapp || row.NoWhatsApp || row.whatsapp,
    ),
    preferredDay: clean(row.preferredDay || row.hariKBM || row["Hari KBM"]),
    preferredTime: normalizeTimeValue(row.preferredTime || row.jam || row.Jam),
    program: clean(row.program || row.Program).toUpperCase(),
    className: clean(row.className),
    gender: clean(row.gender || row.Gender),
    parentName: clean(row.parentName),
    startDate: clean(row.startDate),
    email: clean(row.email),
    city: clean(row.city),
  };
}

function downloadRevisionTemplate() {
  const rows = [
    {
      studentId: "OSID-25-2087",
      fullName: "Malinudinah",
      phone: "6285869015220",
      preferredDay: "Sabtu",
      preferredTime: "19.00",
      program: "OSHA",
      className: "OSHA Sabtu 19.00",
      gender: "Akhwat",
      parentName: "Ibu Malinudinah",
      startDate: "2026-04-01",
      email: "",
      city: "Bandung",
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "ImportSiswa");
  XLSX.writeFile(workbook, "template_import_siswa.xlsx");
}

export default function StudentImportRevisionPage() {
  const [rows, setRows] = useState<PreviewRow[]>([]);
  const [fileName, setFileName] = useState("");
  const [mode, setMode] = useState<ImportMode>("update_only");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<BulkImportResponse | null>(null);

  async function handleFileChange(file: File | null) {
    try {
      setError("");
      setResult(null);

      if (!file) {
        setRows([]);
        setFileName("");
        return;
      }

      setFileName(file.name);

      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, {
        type: "array",
        cellDates: false,
        raw: true,
      });
      const firstSheet = workbook.SheetNames[0];

      if (!firstSheet) {
        throw new Error("Sheet Excel tidak ditemukan.");
      }

      const worksheet = workbook.Sheets[firstSheet];
      const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
        defval: "",
        raw: true,
      });

      const normalized = json
        .map(normalizePreviewRow)
        .filter((item) => item.studentId);

      if (!normalized.length) {
        throw new Error(
          "Tidak ada data valid yang terbaca dari file. Pastikan kolom StudentID / studentId ada.",
        );
      }

      setRows(normalized);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membaca file.");
      setRows([]);
      setFileName("");
    }
  }

  async function submitImport() {
    try {
      if (!rows.length) {
        throw new Error("Upload file import terlebih dahulu.");
      }

      setIsSubmitting(true);
      setError("");
      setResult(null);

      const response = await fetch("/api/students/bulk-revise", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          mode,
          rows,
        }),
      });

      const json = (await response.json()) as BulkImportResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal memproses import siswa.");
      }

      setResult(json);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memproses import siswa.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const previewRows = useMemo(() => rows.slice(0, 12), [rows]);
  const resultRows = useMemo(() => result?.results?.slice(0, 20) || [], [result]);

  return (
    <DashboardShell>
      <Topbar
        title="Import Data Siswa"
        subtitle="Upload Excel untuk revisi siswa lama atau tambah siswa baru berbasis StudentID."
      />

      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/admin/siswa">
            <Button variant="secondary">
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Data Siswa
            </Button>
          </Link>

          <Button variant="secondary" onClick={downloadRevisionTemplate}>
            <Download className="h-4 w-4" />
            Download Template
          </Button>
        </div>

        <PremiumCard>
          <PremiumCardHeader
            title="Mode Import"
            description="Pilih apakah file dipakai untuk revisi siswa lama saja atau sekaligus membuat siswa baru."
          />
          <PremiumCardBody className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <button
                type="button"
                onClick={() => setMode("update_only")}
                className={`rounded-[20px] border p-4 text-left transition ${
                  mode === "update_only"
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-800"
                }`}
              >
                <div className="flex items-start gap-3">
                  <FileUp className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <p className="font-semibold">Revisi Siswa Lama</p>
                    <p className={`mt-1 text-sm ${mode === "update_only" ? "text-slate-200" : "text-slate-500"}`}>
                      StudentID harus sudah ada. Kalau tidak ada, hasilnya not_found.
                    </p>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode("create_if_missing")}
                className={`rounded-[20px] border p-4 text-left transition ${
                  mode === "create_if_missing"
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-800"
                }`}
              >
                <div className="flex items-start gap-3">
                  <Users className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <p className="font-semibold">Tambah Jika Belum Ada</p>
                    <p className={`mt-1 text-sm ${mode === "create_if_missing" ? "text-slate-200" : "text-slate-500"}`}>
                      StudentID baru akan dibuat sebagai siswa baru, sedangkan yang lama tetap direvisi.
                    </p>
                  </div>
                </div>
              </button>
            </div>

            <div className="rounded-[16px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              {mode === "update_only"
                ? "Mode aktif: hanya revisi siswa lama. StudentID yang tidak ditemukan tidak akan dibuat."
                : "Mode aktif: siswa baru boleh dibuat jika StudentID belum ada. Untuk siswa baru, Nama Lengkap dan Program wajib diisi."}
            </div>
          </PremiumCardBody>
        </PremiumCard>

        <PremiumCard>
          <PremiumCardHeader
            title="Upload File Excel"
            description="Kolom aman: studentId, fullName, phone, preferredDay, preferredTime, program, className, gender, parentName, startDate."
          />
          <PremiumCardBody className="space-y-4">
            <div className="rounded-[20px] border border-dashed border-slate-300 bg-slate-50 p-5">
              <label className="flex cursor-pointer flex-col items-center justify-center gap-3 text-center">
                <div className="rounded-2xl bg-white p-3 shadow-sm">
                  <FileSpreadsheet className="h-6 w-6 text-slate-700" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Pilih file import siswa
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Mendukung .xlsx, .xls, dan .csv
                  </p>
                </div>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(event) =>
                    void handleFileChange(event.target.files?.[0] || null)
                  }
                />
                <div className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white">
                  <Upload className="h-4 w-4" />
                  Upload File
                </div>
              </label>
            </div>

            {fileName ? (
              <div className="rounded-[16px] border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
                File aktif: <span className="font-semibold">{fileName}</span>
              </div>
            ) : null}

            {error ? (
              <div className="rounded-[16px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Button onClick={submitImport} disabled={isSubmitting || !rows.length}>
                <Upload className="h-4 w-4" />
                {isSubmitting ? "Memproses..." : "Proses Import"}
              </Button>

              <Button
                variant="secondary"
                onClick={() => {
                  setRows([]);
                  setFileName("");
                  setResult(null);
                  setError("");
                }}
              >
                <RefreshCcw className="h-4 w-4" />
                Reset
              </Button>
            </div>
          </PremiumCardBody>
        </PremiumCard>

        <PremiumCard>
          <PremiumCardHeader
            title="Preview Data"
            description={`Menampilkan ${previewRows.length} baris pertama dari ${rows.length} baris yang terbaca.`}
          />
          <PremiumCardBody>
            {!rows.length ? (
              <div className="rounded-[16px] border border-dashed border-slate-200 p-5 text-sm text-slate-500">
                Belum ada file yang diupload.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-slate-500">
                      <th className="px-3 py-2">StudentID</th>
                      <th className="px-3 py-2">Nama</th>
                      <th className="px-3 py-2">No HP</th>
                      <th className="px-3 py-2">Hari KBM</th>
                      <th className="px-3 py-2">Jam</th>
                      <th className="px-3 py-2">Program</th>
                      <th className="px-3 py-2">Kelas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((row, index) => (
                      <tr key={`${row.studentId}-${index}`} className="border-b border-slate-100">
                        <td className="px-3 py-2 font-medium text-slate-900">{row.studentId}</td>
                        <td className="px-3 py-2">{row.fullName || "-"}</td>
                        <td className="px-3 py-2">{row.phone || "-"}</td>
                        <td className="px-3 py-2">{row.preferredDay || "-"}</td>
                        <td className="px-3 py-2">{row.preferredTime || "-"}</td>
                        <td className="px-3 py-2">{row.program || "-"}</td>
                        <td className="px-3 py-2">{row.className || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </PremiumCardBody>
        </PremiumCard>

        {result?.summary ? (
          <PremiumCard>
            <PremiumCardHeader
              title="Hasil Proses"
              description="Ringkasan hasil import siswa."
            />
            <PremiumCardBody className="space-y-4">
              <div className="grid gap-3 md:grid-cols-6">
                <div className="rounded-[16px] bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">Total</p>
                  <p className="mt-1 text-xl font-semibold text-slate-900">
                    {result.summary.totalRows}
                  </p>
                </div>
                <div className="rounded-[16px] bg-emerald-50 p-4">
                  <p className="text-xs text-emerald-600">Updated</p>
                  <p className="mt-1 text-xl font-semibold text-emerald-700">
                    {result.summary.updated}
                  </p>
                </div>
                <div className="rounded-[16px] bg-sky-50 p-4">
                  <p className="text-xs text-sky-600">Created</p>
                  <p className="mt-1 text-xl font-semibold text-sky-700">
                    {result.summary.created}
                  </p>
                </div>
                <div className="rounded-[16px] bg-amber-50 p-4">
                  <p className="text-xs text-amber-600">Skipped</p>
                  <p className="mt-1 text-xl font-semibold text-amber-700">
                    {result.summary.skipped}
                  </p>
                </div>
                <div className="rounded-[16px] bg-rose-50 p-4">
                  <p className="text-xs text-rose-600">Not Found</p>
                  <p className="mt-1 text-xl font-semibold text-rose-700">
                    {result.summary.notFound}
                  </p>
                </div>
                <div className="rounded-[16px] bg-slate-100 p-4">
                  <p className="text-xs text-slate-500">Invalid</p>
                  <p className="mt-1 text-xl font-semibold text-slate-800">
                    {result.summary.invalid}
                  </p>
                </div>
              </div>

              <div className="rounded-[16px] border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
                Mode proses: <span className="font-semibold">{result.summary.mode}</span>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-slate-500">
                      <th className="px-3 py-2">Baris</th>
                      <th className="px-3 py-2">StudentID</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Pesan</th>
                      <th className="px-3 py-2">Field</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resultRows.map((item, index) => (
                      <tr key={`${item.studentId}-${item.rowNumber}-${index}`} className="border-b border-slate-100">
                        <td className="px-3 py-2">{item.rowNumber}</td>
                        <td className="px-3 py-2 font-medium text-slate-900">
                          {item.studentId || "-"}
                        </td>
                        <td className="px-3 py-2">{item.status}</td>
                        <td className="px-3 py-2">{item.message}</td>
                        <td className="px-3 py-2">
                          {item.changedFields?.length ? item.changedFields.join(", ") : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </PremiumCardBody>
          </PremiumCard>
        ) : null}
      </div>
    </DashboardShell>
  );
}