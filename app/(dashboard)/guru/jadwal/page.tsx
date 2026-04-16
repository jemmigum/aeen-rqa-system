"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarRange, Clock3, GraduationCap, RefreshCcw, Video } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import { KpiCard } from "@/components/dashboard/premium/kpi-card";
import { ScheduleBoard } from "@/components/scheduler/schedule-board";
import { NotificationList } from "@/components/scheduler/notification-list";

type GuruScheduleSlot = {
  day: string;
  time: string;
  title: string;
  subtitle: string;
  tone: "default" | "warning" | "success";
};

type GuruScheduleStudent = {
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

type GuruScheduleResponse = {
  ok?: boolean;
  message?: string;
  data?: {
    teacherId: string;
    teacherName: string;
    totalAssignments: number;
    totalSlots: number;
    slots: GuruScheduleSlot[];
    students: GuruScheduleStudent[];
  };
};

export default function GuruSchedulePage() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [totalAssignments, setTotalAssignments] = useState(0);
  const [totalSlots, setTotalSlots] = useState(0);
  const [slots, setSlots] = useState<GuruScheduleSlot[]>([]);
  const [students, setStudents] = useState<GuruScheduleStudent[]>([]);

  async function loadData() {
    try {
      setIsLoading(true);
      setError("");

      const response = await fetch("/api/guru/schedule", {
        method: "GET",
        cache: "no-store",
      });

      const json = (await response.json()) as GuruScheduleResponse;

      if (!response.ok || !json.ok || !json.data) {
        throw new Error(json.message || "Gagal memuat jadwal guru.");
      }

      setTeacherName(json.data.teacherName || "");
      setTotalAssignments(Number(json.data.totalAssignments || 0));
      setTotalSlots(Number(json.data.totalSlots || 0));
      setSlots(Array.isArray(json.data.slots) ? json.data.slots : []);
      setStudents(Array.isArray(json.data.students) ? json.data.students : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat jadwal guru.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const uniquePrograms = useMemo(
    () => Array.from(new Set(students.map((item) => item.program))).length,
    [students]
  );

  const firstZoomLink = useMemo(
    () => students.find((item) => item.zoomLink)?.zoomLink || "",
    [students]
  );

  return (
    <DashboardShell>
      <Topbar
        title="Jadwal Mengajar"
        subtitle="Lihat susunan kelas guru, assignment siswa aktif, dan link Zoom yang terhubung."
      />

      <div className="mb-5 flex flex-wrap gap-3">
        <Link href="/guru">
          <Button variant="secondary">Kembali ke Dashboard Guru</Button>
        </Link>
        <Link href="/guru/kelas">
          <Button variant="secondary">Buka Kelas Saya</Button>
        </Link>
        <Button variant="secondary" onClick={() => void loadData()}>
          <RefreshCcw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      {error ? (
        <div className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Guru"
          value={teacherName || "-"}
          helper="Guru login aktif"
          icon={<GraduationCap className="h-5 w-5" />}
        />
        <KpiCard
          title="Total Assignment"
          value={isLoading ? "..." : String(totalAssignments)}
          helper="Semua siswa aktif"
          icon={<Clock3 className="h-5 w-5" />}
          tone="success"
        />
        <KpiCard
          title="Total Slot"
          value={isLoading ? "..." : String(totalSlots)}
          helper="Slot mengajar aktif"
          icon={<CalendarRange className="h-5 w-5" />}
        />
        <KpiCard
          title="Program Aktif"
          value={isLoading ? "..." : String(uniquePrograms)}
          helper="Jumlah program yang diampu"
          icon={<Video className="h-5 w-5" />}
        />
      </div>

      <div className="mt-5">
        <ScheduleBoard
          title="Teacher schedule board"
          description="Board ini membaca assignment aktif guru dari Firestore."
          slots={
            isLoading
              ? []
              : slots.map((slot) => ({
                  day: slot.day,
                  time: slot.time,
                  title: slot.title,
                  subtitle: slot.subtitle,
                  tone: slot.tone,
                }))
          }
        />
      </div>

      <div className="mt-5">
        <NotificationList
          title="Ringkasan jadwal guru"
          description="Catatan berbasis assignment aktif guru."
          items={
            isLoading
              ? []
              : [
                  {
                    title: `${totalAssignments} assignment siswa aktif`,
                    description:
                      "Total siswa yang saat ini terhubung ke guru login aktif.",
                    time: "Sekarang",
                    isUnread: true,
                    tone: "default",
                  },
                  {
                    title: `${totalSlots} slot mengajar aktif`,
                    description:
                      "Jumlah slot unik berdasarkan hari, jam, dan program.",
                    time: "Sekarang",
                    tone: "warning",
                  },
                  {
                    title: firstZoomLink
                      ? "Link Zoom tersedia"
                      : "Link Zoom belum tersedia",
                    description: firstZoomLink
                      ? firstZoomLink
                      : "Isi Zoom link di master guru agar siswa bisa langsung masuk.",
                    time: "Sekarang",
                    tone: firstZoomLink ? "default" : "warning",
                  },
                ]
          }
        />
      </div>

      <div className="mt-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Daftar Siswa per Assignment</h2>
        <p className="mt-1 text-sm text-slate-500">
          Daftar ini berasal dari student schedule assignments aktif.
        </p>

        {isLoading ? (
          <div className="mt-4 text-sm text-slate-500">Memuat data siswa...</div>
        ) : students.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
            Belum ada assignment siswa aktif untuk guru ini.
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {students.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {item.studentName} ({item.studentId})
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      {item.program} • Slot {item.slotIndex} • {item.day} • {item.time}
                    </p>
                  </div>

                  {item.zoomLink ? (
                    <a
                      href={item.zoomLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Video className="h-4 w-4" />
                      Buka Zoom
                    </a>
                  ) : (
                    <span className="text-sm text-slate-500">Zoom belum diisi</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}