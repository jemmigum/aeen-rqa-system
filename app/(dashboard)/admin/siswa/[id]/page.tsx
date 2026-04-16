"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BellRing,
  CreditCard,
  MapPinned,
  Phone,
  Save,
  UserRound,
  Mail,
  Users,
  RefreshCcw,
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
import { StatusPill } from "@/components/data-table/status-pill";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import type { StudentDetailBundle } from "@/types/student-history";
import type {
  EditableStudentScheduleSlot,
  StudentProgramCode,
  StudentScheduleAssignment,
} from "@/types/student-schedule";
import type { TeacherRecord } from "@/types/teacher";
import { getStudentDetailApi } from "@/lib/api/students";
import { getTeachersApi } from "@/lib/api/teachers";
import {
  getStudentScheduleApi,
  saveStudentScheduleApi,
} from "@/lib/api/student-schedule";

const DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;
const FALLBACK_TIMES = [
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
] as const;

type ProgramOption = StudentProgramCode | "";

type EditableStudentForm = {
  fullName: string;
  phone: string;
  email: string;
  city: string;
  className: string;
  preferredDay: string;
  preferredTime: string;
  parentName: string;
  gender: string;
  program: string;
  startDate: string;
};

function getProgramSlotCount(program: StudentProgramCode | "") {
  if (program === "RQA") return 6;
  if (program === "Lite") return 3;
  if (program === "TNO") return 2;
  if (program === "OSHA") return 1;
  return 0;
}

function buildEmptySlots(program: StudentProgramCode | ""): EditableStudentScheduleSlot[] {
  const count = getProgramSlotCount(program);

  if (program === "RQA") {
    return DAYS.map((day, index) => ({
      slotIndex: index + 1,
      day,
      time: "",
      teacherId: "",
    }));
  }

  return Array.from({ length: count }).map((_, index) => ({
    slotIndex: index + 1,
    day: "",
    time: "",
    teacherId: "",
  }));
}

function normalizeTimeValue(value?: string | null) {
  return String(value || "")
    .trim()
    .replace(":", ".")
    .replace(/\s+/g, "");
}

function normalizeSlotsFromAssignments(
  program: StudentProgramCode,
  assignments: StudentScheduleAssignment[]
) {
  const sorted = [...assignments].sort((a, b) => a.slotIndex - b.slotIndex);

  if (program === "RQA") {
    const byDay = new Map(sorted.map((item) => [item.day, item]));
    return DAYS.map((day, index) => {
      const found = byDay.get(day);
      return {
        slotIndex: index + 1,
        day,
        time: normalizeTimeValue(found?.time || ""),
        teacherId: found?.teacherId || "",
      };
    });
  }

  return Array.from({ length: getProgramSlotCount(program) }).map((_, index) => {
    const found = sorted[index];
    return {
      slotIndex: index + 1,
      day: found?.day || "",
      time: normalizeTimeValue(found?.time || ""),
      teacherId: found?.teacherId || "",
    };
  });
}

function validateSlots(program: StudentProgramCode, slots: EditableStudentScheduleSlot[]) {
  const expected = getProgramSlotCount(program);

  if (slots.length !== expected) {
    return `Jumlah slot untuk program ${program} harus ${expected}.`;
  }

  for (const slot of slots) {
    if (!slot.day) {
      return `Hari untuk Jadwal ${slot.slotIndex} wajib diisi.`;
    }
    if (!slot.time) {
      return `Jam untuk Jadwal ${slot.slotIndex} wajib diisi.`;
    }
    if (!slot.teacherId) {
      return `Guru untuk Jadwal ${slot.slotIndex} wajib diisi.`;
    }
  }

  const duplicateKey = new Set<string>();
  for (const slot of slots) {
    const key = `${slot.day}__${slot.time}`;
    if (duplicateKey.has(key)) {
      return `Ada jadwal ganda pada ${slot.day} ${slot.time}.`;
    }
    duplicateKey.add(key);
  }

  return "";
}

