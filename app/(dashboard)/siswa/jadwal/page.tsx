"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock3, UserRound, Video } from "lucide-react";

type StudentMeResponse = {
  ok?: boolean;
  profile?: {
    id?: string;
    studentId?: string;
    fullName?: string;
    program?: string;
  };
  message?: string;
};

type StudentScheduleItem = {
  id: string;
  studentId: string;
  studentName: string;
  teacherId: string;
  teacherName: string;
  program: string;
  slotIndex: number;
  day: string;
  time: string;
  zoomLink?: string;
};

type ScheduleResponse = {
  ok?: boolean;
  items?: StudentScheduleItem[];
  message?: string;
};

function dayOrder(day: string) {
  const order = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
  return order.indexOf(day);
}

function KpiCard({
  title,
  value,
  helper,
}: {
  title: string;
  value: string | number;
  helper: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {title}
      </p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{helper}</p>
    </div>
  );
}

export default function SiswaJadwalPage() {
  const [studentId, setStudentId] = useState("");
  const [studentName, setStudentName] = useState("");
  const [program, setProgram] = useState("");
  const [items, setItems] = useState<StudentScheduleItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      setIsLoading(true);
      setError("");

      const meResponse = await fetch("/api/auth/siswa/me", {
        method: "GET",
        cache: "no-store",
      });

      const meJson = (await meResponse.json()) as StudentMeResponse;

      if (!meResponse.ok || !meJson.ok || !meJson.profile) {
        throw new Error(meJson.message || "Session siswa tidak ditemukan.");
      }

      const resolvedStudentId =
        meJson.profile.studentId || meJson.profile.id || "";

      if (!resolvedStudentId) {
        throw new Error("Student ID siswa tidak ditemukan.");
      }

      setStudentId(resolvedStudentId);
      setStudentName(meJson.profile.fullName || "");
      setProgram(meJson.profile.program || "");

      const scheduleResponse = await fetch(
        `/api/students/${resolvedStudentId}/schedule`,
        {
          method: "GET",
          cache: "no-store",
        }
      );

      const scheduleJson = (await scheduleResponse.json()) as ScheduleResponse;

      if (!scheduleResponse.ok || !scheduleJson.ok) {
        throw new Error(scheduleJson.message || "Gagal memuat jadwal siswa.");
      }

      const nextItems = Array.isArray(scheduleJson.items)
        ? [...scheduleJson.items].sort((a, b) => {
            const dayCompare = dayOrder(a.day) - dayOrder(b.day);
            if (dayCompare !== 0) return dayCompare;
            return String(a.time || "").localeCompare(String(b.time || ""), "id");
          })
        : [];

      setItems(nextItems);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat jadwal.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const teacherName = useMemo(() => items[0]?.teacherName || "-", [items]);
  const uniqueDays = useMemo(
    () => Array.from(new Set(items.map((item) => item.day))).length,
    [items]
  );
  const uniqueZoomLink = useMemo(() => items.find((item) => item.zoomLink)?.zoomLink || "", [items]);

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Jadwal Saya</h1>
        <p className="mt-2 text-sm text-slate-500">
          Lihat jadwal belajar aktif berdasarkan assignment yang sudah disimpan admin.
        </p>
      </div>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Student ID"
          value={studentId || "-"}
          helper="ID siswa login aktif"
        />
        <KpiCard
          title="Program"
          value={program || "-"}
          helper="Program siswa saat ini"
        />
        <KpiCard
          title="Jumlah Slot"
          value={items.length}
          helper="Total slot jadwal aktif"
        />
        <KpiCard
          title="Hari Aktif"
          value={uniqueDays}
          helper="Jumlah hari belajar per pekan"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <CalendarDays className="h-5 w-5 text-slate-600" />
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Jadwal Aktif</h2>
              <p className="text-sm text-slate-500">
                Jadwal ini diambil dari student schedule assignments.
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="text-sm text-slate-500">Memuat jadwal siswa...</div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
              Belum ada jadwal aktif.
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Slot {item.slotIndex} • {item.day}
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        {item.program} • {item.time}
                      </p>
                    </div>

                    <div className="text-sm text-slate-600">
                      Guru: <span className="font-semibold">{item.teacherName}</span>
                    </div>
                  </div>

                  {item.zoomLink ? (
                    <div className="mt-3">
                      <a
                        href={item.zoomLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Video className="h-4 w-4" />
                        Buka Zoom
                      </a>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-3">
              <UserRound className="h-5 w-5 text-slate-600" />
              <h2 className="text-lg font-semibold text-slate-900">Ringkasan</h2>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Nama Siswa</span>
                <span className="font-medium text-slate-900">{studentName || "-"}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Guru Utama</span>
                <span className="font-medium text-slate-900">{teacherName}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Link Zoom</span>
                <span className="max-w-[180px] truncate font-medium text-slate-900">
                  {uniqueZoomLink || "-"}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-3">
              <Clock3 className="h-5 w-5 text-slate-600" />
              <h2 className="text-lg font-semibold text-slate-900">Catatan</h2>
            </div>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>• Jadwal ini mengikuti assignment aktif terbaru dari admin.</li>
              <li>• Kalau ada perubahan guru atau jam, halaman ini akan ikut berubah.</li>
              <li>• Jika jadwal kosong, berarti assignment siswa belum diisi.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}