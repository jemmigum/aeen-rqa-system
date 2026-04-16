"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  Save,
  User,
  Users,
} from "lucide-react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";

type ProgramCode = "RQA" | "LITE" | "TNO" | "OSHA";

type CreateStudentResponse = {
  ok?: boolean;
  message?: string;
  data?: {
    id?: string;
    fullName?: string;
  };
};

function normalizePhone(value: string) {
  const digits = String(value || "").replace(/[^\d]/g, "");
  if (!digits) return "";

  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }

  if (digits.startsWith("62")) {
    return digits;
  }

  return digits;
}

export default function AdminTambahSiswaPage() {
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    city: "",
    className: "",
    parentName: "",
    gender: "",
    program: "OSHA" as ProgramCode,
    preferredDay: "",
    preferredTime: "",
    startDate: new Date().toISOString().slice(0, 10),
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [createdStudentId, setCreatedStudentId] = useState("");

  const formReady = useMemo(() => {
    return form.fullName.trim().length > 0;
  }, [form.fullName]);

  async function submitForm() {
    try {
      if (!form.fullName.trim()) {
        throw new Error("Nama siswa wajib diisi.");
      }

      setIsSubmitting(true);
      setError("");
      setSuccessMessage("");
      setCreatedStudentId("");

      const response = await fetch("/api/students", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          phone: normalizePhone(form.phone),
          email: form.email.trim(),
          city: form.city.trim(),
          className: form.className.trim(),
          parentName: form.parentName.trim(),
          gender: form.gender.trim(),
          program: form.program,
          preferredDay: form.preferredDay.trim(),
          preferredTime: form.preferredTime.trim(),
          startDate: form.startDate,
        }),
      });

      const json = (await response.json()) as CreateStudentResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal menambah siswa.");
      }

      setSuccessMessage(json.message || "Siswa berhasil ditambahkan.");
      setCreatedStudentId(json.data?.id || "");

      setForm((prev) => ({
        ...prev,
        fullName: "",
        phone: "",
        email: "",
        city: "",
        className: "",
        parentName: "",
        gender: "",
        preferredDay: "",
        preferredTime: "",
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah siswa.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DashboardShell>
      <Topbar
        title="Tambah Siswa"
        subtitle="Form input siswa baru agar admin tidak perlu masuk lewat import."
      />

      <div className="space-y-5">
        <div className="aeen-brand-panel aeen-premium-border overflow-hidden rounded-[28px] p-5 shadow-[var(--shadow-brand)]">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-4xl">
              <div className="mb-2.5 inline-flex items-center rounded-full border border-[rgba(37,134,154,0.18)] bg-[rgba(37,134,154,0.08)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                Form Siswa Baru
              </div>

              <h2 className="text-[28px] font-semibold tracking-tight text-[var(--foreground)] sm:text-[34px]">
                Input data siswa satuan
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted-foreground)]">
                Halaman ini dipakai untuk menambah siswa baru secara manual.
                Import tetap dipakai untuk upload massal.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link href="/admin/siswa">
                <Button variant="secondary">
                  <ArrowLeft className="h-4 w-4" />
                  Kembali ke daftar siswa
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {error ? (
          <div className="rounded-[18px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        {successMessage ? (
          <div className="rounded-[18px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium">{successMessage}</p>
                {createdStudentId ? (
                  <p className="text-xs opacity-90">
                    Student ID: {createdStudentId}
                  </p>
                ) : null}
              </div>

              <Link href="/admin/siswa">
                <Button variant="secondary">
                  <Users className="h-4 w-4" />
                  Lihat daftar siswa
                </Button>
              </Link>
            </div>
          </div>
        ) : null}

        <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Form"
              title="Data siswa"
              description="Isi data inti dulu. Field lain bisa dilengkapi setelah siswa masuk."
            />
            <PremiumCardBody className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                  <Input
                    value={form.fullName}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, fullName: e.target.value }))
                    }
                    className="pl-10"
                    placeholder="Nama lengkap siswa"
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                    Program
                  </label>
                  <select
                    value={form.program}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        program: e.target.value as ProgramCode,
                      }))
                    }
                    className="h-11 w-full rounded-[14px] border border-[var(--border)] bg-white px-3 text-sm text-[var(--foreground)] outline-none transition"
                  >
                    <option value="RQA">RQA</option>
                    <option value="LITE">LITE</option>
                    <option value="TNO">TNO</option>
                    <option value="OSHA">OSHA</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                    Tanggal Mulai
                  </label>
                  <div className="relative">
                    <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                    <Input
                      type="date"
                      value={form.startDate}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          startDate: e.target.value,
                        }))
                      }
                      className="pl-10"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                  Nama Orang Tua
                </label>
                <div className="relative">
                  <Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                  <Input
                    value={form.parentName}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        parentName: e.target.value,
                      }))
                    }
                    className="pl-10"
                    placeholder="Nama ayah / bunda"
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                    No. WhatsApp
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                    <Input
                      value={form.phone}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, phone: e.target.value }))
                      }
                      className="pl-10"
                      placeholder="08xxxxxxxxxx"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                    <Input
                      value={form.email}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, email: e.target.value }))
                      }
                      className="pl-10"
                      placeholder="email@contoh.com"
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                    Kelas
                  </label>
                  <div className="relative">
                    <BookOpen className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                    <Input
                      value={form.className}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          className: e.target.value,
                        }))
                      }
                      className="pl-10"
                      placeholder="Nama kelas"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                    Kota
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                    <Input
                      value={form.city}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, city: e.target.value }))
                      }
                      className="pl-10"
                      placeholder="Bandung"
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                    Gender
                  </label>
                  <select
                    value={form.gender}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, gender: e.target.value }))
                    }
                    className="h-11 w-full rounded-[14px] border border-[var(--border)] bg-white px-3 text-sm text-[var(--foreground)] outline-none transition"
                  >
                    <option value="">Pilih gender</option>
                    <option value="Ikhwan">Ikhwan</option>
                    <option value="Akhwat">Akhwat</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                    Hari Preferensi
                  </label>
                  <Input
                    value={form.preferredDay}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        preferredDay: e.target.value,
                      }))
                    }
                    placeholder="Selasa"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                    Jam Preferensi
                  </label>
                  <Input
                    value={form.preferredTime}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        preferredTime: e.target.value,
                      }))
                    }
                    placeholder="19.00"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  type="button"
                  onClick={() => void submitForm()}
                  disabled={isSubmitting || !formReady}
                >
                  {isSubmitting ? (
                    <>
                      <Save className="h-4 w-4" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Simpan Siswa
                    </>
                  )}
                </Button>

                <Link href="/admin/siswa">
                  <Button variant="secondary" type="button">
                    Batal
                  </Button>
                </Link>
              </div>
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Ringkasan"
              title="Preview data"
              description="Supaya admin bisa cek sebelum menyimpan."
            />
            <PremiumCardBody className="space-y-4">
              <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs text-[var(--muted-foreground)]">Nama Siswa</p>
                <p className="mt-1 text-base font-semibold text-[var(--foreground)]">
                  {form.fullName || "-"}
                </p>
              </div>

              <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs text-[var(--muted-foreground)]">Program</p>
                <p className="mt-1 text-base font-semibold text-[var(--foreground)]">
                  {form.program || "-"}
                </p>
              </div>

              <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs text-[var(--muted-foreground)]">Orang Tua</p>
                <p className="mt-1 text-base font-semibold text-[var(--foreground)]">
                  {form.parentName || "-"}
                </p>
              </div>

              <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs text-[var(--muted-foreground)]">Kontak</p>
                <p className="mt-1 text-sm font-medium text-[var(--foreground)]">
                  {form.phone || "-"}
                </p>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  {form.email || "-"}
                </p>
              </div>

              <div className="rounded-[20px] border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-700" />
                  <div>
                    <p className="text-sm font-semibold text-emerald-800">
                      Alur yang benar
                    </p>
                    <p className="mt-1 text-sm leading-6 text-emerald-700">
                      Tambah siswa satuan dilakukan di halaman ini. Import tetap
                      dipakai untuk input massal.
                    </p>
                  </div>
                </div>
              </div>
            </PremiumCardBody>
          </PremiumCard>
        </div>
      </div>
    </DashboardShell>
  );
}