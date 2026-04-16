"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Loader2,
  Plus,
  RefreshCcw,
  Save,
  Search,
  UserCog,
  Users,
  Video,
} from "lucide-react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";

const DAY_OPTIONS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

const TIME_OPTIONS = [
  "05.00",
  "08.00",
  "09.00",
  "10.00",
  "11.00",
  "13.00",
  "14.00",
  "16.00",
  "17.00",
  "19.00",
  "20.00",
];

type TeacherDoc = {
  id: string;
  teacherName: string;
  teacherCode: string;
  teacherUserId?: string;
  username?: string;
  zoomLink: string;
  zoomMeetingId: string;
  zoomPasscode: string;
  availableDays: string[];
  availableTimes: string[];
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
};

type TeachersApiResponse = {
  ok?: boolean;
  source?: string;
  items?: TeacherDoc[];
  message?: string;
};

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function stripTeacherTitle(value: string) {
  return value
    .trim()
    .replace(/^(ustadzah|ustadz|ust\.?|ustazah|ustaz)\s+/i, "")
    .trim();
}

function normalizeTeacherId(value: string) {
  const cleaned = slugify(value);
  if (!cleaned) return "";
  return cleaned.startsWith("teacher-") ? cleaned : `teacher-${cleaned}`;
}

function buildTeacherId(inputId: string, inputName: string) {
  const byId = normalizeTeacherId(inputId);
  if (byId) return byId;
  return normalizeTeacherId(stripTeacherTitle(inputName));
}

function sortTimes(values: string[]) {
  return [...values].sort((a, b) => {
    const [ah, am] = a.split(".").map(Number);
    const [bh, bm] = b.split(".").map(Number);
    return ah * 60 + am - (bh * 60 + bm);
  });
}

function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
      {children}
    </label>
  );
}

function MultiToggleChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-xl border px-3 py-2 text-sm font-medium transition",
        active
          ? "border-slate-900 bg-slate-900 text-white"
          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
      )}
    >
      {label}
    </button>
  );
}

function SmallStatCard({
  title,
  value,
  helper,
  icon,
}: {
  title: string;
  value: string | number;
  helper?: string;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
          {helper ? <p className="mt-1 text-xs text-slate-500">{helper}</p> : null}
        </div>
        <div className="rounded-xl bg-slate-100 p-2 text-slate-600">{icon}</div>
      </div>
    </div>
  );
}