function formatDateLabel(value?: string | null) {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function buildInitialForm(data: StudentDetailBundle | null): EditableStudentForm {
  const student = data?.student as Record<string, unknown> | undefined;

  return {
    fullName: String(student?.fullName || ""),
    phone: String(student?.phone || ""),
    email: String(student?.email || ""),
    city: String(student?.city || ""),
    className: String(student?.className || ""),
    preferredDay: String(student?.preferredDay || ""),
    preferredTime: normalizeTimeValue(String(student?.preferredTime || "")),
    parentName: String(student?.parentName || ""),
    gender: String(student?.gender || ""),
    program: String(student?.program || ""),
    startDate: String(student?.startDate || ""),
  };
}

function fieldInputClass() {
  return "h-11 w-full rounded-[14px] border border-[var(--border)] bg-white px-3 text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--brand-primary-strong)]";
}

function getTeacherName(teacher: TeacherRecord) {
  const raw = teacher as unknown as Record<string, unknown>;
  return String(raw.teacherName || raw.fullName || raw.name || "-").trim();
}

function getTeacherCode(teacher: TeacherRecord) {
  const raw = teacher as unknown as Record<string, unknown>;
  return String(raw.teacherCode || raw.code || "").trim();
}

function getTeacherAvailableDays(teacher: TeacherRecord) {
  const raw = teacher as unknown as Record<string, unknown>;
  const days = raw.availableDays || raw.days || [];

  if (!Array.isArray(days)) return [];
  return days.map((item) => String(item || "").trim()).filter(Boolean);
}

function getTeacherAvailableTimes(teacher: TeacherRecord) {
  const raw = teacher as unknown as Record<string, unknown>;
  const times = raw.availableTimes || raw.times || [];

  if (!Array.isArray(times)) return [];
  return times
    .map((item) => normalizeTimeValue(String(item || "")))
    .filter(Boolean);
}

function isTeacherActive(teacher: TeacherRecord) {
  const raw = teacher as unknown as Record<string, unknown>;
  const status = String(raw.status || "active").toLowerCase();
  const isActive = raw.isActive;

  if (typeof isActive === "boolean") return isActive;
  return status !== "inactive" && status !== "nonaktif";
}

async function saveStudentProfileApi(
  studentId: string,
  payload: EditableStudentForm & { program: string }
) {
  const response = await fetch(`/api/students/${studentId}/profile`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const json = (await response.json()) as {
    ok?: boolean;
    message?: string;
  };

  if (!response.ok || !json.ok) {
    throw new Error(json.message || "Gagal menyimpan biodata siswa.");
  }

  return json;
}

export default function StudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [studentId, setStudentId] = useState("");
  const [data, setData] = useState<StudentDetailBundle | null>(null);
  const [source, setSource] = useState("unknown");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [teachers, setTeachers] = useState<TeacherRecord[]>([]);
  const [activeAssignments, setActiveAssignments] = useState<StudentScheduleAssignment[]>([]);
  const [scheduleLoading, setScheduleLoading] = useState(true);
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [scheduleError, setScheduleError] = useState("");
  const [scheduleSuccess, setScheduleSuccess] = useState("");

  const [studentSaving, setStudentSaving] = useState(false);
  const [studentSaveError, setStudentSaveError] = useState("");
  const [studentSaveSuccess, setStudentSaveSuccess] = useState("");

  const [selectedProgram, setSelectedProgram] = useState<ProgramOption>("");
  const [slots, setSlots] = useState<EditableStudentScheduleSlot[]>([]);
  const [form, setForm] = useState<EditableStudentForm>(buildInitialForm(null));

  useEffect(() => {
    void params.then((resolved) => {
      setStudentId(resolved.id);
    });
  }, [params]);

  const loadDetail = useCallback(async (id: string) => {
    try {
      setIsLoading(true);
      setError("");

      const response = await getStudentDetailApi(id);
      setData(response.data);
      setSource(response.source);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat detail siswa");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadTeachersOnly = useCallback(async () => {
    const teacherResponse = await getTeachersApi();
    const teacherItems = Array.isArray(teacherResponse.items)
      ? teacherResponse.items.filter(isTeacherActive)
      : [];
    setTeachers(teacherItems);
  }, []);

  const loadScheduleOnly = useCallback(
    async (id: string, fallbackProgram?: string) => {
      const scheduleResponse = await getStudentScheduleApi(id);
      const assignments = Array.isArray(scheduleResponse.items)
        ? scheduleResponse.items
        : [];

      setActiveAssignments(assignments);

      if (assignments.length > 0) {
        const program = assignments[0].program;
        setSelectedProgram(program);
        setSlots(normalizeSlotsFromAssignments(program, assignments));
      } else {
        const nextProgram = (fallbackProgram || "") as ProgramOption;
        setSelectedProgram(nextProgram);
        setSlots(buildEmptySlots(nextProgram));
      }
    },
    []
  );

  const loadScheduleSupport = useCallback(
    async (id: string, fallbackProgram?: string) => {
      setScheduleLoading(true);
      setScheduleError("");
      setScheduleSuccess("");

      const [teacherResult, scheduleResult] = await Promise.allSettled([
        loadTeachersOnly(),
        loadScheduleOnly(id, fallbackProgram),
      ]);

      if (teacherResult.status === "rejected") {
        setTeachers([]);
      }

      if (scheduleResult.status === "rejected") {
        setActiveAssignments([]);
        const nextProgram = (fallbackProgram || "") as ProgramOption;
        setSelectedProgram(nextProgram);
        setSlots(buildEmptySlots(nextProgram));
        setScheduleError(
          scheduleResult.reason instanceof Error
            ? scheduleResult.reason.message
            : "Gagal memuat jadwal siswa"
        );
      }

      setScheduleLoading(false);
    },
    [loadScheduleOnly, loadTeachersOnly]
  );

  useEffect(() => {
    if (!studentId) return;
    void loadDetail(studentId);
  }, [studentId, loadDetail]);

  useEffect(() => {
    if (!studentId) return;
    void loadScheduleSupport(studentId, data?.student.program);
  }, [studentId, data?.student.program, loadScheduleSupport]);

  useEffect(() => {
    setForm(buildInitialForm(data));
  }, [data]);

  const title = useMemo(() => {
    if (!data) return "Detail Siswa";
    return data.student.fullName;
  }, [data]);

  const billingHref = useMemo(() => {
    if (!studentId) return "/admin/payments";

    const fullName = data?.student?.fullName || form.fullName || "";
    const program = selectedProgram || form.program || data?.student?.program || "";

    return `/admin/payments?studentId=${encodeURIComponent(
      studentId
    )}&fullName=${encodeURIComponent(fullName)}&program=${encodeURIComponent(program)}`;
  }, [data?.student?.fullName, data?.student?.program, form.fullName, form.program, selectedProgram, studentId]);

  const reminderHref = useMemo(() => {
    if (!studentId) return "/admin/reminders";
    return `/admin/reminders?studentId=${encodeURIComponent(studentId)}`;
  }, [studentId]);

  const availableTimes = useMemo(() => {
    const fromTeachers = Array.from(
      new Set(
        teachers
          .flatMap((teacher) => getTeacherAvailableTimes(teacher))
          .filter(Boolean)
      )
    ).sort((a, b) => a.localeCompare(b, "id"));

    return fromTeachers.length ? fromTeachers : [...FALLBACK_TIMES];
  }, [teachers]);

  const selectedProgramSlotCount = useMemo(() => {
    return selectedProgram ? getProgramSlotCount(selectedProgram) : 0;
  }, [selectedProgram]);

  const updateSlot = (slotIndex: number, patch: Partial<EditableStudentScheduleSlot>) => {
    setSlots((prev) =>
      prev.map((slot) =>
        slot.slotIndex === slotIndex
          ? {
              ...slot,
              ...patch,
              ...(patch.day !== undefined || patch.time !== undefined
                ? { teacherId: "" }
                : {}),
            }
          : slot
      )
    );
  };

  const teacherOptionsForSlot = (slot: EditableStudentScheduleSlot) => {
    if (!slot.day || !slot.time) return [];

    const slotTime = normalizeTimeValue(slot.time);

    const strictMatches = teachers.filter((teacher) => {
      const days = getTeacherAvailableDays(teacher);
      const times = getTeacherAvailableTimes(teacher);

      const dayOk = days.length === 0 || days.includes(slot.day);
      const timeOk = times.length === 0 || times.includes(slotTime);

      return dayOk && timeOk;
    });

    if (strictMatches.length > 0) {
      return [...strictMatches].sort((a, b) =>
        getTeacherName(a).localeCompare(getTeacherName(b), "id", {
          sensitivity: "base",
        })
      );
    }

    const dayMatches = teachers.filter((teacher) => {
      const days = getTeacherAvailableDays(teacher);
      return days.length === 0 || days.includes(slot.day);
    });

    if (dayMatches.length > 0) {
      return [...dayMatches].sort((a, b) =>
        getTeacherName(a).localeCompare(getTeacherName(b), "id", {
          sensitivity: "base",
        })
      );
    }

    return [...teachers].sort((a, b) =>
      getTeacherName(a).localeCompare(getTeacherName(b), "id", {
        sensitivity: "base",
      })
    );
  };

  const handleProgramChange = (program: ProgramOption) => {
    setSelectedProgram(program);
    setScheduleSuccess("");
    setScheduleError("");

    if (!program) {
      setSlots([]);
      return;
    }

    const existingProgram =
      activeAssignments.length > 0 ? activeAssignments[0].program : "";

    if (existingProgram === program) {
      setSlots(normalizeSlotsFromAssignments(program, activeAssignments));
      return;
    }

    setSlots(buildEmptySlots(program));
  };

  const resetScheduleForm = () => {
    const currentProgram =
      activeAssignments.length > 0
        ? activeAssignments[0].program
        : ((form.program || "") as ProgramOption);

    setSelectedProgram(currentProgram);
    setScheduleError("");
    setScheduleSuccess("");

    if (activeAssignments.length > 0 && currentProgram) {
      setSlots(normalizeSlotsFromAssignments(currentProgram, activeAssignments));
      return;
    }

    setSlots(buildEmptySlots(currentProgram));
  };

  const handleSaveSchedule = async () => {
    if (!data || !selectedProgram) {
      setScheduleError("Program siswa wajib dipilih.");
      return;
    }

    const validationError = validateSlots(selectedProgram, slots);
    if (validationError) {
      setScheduleError(validationError);
      setScheduleSuccess("");
      return;
    }

    try {
      setScheduleSaving(true);
      setScheduleError("");
      setScheduleSuccess("");

      const response = await saveStudentScheduleApi(studentId, {
        studentId,
        studentName: form.fullName || data.student.fullName,
        program: selectedProgram,
        slots,
        updatedBy: "admin-ui",
      });

      const savedItems = Array.isArray(response.items) ? response.items : [];

      setActiveAssignments(savedItems);
      setScheduleSuccess("Jadwal siswa berhasil disimpan.");
      setSlots(normalizeSlotsFromAssignments(selectedProgram, savedItems));

      await loadDetail(studentId);
    } catch (err) {
      setScheduleError(
        err instanceof Error ? err.message : "Gagal menyimpan jadwal siswa"
      );
    } finally {
      setScheduleSaving(false);
    }
  };

  const handleSaveStudent = async () => {
    if (!studentId) return;

    if (!form.fullName.trim()) {
      setStudentSaveError("Nama siswa wajib diisi.");
      setStudentSaveSuccess("");
      return;
    }

    try {
      setStudentSaving(true);
      setStudentSaveError("");
      setStudentSaveSuccess("");

      const payload = {
        ...form,
        preferredTime: normalizeTimeValue(form.preferredTime),
        program: selectedProgram || form.program.trim(),
      };

      const response = await saveStudentProfileApi(studentId, payload);

      setStudentSaveSuccess(response.message || "Biodata siswa berhasil disimpan.");
      await loadDetail(studentId);
    } catch (err) {
      setStudentSaveError(
        err instanceof Error ? err.message : "Gagal menyimpan biodata siswa"
      );
    } finally {
      setStudentSaving(false);
    }
  };

  const scheduleSummary = useMemo(() => {
    return slots
      .filter((slot) => slot.day && slot.time)
      .map((slot) => {
        const teacher = teachers.find((item) => item.id === slot.teacherId);
        return {
          ...slot,
          teacherName: teacher ? getTeacherName(teacher) : "",
        };
      });
  }, [slots, teachers]);

  return (
    <DashboardShell>
      <Topbar
        title={title}
        subtitle={`Detail siswa real dari Firestore. Source: ${source}.`}
      />

      {isLoading ? (
        <LoadingState title="Memuat detail siswa" />
      ) : error ? (
        <ErrorState
          title="Gagal memuat detail siswa"
          description={error}
          onAction={() => {
            if (studentId) void loadDetail(studentId);
          }}
        />
      ) : !data ? (
        <ErrorState
          title="Data siswa tidak ditemukan"
          description="Pastikan ID siswa benar atau data sudah masuk ke Firestore."
        />
      ) : (
        <>
          <div className="mb-5 flex flex-wrap gap-2.5">
            <Link href="/admin/siswa">
              <Button variant="secondary">
                <ArrowLeft className="h-4 w-4" />
                Kembali ke daftar siswa
              </Button>
            </Link>

            <Link href={reminderHref}>
              <Button>
                <BellRing className="h-4 w-4" />
                Kirim Reminder
              </Button>
            </Link>

            <Link href={billingHref}>
              <Button variant="secondary">
                <CreditCard className="h-4 w-4" />
                Buka Billing
              </Button>
            </Link>
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Edit Biodata"
                title="Data utama siswa"
                description="Admin bisa update biodata inti siswa tanpa mengubah struktur data lain."
                action={
                  <Button onClick={handleSaveStudent} disabled={studentSaving}>
                    <Save className="h-4 w-4" />
                    {studentSaving ? "Menyimpan..." : "Simpan Biodata"}
                  </Button>
                }
              />
              <PremiumCardBody className="space-y-5">
                {studentSaveError ? (
                  <div className="rounded-[18px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {studentSaveError}
                  </div>
                ) : null}

                {studentSaveSuccess ? (
                  <div className="rounded-[18px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                    {studentSaveSuccess}
                  </div>
                ) : null}

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                      Nama Lengkap
                    </label>
                    <div className="relative">
                      <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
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

                  <div>
                    <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                      Nama Orang Tua
                    </label>
                    <div className="relative">
                      <Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                      <Input
                        value={form.parentName}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, parentName: e.target.value }))
                        }
                        className="pl-10"
                        placeholder="Nama ayah / bunda"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                      No. HP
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

                  <div>
                    <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                      Kota
                    </label>
                    <div className="relative">
                      <MapPinned className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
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

                  <div>
                    <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                      Gender
                    </label>
                    <select
                      value={form.gender}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, gender: e.target.value }))
                      }
                      className={fieldInputClass()}
                    >
                      <option value="">Pilih gender</option>
                      <option value="Ikhwan">Ikhwan</option>
                      <option value="Akhwat">Akhwat</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                      Kelas
                    </label>
                    <Input
                      value={form.className}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, className: e.target.value }))
                      }
                      placeholder="OSHA Rabu 16.00 - 17.00"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                      Start Date
                    </label>
                    <Input
                      value={form.startDate}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, startDate: e.target.value }))
                      }
                      placeholder="2026-01-06"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                      Preferensi Hari
                    </label>
                    <Input
                      value={form.preferredDay}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, preferredDay: e.target.value }))
                      }
                      placeholder="Rabu"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                      Preferensi Jam
                    </label>
                    <Input
                      value={form.preferredTime}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          preferredTime: normalizeTimeValue(e.target.value),
                        }))
                      }
                      placeholder="16.00"
                    />
                  </div>
                </div>
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Snapshot"
                title="Ringkasan operasional"
                description="Tetap dipertahankan agar admin cepat membaca kondisi siswa."
              />
              <PremiumCardBody className="space-y-3">
                <div className="flex items-start gap-3 rounded-[18px] bg-[var(--muted)] p-4">
                  <UserRound className="mt-0.5 h-5 w-5 text-[var(--brand-primary)]" />
                  <div>
                    <p className="font-medium">Nama Lengkap</p>
                    <p className="text-sm text-[var(--muted-foreground)]">
                      {form.fullName || "-"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-[18px] bg-[var(--muted)] p-4">
                  <Phone className="mt-0.5 h-5 w-5 text-[var(--brand-primary)]" />
                  <div>
                    <p className="font-medium">Kontak</p>
                    <p className="text-sm text-[var(--muted-foreground)]">
                      {form.phone || "-"}
                    </p>
                    <p className="text-sm text-[var(--muted-foreground)]">
                      {form.email || "-"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-[18px] bg-[var(--muted)] p-4">
                  <MapPinned className="mt-0.5 h-5 w-5 text-[var(--brand-primary)]" />
                  <div>
                    <p className="font-medium">Kota</p>
                    <p className="text-sm text-[var(--muted-foreground)]">
                      {form.city || "-"}
                    </p>
                  </div>
                </div>

                <div className="rounded-[18px] border border-[var(--border)] bg-white p-4">
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Status master
                  </p>
                  <div className="mt-2">
                    <StatusPill value={data.student.status} />
                  </div>
                </div>

                <div className="rounded-[18px] border border-[var(--border)] bg-white p-4">
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Status operasional
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <StatusPill value={data.operational.operationalStatus} />
                    <StatusPill value={data.operational.riskLevel} />
                  </div>
                  <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                    {data.operational.primaryReason}
                  </p>
                </div>

                <div className="rounded-[18px] border border-[var(--border)] bg-white p-4">
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Billing snapshot
                  </p>
                  <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                    Status: {data.student.billing.currentStatus || "-"}
                  </p>
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Due: {data.student.billing.nextDueDate || "-"}
                  </p>
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Fee: {data.student.billing.monthlyFee || "-"}
                  </p>
                </div>
              </PremiumCardBody>
            </PremiumCard>
          </div>

          <div className="mt-5">
            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Assignment Jadwal"
                title="Atur jadwal aktif siswa"
                description="Pilih program, isi slot, lalu simpan."
                action={
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      onClick={resetScheduleForm}
                      disabled={scheduleSaving || scheduleLoading}
                    >
                      <RefreshCcw className="h-4 w-4" />
                      Reset Jadwal
                    </Button>
                    <Button
                      onClick={handleSaveSchedule}
                      disabled={scheduleSaving || scheduleLoading}
                    >
                      <Save className="h-4 w-4" />
                      {scheduleSaving ? "Menyimpan..." : "Simpan Jadwal"}
                    </Button>
                  </div>
                }
              />
              <PremiumCardBody className="space-y-5">
                {scheduleLoading ? (
                  <LoadingState title="Memuat jadwal aktif siswa" />
                ) : (
                  <>
                    <div className="grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
                      <div className="space-y-4">
                        <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
                          <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
                            Siswa Aktif
                          </p>
                          <div className="rounded-[18px] bg-[var(--muted)] p-4">
                            <p className="font-semibold text-[var(--foreground)]">
                              {form.fullName || data.student.fullName}
                            </p>
                            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                              {data.student.id} • {selectedProgram || form.program || "-"} • {form.phone || "-"}
                            </p>
                          </div>
                        </div>

                        <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
                          <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
                            Program & Slot
                          </p>

                          <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                            Program
                          </label>
                          <select
                            value={selectedProgram}
                            onChange={(e) => handleProgramChange(e.target.value as ProgramOption)}
                            className={fieldInputClass()}
                          >
                            <option value="">Pilih program</option>
                            <option value="RQA">RQA</option>
                            <option value="Lite">Lite</option>
                            <option value="TNO">TNO</option>
                            <option value="OSHA">OSHA</option>
                          </select>

                          <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            <div className="rounded-[18px] bg-[var(--muted)] p-4">
                              <p className="text-sm text-[var(--muted-foreground)]">
                                Jumlah slot
                              </p>
                              <p className="mt-1 text-lg font-semibold text-[var(--foreground)]">
                                {selectedProgramSlotCount || "-"}
                              </p>
                            </div>

                            <div className="rounded-[18px] bg-[var(--muted)] p-4">
                              <p className="text-sm text-[var(--muted-foreground)]">
                                Preferensi awal
                              </p>
                              <p className="mt-1 text-sm font-medium text-[var(--foreground)]">
                                {form.preferredDay || "-"} • {form.preferredTime || "-"}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
                          <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
                            Draft Jadwal
                          </p>

                          {scheduleSummary.length === 0 ? (
                            <div className="rounded-[18px] bg-[var(--muted)] p-4 text-sm text-[var(--muted-foreground)]">
                              Belum ada draft jadwal yang terisi.
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {scheduleSummary.map((slot) => (
                                <div
                                  key={`draft-${slot.slotIndex}-${slot.day}-${slot.time}`}
                                  className="rounded-[16px] bg-[var(--muted)] px-3 py-3"
                                >
                                  <p className="text-sm font-semibold text-[var(--foreground)]">
                                    Jadwal {slot.slotIndex}
                                  </p>
                                  <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                                    {slot.day} • {slot.time}
                                  </p>
                                  <p className="text-sm text-[var(--muted-foreground)]">
                                    {slot.teacherName || "Guru belum dipilih"}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
                        <p className="mb-4 text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
                          Isi Slot Jadwal
                        </p>

                        {scheduleError ? (
                          <div className="mb-4 rounded-[18px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                            {scheduleError}
                          </div>
                        ) : null}

                        {scheduleSuccess ? (
                          <div className="mb-4 rounded-[18px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                            {scheduleSuccess}
                          </div>
                        ) : null}

                        {!selectedProgram ? (
                          <div className="rounded-[18px] bg-[var(--muted)] p-4 text-sm text-[var(--muted-foreground)]">
                            Pilih program dulu agar slot jadwal muncul.
                          </div>
                        ) : (
                          <div className="space-y-4">
                            {slots.map((slot) => {
                              const teacherOptions = teacherOptionsForSlot(slot);
                              const teacherValueExists =
                                !slot.teacherId ||
                                teacherOptions.some((teacher) => teacher.id === slot.teacherId);

                              return (
                                <div
                                  key={`slot-${slot.slotIndex}-${slot.day || "empty"}-${slot.time || "empty"}`}
                                  className="rounded-[18px] border border-[var(--border)] bg-[var(--muted)] p-4"
                                >
                                  <div className="mb-3 flex items-center justify-between gap-2">
                                    <div>
                                      <p className="font-semibold text-[var(--foreground)]">
                                        Jadwal {slot.slotIndex}
                                      </p>
                                      <p className="text-sm text-[var(--muted-foreground)]">
                                        {selectedProgram === "RQA"
                                          ? `Hari tetap ${slot.day}`
                                          : "Pilih hari, jam, dan guru"}
                                      </p>
                                    </div>

                                    {selectedProgram === "RQA" ? (
                                      <div className="rounded-full bg-white px-3 py-1 text-xs font-medium text-[var(--brand-primary-strong)]">
                                        {slot.day}
                                      </div>
                                    ) : null}
                                  </div>

                                  <div
                                    className={
                                      selectedProgram === "RQA"
                                        ? "grid gap-3 sm:grid-cols-2"
                                        : "grid gap-3 sm:grid-cols-3"
                                    }
                                  >
                                    {selectedProgram !== "RQA" ? (
                                      <div>
                                        <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                                          Hari
                                        </label>
                                        <select
                                          value={slot.day}
                                          onChange={(e) =>
                                            updateSlot(slot.slotIndex, {
                                              day: e.target.value,
                                            })
                                          }
                                          className={fieldInputClass()}
                                        >
                                          <option value="">Pilih hari</option>
                                          {DAYS.map((day) => (
                                            <option key={day} value={day}>
                                              {day}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                    ) : null}

                                    <div>
                                      <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                                        Jam
                                      </label>
                                      <select
                                        value={slot.time}
                                        onChange={(e) =>
                                          updateSlot(slot.slotIndex, {
                                            time: normalizeTimeValue(e.target.value),
                                          })
                                        }
                                        className={fieldInputClass()}
                                      >
                                        <option value="">Pilih jam</option>
                                        {availableTimes.map((time) => {
                                          const normalizedTime = normalizeTimeValue(time);
                                          return (
                                            <option key={normalizedTime} value={normalizedTime}>
                                              {normalizedTime}
                                            </option>
                                          );
                                        })}
                                      </select>
                                    </div>

                                    <div>
                                      <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                                        Guru
                                      </label>
                                      <select
                                        value={teacherValueExists ? slot.teacherId : ""}
                                        onChange={(e) =>
                                          updateSlot(slot.slotIndex, {
                                            teacherId: e.target.value,
                                          })
                                        }
                                        className={fieldInputClass()}
                                        disabled={!slot.day || !slot.time}
                                      >
                                        <option value="">
                                          {!slot.day || !slot.time
                                            ? "Pilih hari & jam dulu"
                                            : teacherOptions.length === 0
                                              ? "Belum ada guru tersedia"
                                              : "Pilih guru"}
                                        </option>
                                        {teacherOptions.map((teacher) => (
                                          <option key={teacher.id} value={teacher.id}>
                                            {getTeacherName(teacher)}
                                            {getTeacherCode(teacher)
                                              ? ` (${getTeacherCode(teacher)})`
                                              : ""}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
                      <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
                        Jadwal Aktif Saat Ini
                      </p>

                      {activeAssignments.length === 0 ? (
                        <div className="rounded-[18px] bg-[var(--muted)] p-4 text-sm text-[var(--muted-foreground)]">
                          Belum ada assignment aktif untuk siswa ini.
                        </div>
                      ) : (
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                          {activeAssignments.map((item, index) => (
                            <div
                              key={`active-assignment-${item.id || `${item.studentId}-${item.slotIndex}-${index}`}`}
                              className="rounded-[18px] border border-[var(--border)] bg-[var(--muted)] p-4"
                            >
                              <p className="font-semibold text-[var(--foreground)]">
                                Jadwal {item.slotIndex}
                              </p>
                              <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                                {item.day} • {item.time}
                              </p>
                              <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                                {item.teacherName}
                              </p>
                              <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                                Aktif sejak {formatDateLabel(item.effectiveStartDate) || "-"}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </PremiumCardBody>
            </PremiumCard>
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-4">
            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Attendance"
                title="Kehadiran"
                description="Ringkasan histori kehadiran"
              />
              <PremiumCardBody>
                <p className="text-3xl font-semibold">
                  {data.operational.attendanceRate}%
                </p>
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                  Total log: {data.summary.attendance.totalLogs}
                </p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  Hadir: {data.summary.attendance.attendedCount}
                </p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  No-show: {data.summary.attendance.noShowCount}
                </p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  Present no setoran: {data.summary.attendance.presentNoSetoranCount}
                </p>
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                  Sesi terakhir: {data.summary.attendance.lastSessionDate || "-"}
                </p>
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Tahfizh"
                title="Setoran"
                description="Ringkasan histori tahfizh"
              />
              <PremiumCardBody>
                <p className="text-3xl font-semibold">
                  {data.summary.tahfizh.totalLogs}
                </p>
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                  Total log tahfizh
                </p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  Terakhir: {data.summary.tahfizh.lastSetoranDate || "-"}
                </p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  Surah/range: {data.summary.tahfizh.latestRange || "-"}
                </p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  Kualitas rata-rata: {data.summary.tahfizh.averageQuality || "-"}
                </p>
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Murajaah"
                title="Pengulangan"
                description="Fondasi heatmap hafalan"
              />
              <PremiumCardBody>
                <p className="text-3xl font-semibold">
                  {data.summary.murajaah.totalMinutes}
                </p>
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                  Total menit murajaah
                </p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  Total log: {data.summary.murajaah.totalLogs}
                </p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  Strength: {data.operational.murajaahStrength}
                </p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  Total halaman tracked: {data.summary.murajaah.totalPagesTracked}
                </p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  Terakhir: {data.summary.murajaah.lastMurajaahDate || "-"}
                </p>
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Billing"
                title="Pembayaran"
                description="Ringkasan invoice dan pembayaran"
              />
              <PremiumCardBody>
                <p className="text-3xl font-semibold">
                  {data.summary.billing.totalInvoices}
                </p>
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                  Total invoice
                </p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  Paid: {data.summary.billing.paidInvoices}
                </p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  Unpaid: {data.summary.billing.unpaidInvoices}
                </p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  Overdue: {data.summary.billing.overdueInvoices}
                </p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  Pembayaran: {data.summary.billing.paymentCount}
                </p>
              </PremiumCardBody>
            </PremiumCard>
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-2">
            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Risk Evidence"
                title="Faktor pembentuk risk"
                description="Admin bisa membaca kenapa siswa ini masuk prioritas tertentu."
              />
              <PremiumCardBody className="space-y-3">
                <div className="rounded-[18px] bg-[var(--muted)] p-4">
                  <p className="font-medium">Attendance</p>
                  <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                    Attendance rate {data.operational.attendanceRate}% • no-show {data.operational.noShowCount} • present_no_setoran {data.operational.presentNoSetoranCount}.
                  </p>
                </div>
                <div className="rounded-[18px] bg-[var(--muted)] p-4">
                  <p className="font-medium">Billing</p>
                  <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                    Unpaid {data.operational.unpaidInvoiceCount} • overdue {data.operational.overdueInvoiceCount} • payment count {data.operational.paymentCount}.
                  </p>
                </div>
                <div className="rounded-[18px] bg-[var(--muted)] p-4">
                  <p className="font-medium">Learning</p>
                  <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                    Murajaah {data.operational.murajaahStrength} • total menit {data.operational.murajaahTotalMinutes}.
                  </p>
                </div>
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Next Expansion"
                title="Data berikutnya yang akan makin menguatkan"
                description="Risk engine akan semakin tajam ketika data makin lengkap."
              />
              <PremiumCardBody className="space-y-3">
                <div className="rounded-[18px] bg-[var(--muted)] p-4">
                  <p className="font-medium">attendanceLogs lebih lengkap</p>
                  <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                    Untuk membaca pola bolos, keterlambatan, dan no-show per siklus.
                  </p>
                </div>
                <div className="rounded-[18px] bg-[var(--muted)] p-4">
                  <p className="font-medium">payments lebih rapi</p>
                  <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                    Agar billing pressure dan ketepatan bayar semakin akurat.
                  </p>
                </div>
                <div className="rounded-[18px] bg-[var(--muted)] p-4">
                  <p className="font-medium">notifications dan portal siswa</p>
                  <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                    Supaya reminder dan tindak lanjut tidak berhenti di dashboard admin saja.
                  </p>
                </div>
              </PremiumCardBody>
            </PremiumCard>
          </div>
        </>
      )}
    </DashboardShell>
  );
}