export default function AdminMasterGuruPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [teachers, setTeachers] = useState<TeacherDoc[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedTeacherId, setSelectedTeacherId] = useState<string>("");
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  const [teacherIdInput, setTeacherIdInput] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [teacherCode, setTeacherCode] = useState("");
  const [zoomLink, setZoomLink] = useState("");
  const [zoomMeetingId, setZoomMeetingId] = useState("");
  const [zoomPasscode, setZoomPasscode] = useState("");
  const [availableDays, setAvailableDays] = useState<string[]>([]);
  const [availableTimes, setAvailableTimes] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const filteredTeachers = useMemo(() => {
    const text = searchQuery.trim().toLowerCase();
    if (!text) return teachers;

    return teachers.filter((teacher) => {
      return (
        teacher.teacherName.toLowerCase().includes(text) ||
        teacher.teacherCode.toLowerCase().includes(text) ||
        teacher.id.toLowerCase().includes(text) ||
        String(teacher.teacherUserId || "")
          .toLowerCase()
          .includes(text) ||
        String(teacher.username || "")
          .toLowerCase()
          .includes(text)
      );
    });
  }, [searchQuery, teachers]);

  const selectedTeacher = useMemo(() => {
    if (!selectedTeacherId) return null;
    return teachers.find((item) => item.id === selectedTeacherId) ?? null;
  }, [selectedTeacherId, teachers]);

  const stats = useMemo(() => {
    const total = teachers.length;
    const active = teachers.filter((item) => item.isActive).length;
    const inactive = total - active;
    const withMorning0500 = teachers.filter((item) =>
      item.availableTimes.includes("05.00")
    ).length;

    return {
      total,
      active,
      inactive,
      withMorning0500,
    };
  }, [teachers]);

  function resetForm() {
    setTeacherIdInput("");
    setTeacherName("");
    setTeacherCode("");
    setZoomLink("");
    setZoomMeetingId("");
    setZoomPasscode("");
    setAvailableDays([]);
    setAvailableTimes([]);
    setIsActive(true);
    setSaveMessage(null);
  }

  function fillFormFromTeacher(teacher: TeacherDoc) {
    setTeacherIdInput(teacher.id);
    setTeacherName(teacher.teacherName);
    setTeacherCode(teacher.teacherCode);
    setZoomLink(teacher.zoomLink || "");
    setZoomMeetingId(teacher.zoomMeetingId || "");
    setZoomPasscode(teacher.zoomPasscode || "");
    setAvailableDays(teacher.availableDays ?? []);
    setAvailableTimes(sortTimes(teacher.availableTimes ?? []));
    setIsActive(teacher.isActive);
    setSaveMessage(null);
  }

  async function loadTeachers() {
    try {
      setIsLoading(true);
      setErrorMessage(null);

      const response = await fetch("/api/teachers", {
        method: "GET",
        cache: "no-store",
      });

      const json = (await response.json()) as TeachersApiResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal memuat data guru.");
      }

      const rows = Array.isArray(json.items) ? json.items : [];
      setTeachers(rows);

      if (!isCreatingNew) {
        setSelectedTeacherId((prev) => {
          if (prev && rows.some((item) => item.id === prev)) return prev;
          return rows[0]?.id || "";
        });
      }
    } catch (error) {
      console.error(error);
      setErrorMessage(
        error instanceof Error ? error.message : "Gagal memuat data guru."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadTeachers();
  }, []);

  useEffect(() => {
    if (isCreatingNew) {
      resetForm();
      return;
    }

    if (selectedTeacher) {
      fillFormFromTeacher(selectedTeacher);
    }
  }, [selectedTeacherId, isCreatingNew, selectedTeacher]);

  function toggleDay(day: string) {
    setAvailableDays((prev) =>
      prev.includes(day) ? prev.filter((item) => item !== day) : [...prev, day]
    );
  }

  function toggleTime(time: string) {
    setAvailableTimes((prev) => {
      const next = prev.includes(time)
        ? prev.filter((item) => item !== time)
        : [...prev, time];

      return sortTimes(next);
    });
  }

  function handleCreateNew() {
    setIsCreatingNew(true);
    setSelectedTeacherId("");
    resetForm();
    setAvailableDays([...DAY_OPTIONS]);
  }

  function handleSelectTeacher(id: string) {
    setIsCreatingNew(false);
    setSelectedTeacherId(id);
  }

  async function persistTeacher(forcedActive?: boolean) {
    const finalTeacherName = teacherName.trim();
    const finalTeacherCode = teacherCode.trim().toUpperCase();
    const finalTeacherId = isCreatingNew
      ? buildTeacherId(teacherIdInput, finalTeacherName)
      : teacherIdInput.trim();
    const finalIsActive =
      typeof forcedActive === "boolean" ? forcedActive : isActive;

    if (!finalTeacherName) {
      setSaveMessage("Nama guru wajib diisi.");
      return false;
    }

    if (!finalTeacherId) {
      setSaveMessage("ID guru wajib diisi.");
      return false;
    }

    if (!finalTeacherCode) {
      setSaveMessage("Kode guru wajib diisi.");
      return false;
    }

    if (availableDays.length === 0) {
      setSaveMessage("Pilih minimal 1 hari aktif.");
      return false;
    }

    if (availableTimes.length === 0) {
      setSaveMessage("Pilih minimal 1 jam aktif.");
      return false;
    }

    try {
      setIsSubmitting(true);
      setSaveMessage(null);

      const response = await fetch("/api/teachers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: finalTeacherId,
          teacherName: finalTeacherName,
          teacherCode: finalTeacherCode,
          zoomLink: zoomLink.trim(),
          zoomMeetingId: zoomMeetingId.trim(),
          zoomPasscode: zoomPasscode.trim(),
          availableDays,
          availableTimes: sortTimes(availableTimes),
          isActive: finalIsActive,
        }),
      });

      const json = (await response.json()) as {
        ok?: boolean;
        message?: string;
      };

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal menyimpan data guru.");
      }

      setIsActive(finalIsActive);
      setSaveMessage(
        json.message ||
          (isCreatingNew
            ? `Guru baru ${finalTeacherName} berhasil ditambahkan.`
            : `Data ${finalTeacherName} berhasil diperbarui.`)
      );

      await loadTeachers();
      setIsCreatingNew(false);
      setSelectedTeacherId(finalTeacherId);
      return true;
    } catch (error) {
      console.error(error);
      setSaveMessage(
        error instanceof Error ? error.message : "Gagal menyimpan data guru."
      );
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSave() {
    await persistTeacher();
  }

  async function handleToggleStatus(nextActive: boolean) {
    if (isCreatingNew) {
      setIsActive(nextActive);
      setSaveMessage(
        nextActive
          ? "Status guru baru diset ke Aktif. Silakan simpan."
          : "Status guru baru diset ke Nonaktif. Silakan simpan."
      );
      return;
    }

    if (!selectedTeacher) return;

    const actionLabel = nextActive ? "mengaktifkan" : "menonaktifkan";
    const confirmed = window.confirm(
      `Yakin ingin ${actionLabel} ${selectedTeacher.teacherName}?`
    );

    if (!confirmed) return;

    await persistTeacher(nextActive);
  }

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar
          title="Master Guru"
          subtitle="Memuat daftar guru, hari aktif, dan jam aktif."
        />
        <LoadingState
          title="Memuat master guru"
          description="Menyiapkan daftar guru, hari aktif, dan jam aktif."
        />
      </DashboardShell>
    );
  }

  if (errorMessage) {
    return (
      <DashboardShell>
        <Topbar
          title="Master Guru"
          subtitle="Terjadi kendala saat memuat data guru."
        />
        <ErrorState
          title="Master guru gagal dimuat"
          description={errorMessage}
          actionLabel="Coba lagi"
          onAction={() => window.location.reload()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Master Guru"
        subtitle="Admin bisa tambah guru, atur hari aktif, jam aktif, akun login, dan Zoom tanpa coding."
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
                Master Guru
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Admin bisa tambah guru, atur hari aktif, jam aktif, dan sinkron
                akun login tanpa perlu ubah coding.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              className="rounded-xl"
              onClick={() => void loadTeachers()}
              disabled={isSubmitting}
            >
              <RefreshCcw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
            <Button className="rounded-xl" onClick={handleCreateNew}>
              <Plus className="mr-2 h-4 w-4" />
              Tambah Guru
            </Button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <SmallStatCard
            title="Total Guru"
            value={stats.total}
            helper="Master guru tenant ini"
            icon={<Users className="h-5 w-5" />}
          />
          <SmallStatCard
            title="Guru Aktif"
            value={stats.active}
            helper="Sedang aktif mengajar"
            icon={<Check className="h-5 w-5" />}
          />
          <SmallStatCard
            title="Guru Nonaktif"
            value={stats.inactive}
            helper="Bisa diaktifkan lagi"
            icon={<UserCog className="h-5 w-5" />}
          />
          <SmallStatCard
            title="Punya Slot 05.00"
            value={stats.withMorning0500}
            helper="Guru tersedia subuh"
            icon={<Video className="h-5 w-5" />}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="space-y-6 xl:col-span-4">
            <PremiumCard>
              <PremiumCardHeader
                title="Daftar Guru"
                description="Pilih guru untuk edit data, login, dan jadwal aktif."
              />
              <PremiumCardBody className="space-y-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Cari nama / kode / id guru"
                    className="h-12 w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-slate-400"
                  />
                </div>

                <div className="space-y-3">
                  {filteredTeachers.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                      Tidak ada guru yang cocok.
                    </div>
                  ) : (
                    filteredTeachers.map((teacher) => {
                      const isActiveCard =
                        !isCreatingNew && selectedTeacherId === teacher.id;

                      return (
                        <button
                          key={teacher.id}
                          type="button"
                          onClick={() => handleSelectTeacher(teacher.id)}
                          className={cn(
                            "w-full rounded-2xl border p-4 text-left transition",
                            isActiveCard
                              ? "border-slate-900 bg-slate-900 text-white shadow-md"
                              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                          )}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p
                                className={cn(
                                  "text-sm font-semibold",
                                  isActiveCard ? "text-white" : "text-slate-900"
                                )}
                              >
                                {teacher.teacherName}
                              </p>
                              <p
                                className={cn(
                                  "mt-1 text-xs",
                                  isActiveCard ? "text-slate-300" : "text-slate-500"
                                )}
                              >
                                {teacher.teacherCode} • {teacher.id}
                              </p>
                              <p
                                className={cn(
                                  "mt-1 text-xs",
                                  isActiveCard ? "text-slate-300" : "text-slate-500"
                                )}
                              >
                                {teacher.teacherUserId || "-"}{" "}
                                {teacher.username ? `• ${teacher.username}` : ""}
                              </p>
                            </div>

                            <span
                              className={cn(
                                "rounded-full px-2.5 py-1 text-[11px] font-semibold",
                                isActiveCard
                                  ? "bg-white/10 text-white"
                                  : teacher.isActive
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-slate-100 text-slate-600"
                              )}
                            >
                              {teacher.isActive ? "Aktif" : "Nonaktif"}
                            </span>
                          </div>

                          <div className="mt-3 text-xs">
                            <p
                              className={cn(
                                isActiveCard ? "text-slate-200" : "text-slate-500"
                              )}
                            >
                              Hari: {teacher.availableDays.join(", ") || "-"}
                            </p>
                            <p
                              className={cn(
                                "mt-1",
                                isActiveCard ? "text-slate-200" : "text-slate-500"
                              )}
                            >
                              Jam: {teacher.availableTimes.join(", ") || "-"}
                            </p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </PremiumCardBody>
            </PremiumCard>
          </div>

          <div className="space-y-6 xl:col-span-8">
            <PremiumCard>
              <PremiumCardHeader
                title={isCreatingNew ? "Tambah Guru Baru" : "Form Guru"}
                description="Atur master guru dari dashboard, bukan dari coding."
              />

              <PremiumCardBody className="space-y-6">
                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <FieldLabel>ID Guru</FieldLabel>
                    <input
                      value={teacherIdInput}
                      onChange={(event) => setTeacherIdInput(event.target.value)}
                      placeholder="teacher-shani"
                      disabled={!isCreatingNew}
                      className={cn(
                        "h-12 w-full rounded-2xl border px-4 text-sm text-slate-800 outline-none transition",
                        isCreatingNew
                          ? "border-slate-200 bg-white focus:border-slate-400"
                          : "border-slate-200 bg-slate-50 text-slate-500"
                      )}
                    />
                    <p className="mt-2 text-xs text-slate-500">
                      Kosongkan saja saat tambah baru. Sistem akan membentuk
                      format seperti <span className="font-semibold">teacher-shani</span>.
                    </p>
                  </div>

                  <div className="md:col-span-2">
                    <FieldLabel>Nama Guru</FieldLabel>
                    <input
                      value={teacherName}
                      onChange={(event) => setTeacherName(event.target.value)}
                      placeholder="Ustadzah Shani"
                      className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition focus:border-slate-400"
                    />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <FieldLabel>Kode Guru</FieldLabel>
                    <input
                      value={teacherCode}
                      onChange={(event) => setTeacherCode(event.target.value.toUpperCase())}
                      placeholder="SHANI"
                      className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition focus:border-slate-400"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <FieldLabel>Status Guru</FieldLabel>
                    <div className="flex flex-wrap gap-2">
                      <MultiToggleChip
                        label="Aktif"
                        active={isActive}
                        onClick={() => setIsActive(true)}
                      />
                      <MultiToggleChip
                        label="Nonaktif"
                        active={!isActive}
                        onClick={() => setIsActive(false)}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid gap-4">
                  <div>
                    <FieldLabel>Hari Aktif</FieldLabel>
                    <div className="flex flex-wrap gap-2">
                      {DAY_OPTIONS.map((day) => (
                        <MultiToggleChip
                          key={day}
                          label={day}
                          active={availableDays.includes(day)}
                          onClick={() => toggleDay(day)}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid gap-4">
                  <div>
                    <FieldLabel>Jam Aktif</FieldLabel>
                    <div className="flex flex-wrap gap-2">
                      {TIME_OPTIONS.map((time) => (
                        <MultiToggleChip
                          key={time}
                          label={time}
                          active={availableTimes.includes(time)}
                          onClick={() => toggleTime(time)}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-800">
                    Ringkasan ketersediaan
                  </p>
                  <p className="mt-2 text-sm text-slate-600">
                    Hari: {availableDays.join(", ") || "-"}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    Jam: {availableTimes.join(", ") || "-"}
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <div className="md:col-span-3">
                    <FieldLabel>Zoom Link</FieldLabel>
                    <input
                      value={zoomLink}
                      onChange={(event) => setZoomLink(event.target.value)}
                      placeholder="https://zoom.us/j/..."
                      className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition focus:border-slate-400"
                    />
                  </div>

                  <div>
                    <FieldLabel>Zoom Meeting ID</FieldLabel>
                    <input
                      value={zoomMeetingId}
                      onChange={(event) => setZoomMeetingId(event.target.value)}
                      placeholder="123 456 7890"
                      className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition focus:border-slate-400"
                    />
                  </div>

                  <div>
                    <FieldLabel>Zoom Passcode</FieldLabel>
                    <input
                      value={zoomPasscode}
                      onChange={(event) => setZoomPasscode(event.target.value)}
                      placeholder="123456"
                      className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition focus:border-slate-400"
                    />
                  </div>
                </div>
              </PremiumCardBody>
            </PremiumCard>

            <div className="sticky bottom-4 z-10 rounded-3xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="text-sm text-slate-500">
                  {saveMessage ??
                    "Perubahan guru belum disimpan. Guru baru akan otomatis dibuat juga di users."}
                </div>

                <div className="flex flex-wrap gap-2">
                  {!isCreatingNew ? (
                    isActive ? (
                      <Button
                        variant="secondary"
                        className="rounded-xl"
                        onClick={() => void handleToggleStatus(false)}
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : null}
                        Nonaktifkan Guru
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        className="rounded-xl"
                        onClick={() => void handleToggleStatus(true)}
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : null}
                        Aktifkan Lagi
                      </Button>
                    )
                  ) : null}

                  <Button
                    variant="secondary"
                    className="rounded-xl"
                    onClick={() => {
                      if (isCreatingNew) {
                        resetForm();
                        setAvailableDays([...DAY_OPTIONS]);
                        return;
                      }

                      if (selectedTeacher) {
                        fillFormFromTeacher(selectedTeacher);
                      }
                    }}
                    disabled={isSubmitting}
                  >
                    Reset
                  </Button>

                  <Button
                    className="rounded-xl"
                    onClick={() => void handleSave()}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="mr-2 h-4 w-4" />
                    )}
                    Simpan Guru
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}