"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Loader2,
  RefreshCcw,
  Save,
  Search,
  User2,
  BookOpen,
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
import type { SessionStudentReportRecord } from "@/types/session-report";
import type {
  StudentLearningHistoryItem,
  StudentLearningSnapshot,
} from "@/types/guru-learning-snapshot";

type AttendanceStatus =
  | "present"
  | "late_join"
  | "absent_excused"
  | "absent_unexcused";

type LearningStatusUi =
  | "reported"
  | "murajaah_only"
  | "present_no_setoran"
  | "absent";

type TahfizhSubmissionType = "baru" | "lanjut" | "ulang";
type TahfizhQuality = "sangat_baik" | "baik" | "cukup" | "perlu_bimbingan";
type MurajaahQuality = "kuat" | "cukup" | "lemah";
type Recommendation =
  | "lanjut"
  | "ulang"
  | "fokus_murajaah"
  | "pendampingan";

type SurahOption = {
  number: number;
  name: string;
};

type TeacherClassRosterStudent = {
  id: string;
  fullName: string;
  program: string;
  classId: string;
  className: string;
  teacher: string;
  attendanceRiskNote?: string;
  billingStatus?: string;
  preferredDay?: string;
  preferredTime?: string;
};

type TeacherClassSessionContext = {
  classId: string;
  className: string;
  program: string;
  teacherName: string;
  scheduledDay: string;
  scheduledTime: string;
  source: "firestore" | "mock";
  students: TeacherClassRosterStudent[];
};

type StudentRow = {
  id: string;
  studentId: string;
  fullName: string;
  program: string;
  todayAttendance?: AttendanceStatus | null;
  hasReportToday?: boolean;
};

type StudentDraft = {
  attendanceStatus: AttendanceStatus;
  learningStatus: LearningStatusUi;
  generalNote: string;
  tahfizhSurahNumber: number;
  tahfizhAyahFrom: number | "";
  tahfizhAyahTo: number | "";
  tahfizhSubmissionType: TahfizhSubmissionType;
  tahfizhQuality: TahfizhQuality;
  tahfizhNote: string;
  murajaahJuz: number | "";
  murajaahPage: number | "";
  murajaahMinutes: number | "";
  murajaahQuality: MurajaahQuality;
  murajaahNote: string;
  recommendation: Recommendation;
};

const SURAH_OPTIONS: SurahOption[] = [
  { number: 1, name: "Al-Fatihah" },
  { number: 2, name: "Al-Baqarah" },
  { number: 3, name: "Ali 'Imran" },
  { number: 4, name: "An-Nisa" },
  { number: 5, name: "Al-Ma'idah" },
  { number: 6, name: "Al-An'am" },
  { number: 7, name: "Al-A'raf" },
  { number: 8, name: "Al-Anfal" },
  { number: 9, name: "At-Taubah" },
  { number: 10, name: "Yunus" },
  { number: 11, name: "Hud" },
  { number: 12, name: "Yusuf" },
  { number: 13, name: "Ar-Ra'd" },
  { number: 14, name: "Ibrahim" },
  { number: 15, name: "Al-Hijr" },
  { number: 16, name: "An-Nahl" },
  { number: 17, name: "Al-Isra" },
  { number: 18, name: "Al-Kahf" },
  { number: 19, name: "Maryam" },
  { number: 20, name: "Taha" },
  { number: 21, name: "Al-Anbiya" },
  { number: 22, name: "Al-Hajj" },
  { number: 23, name: "Al-Mu'minun" },
  { number: 24, name: "An-Nur" },
  { number: 25, name: "Al-Furqan" },
  { number: 26, name: "Asy-Syu'ara" },
  { number: 27, name: "An-Naml" },
  { number: 28, name: "Al-Qasas" },
  { number: 29, name: "Al-'Ankabut" },
  { number: 30, name: "Ar-Rum" },
  { number: 31, name: "Luqman" },
  { number: 32, name: "As-Sajdah" },
  { number: 33, name: "Al-Ahzab" },
  { number: 34, name: "Saba" },
  { number: 35, name: "Fatir" },
  { number: 36, name: "Yasin" },
  { number: 37, name: "As-Saffat" },
  { number: 38, name: "Sad" },
  { number: 39, name: "Az-Zumar" },
  { number: 40, name: "Ghafir" },
  { number: 41, name: "Fussilat" },
  { number: 42, name: "Asy-Syura" },
  { number: 43, name: "Az-Zukhruf" },
  { number: 44, name: "Ad-Dukhan" },
  { number: 45, name: "Al-Jasiyah" },
  { number: 46, name: "Al-Ahqaf" },
  { number: 47, name: "Muhammad" },
  { number: 48, name: "Al-Fath" },
  { number: 49, name: "Al-Hujurat" },
  { number: 50, name: "Qaf" },
  { number: 51, name: "Az-Zariyat" },
  { number: 52, name: "At-Tur" },
  { number: 53, name: "An-Najm" },
  { number: 54, name: "Al-Qamar" },
  { number: 55, name: "Ar-Rahman" },
  { number: 56, name: "Al-Waqi'ah" },
  { number: 57, name: "Al-Hadid" },
  { number: 58, name: "Al-Mujadilah" },
  { number: 59, name: "Al-Hasyr" },
  { number: 60, name: "Al-Mumtahanah" },
  { number: 61, name: "As-Saff" },
  { number: 62, name: "Al-Jumu'ah" },
  { number: 63, name: "Al-Munafiqun" },
  { number: 64, name: "At-Tagabun" },
  { number: 65, name: "At-Talaq" },
  { number: 66, name: "At-Tahrim" },
  { number: 67, name: "Al-Mulk" },
  { number: 68, name: "Al-Qalam" },
  { number: 69, name: "Al-Haqqah" },
  { number: 70, name: "Al-Ma'arij" },
  { number: 71, name: "Nuh" },
  { number: 72, name: "Al-Jinn" },
  { number: 73, name: "Al-Muzzammil" },
  { number: 74, name: "Al-Muddassir" },
  { number: 75, name: "Al-Qiyamah" },
  { number: 76, name: "Al-Insan" },
  { number: 77, name: "Al-Mursalat" },
  { number: 78, name: "An-Naba" },
  { number: 79, name: "An-Nazi'at" },
  { number: 80, name: "'Abasa" },
  { number: 81, name: "At-Takwir" },
  { number: 82, name: "Al-Infitar" },
  { number: 83, name: "Al-Mutaffifin" },
  { number: 84, name: "Al-Insyiqaq" },
  { number: 85, name: "Al-Buruj" },
  { number: 86, name: "At-Tariq" },
  { number: 87, name: "Al-A'la" },
  { number: 88, name: "Al-Gasyiyah" },
  { number: 89, name: "Al-Fajr" },
  { number: 90, name: "Al-Balad" },
  { number: 91, name: "Asy-Syams" },
  { number: 92, name: "Al-Lail" },
  { number: 93, name: "Ad-Duha" },
  { number: 94, name: "Asy-Syarh" },
  { number: 95, name: "At-Tin" },
  { number: 96, name: "Al-'Alaq" },
  { number: 97, name: "Al-Qadr" },
  { number: 98, name: "Al-Bayyinah" },
  { number: 99, name: "Az-Zalzalah" },
  { number: 100, name: "Al-'Adiyat" },
  { number: 101, name: "Al-Qari'ah" },
  { number: 102, name: "At-Takasur" },
  { number: 103, name: "Al-'Asr" },
  { number: 104, name: "Al-Humazah" },
  { number: 105, name: "Al-Fil" },
  { number: 106, name: "Quraisy" },
  { number: 107, name: "Al-Ma'un" },
  { number: 108, name: "Al-Kausar" },
  { number: 109, name: "Al-Kafirun" },
  { number: 110, name: "An-Nasr" },
  { number: 111, name: "Al-Lahab" },
  { number: 112, name: "Al-Ikhlas" },
  { number: 113, name: "Al-Falaq" },
  { number: 114, name: "An-Nas" },
];

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function formatDateDisplay(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getAttendanceLabel(status?: AttendanceStatus | null) {
  switch (status) {
    case "present":
      return "Hadir";
    case "late_join":
      return "Terlambat";
    case "absent_excused":
      return "Izin";
    case "absent_unexcused":
      return "Alpha";
    default:
      return "Belum";
  }
}

function getAttendanceClass(status?: AttendanceStatus | null) {
  switch (status) {
    case "present":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "late_join":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "absent_excused":
      return "border-sky-200 bg-sky-50 text-sky-700";
    case "absent_unexcused":
      return "border-rose-200 bg-rose-50 text-rose-700";
    default:
      return "border-slate-200 bg-slate-50 text-slate-500";
  }
}

function getRecommendationLabel(value?: Recommendation | string) {
  switch (value) {
    case "lanjut":
      return "Lanjut";
    case "ulang":
      return "Ulang";
    case "fokus_murajaah":
      return "Fokus Murajaah";
    case "pendampingan":
      return "Pendampingan";
    default:
      return value || "-";
  }
}

function normalizeTeacherId(name: string) {
  return String(name || "")
    .trim()
    .toLowerCase()
    .replace(/^ustadzah\s+/i, "")
    .replace(/^ustadz\s+/i, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getTodayIsoDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function buildIsoFromDateAndTime(
  dateValue: string,
  timeValue: string,
  plusMinutes = 0,
) {
  const [year, month, day] = dateValue.split("-").map(Number);
  const [hour, minute] = String(timeValue || "00.00")
    .replace(":", ".")
    .split(".")
    .map((item) => Number(item || 0));

  const dt = new Date(
    year,
    (month || 1) - 1,
    day || 1,
    hour || 0,
    minute || 0,
    0,
  );

  if (plusMinutes) {
    dt.setMinutes(dt.getMinutes() + plusMinutes);
  }

  return dt.toISOString();
}

function buildReportId(classId: string, studyDate: string, scheduledTime: string) {
  const safeTime = String(scheduledTime || "00.00").replace(/[^0-9]/g, "");
  const safeDate = String(studyDate || "").replace(/[^0-9]/g, "");
  return `SR-${classId}-${safeDate}-${safeTime}`;
}

function buildDefaultDraft(snapshot?: StudentLearningSnapshot | null): StudentDraft {
  const matchedSurah =
    SURAH_OPTIONS.find((item) => item.name === snapshot?.lastTahfizhSurah)?.number ??
    1;

  return {
    attendanceStatus: "present",
    learningStatus: "reported",
    generalNote: "",
    tahfizhSurahNumber: matchedSurah,
    tahfizhAyahFrom: "",
    tahfizhAyahTo: "",
    tahfizhSubmissionType: "baru",
    tahfizhQuality: "baik",
    tahfizhNote: "",
    murajaahJuz: "",
    murajaahPage: "",
    murajaahMinutes: "",
    murajaahQuality: "cukup",
    murajaahNote: "",
    recommendation: "lanjut",
  };
}

function ChoiceChip<T extends string>({
  label,
  value,
  currentValue,
  onSelect,
  activeClassName,
}: {
  label: string;
  value: T;
  currentValue: T;
  onSelect: (value: T) => void;
  activeClassName?: string;
}) {
  const isActive = currentValue === value;

  return (
    <button
      type="button"
      onClick={() => onSelect(value)}
      className={cn(
        "rounded-xl border px-4 py-2 text-sm font-medium transition",
        isActive
          ? activeClassName ?? "border-slate-900 bg-slate-900 text-white"
          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50",
      )}
    >
      {label}
    </button>
  );
}

function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
      {children}
    </label>
  );
}

async function getClassSessionContext(
  classId: string,
): Promise<TeacherClassSessionContext> {
  const response = await fetch(`/api/guru/classes/${classId}`, {
    method: "GET",
    cache: "no-store",
  });

  const json = (await response.json()) as {
    ok?: boolean;
    message?: string;
    data?: TeacherClassSessionContext;
  };

  if (!response.ok || !json.ok || !json.data) {
    throw new Error(json.message || "Gagal memuat roster kelas guru.");
  }

  return json.data;
}

async function getLearningSnapshot(studentId: string) {
  const response = await fetch(
    `/api/guru/learning-snapshot?studentId=${encodeURIComponent(studentId)}`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  const json = (await response.json()) as {
    ok?: boolean;
    message?: string;
    data?: StudentLearningSnapshot | null;
  };

  if (!response.ok || !json.ok) {
    throw new Error(json.message || "Gagal memuat snapshot siswa.");
  }

  return json.data ?? null;
}

async function getStudentHistory(studentId: string, limit = 5) {
  const response = await fetch(
    `/api/guru/student-history?studentId=${encodeURIComponent(studentId)}&limit=${limit}`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  const json = (await response.json()) as {
    ok?: boolean;
    message?: string;
    data?: {
      items?: StudentLearningHistoryItem[];
      total?: number;
    };
  };

  if (!response.ok || !json.ok) {
    throw new Error(json.message || "Gagal memuat history siswa.");
  }

  return Array.isArray(json.data?.items) ? json.data?.items : [];
}

export default function GuruClassPage() {
  const params = useParams();
  const classId = String(params?.id ?? "");

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [classDetail, setClassDetail] = useState<TeacherClassSessionContext | null>(
    null,
  );
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const [studyDate, setStudyDate] = useState(getTodayIsoDate());

  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [selectedSnapshot, setSelectedSnapshot] =
    useState<StudentLearningSnapshot | null>(null);
  const [selectedHistory, setSelectedHistory] = useState<StudentLearningHistoryItem[]>(
    [],
  );
  const [snapshotLoading, setSnapshotLoading] = useState(false);

  const [drafts, setDrafts] = useState<Record<string, StudentDraft>>({});
  const [savedRecords, setSavedRecords] = useState<
    Record<string, SessionStudentReportRecord>
  >({});

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const filteredStudents = useMemo(() => {
    const text = searchQuery.trim().toLowerCase();
    if (!text) return students;

    return students.filter((item) => {
      return (
        item.fullName.toLowerCase().includes(text) ||
        item.studentId.toLowerCase().includes(text) ||
        item.program.toLowerCase().includes(text)
      );
    });
  }, [searchQuery, students]);

  const selectedStudent = useMemo(() => {
    return students.find((item) => item.id === selectedStudentId) ?? null;
  }, [selectedStudentId, students]);

  const currentDraft = useMemo(() => {
    return drafts[selectedStudentId] ?? buildDefaultDraft(selectedSnapshot);
  }, [drafts, selectedStudentId, selectedSnapshot]);

  function setCurrentDraft(patch: Partial<StudentDraft>) {
    if (!selectedStudentId) return;
    setDrafts((prev) => ({
      ...prev,
      [selectedStudentId]: {
        ...(prev[selectedStudentId] ?? buildDefaultDraft(selectedSnapshot)),
        ...patch,
      },
    }));
  }

  async function loadPage() {
    try {
      setIsLoading(true);
      setErrorMessage(null);

      const classData = await getClassSessionContext(classId);

      const studentRows: StudentRow[] = classData.students.map((item) => ({
        id: item.id,
        studentId: item.id,
        fullName: item.fullName,
        program: item.program || classData.program || "-",
        todayAttendance: null,
        hasReportToday: false,
      }));

      setClassDetail(classData);
      setStudents(studentRows);
      setSelectedStudentId((prev) => prev || studentRows[0]?.id || "");
      setSelectedSnapshot(null);
      setSelectedHistory([]);
      setDrafts({});
      setSavedRecords({});
      setSaveMessage(null);
    } catch (error) {
      console.error(error);
      setErrorMessage(
        error instanceof Error ? error.message : "Gagal memuat data kelas guru.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function loadStudentContext(studentId: string) {
    if (!studentId) return;

    try {
      setSnapshotLoading(true);

      const [snapshot, history] = await Promise.all([
        getLearningSnapshot(studentId),
        getStudentHistory(studentId, 5),
      ]);

      setSelectedSnapshot(snapshot);
      setSelectedHistory(history);

      setDrafts((prev) => {
        if (prev[studentId]) return prev;
        return {
          ...prev,
          [studentId]: buildDefaultDraft(snapshot),
        };
      });
    } catch (error) {
      console.error(error);
      setSelectedSnapshot(null);
      setSelectedHistory([]);
    } finally {
      setSnapshotLoading(false);
    }
  }

  useEffect(() => {
    if (!classId) return;
    void loadPage();
  }, [classId]);

  useEffect(() => {
    if (!selectedStudentId) return;
    void loadStudentContext(selectedStudentId);
  }, [selectedStudentId]);

  async function handleRefresh() {
    await loadPage();
  }

  function buildMurajaahEntries(draft: StudentDraft) {
    if (
      draft.learningStatus === "present_no_setoran" ||
      draft.learningStatus === "absent"
    ) {
      return [];
    }

    if (draft.murajaahPage === "" || draft.murajaahMinutes === "") {
      return [];
    }

    const page = Number(draft.murajaahPage);
    const durationMinutes = Number(draft.murajaahMinutes);

    if (!page || page < 1 || page > 604 || !durationMinutes || durationMinutes <= 0) {
      return [];
    }

    return [
      {
        page,
        durationMinutes,
        quality: draft.murajaahQuality,
        note:
          draft.murajaahNote || (draft.murajaahJuz ? `Juz ${draft.murajaahJuz}` : ""),
      },
    ];
  }

  function buildStudentRecord(
    student: StudentRow,
    draft: StudentDraft,
  ): SessionStudentReportRecord {
    const surahName =
      SURAH_OPTIONS.find((item) => item.number === draft.tahfizhSurahNumber)?.name ||
      "Al-Fatihah";

    const hasTahfizhRange =
      draft.tahfizhAyahFrom !== "" &&
      draft.tahfizhAyahTo !== "" &&
      Number(draft.tahfizhAyahFrom) > 0 &&
      Number(draft.tahfizhAyahTo) >= Number(draft.tahfizhAyahFrom);

    const murajaahEntries = buildMurajaahEntries(draft);

    const learningStatusBackend =
      draft.learningStatus === "present_no_setoran"
        ? "present_no_setoran"
        : draft.learningStatus === "absent"
          ? "absent"
          : "reported";

    const noteParts = [
      draft.generalNote ? `Umum: ${draft.generalNote}` : "",
      draft.recommendation
        ? `Rekomendasi: ${getRecommendationLabel(draft.recommendation)}`
        : "",
      draft.learningStatus === "murajaah_only" ? "Fokus sesi: murajaah" : "",
      draft.tahfizhSubmissionType ? `Jenis setoran: ${draft.tahfizhSubmissionType}` : "",
    ].filter(Boolean);

    return {
      studentId: student.studentId,
      studentName: student.fullName,
      attendanceStatus: draft.attendanceStatus,
      learningStatus: learningStatusBackend,
      presentButNoSetoran: draft.learningStatus === "present_no_setoran",

      tahfizhFilled: draft.learningStatus === "reported" && hasTahfizhRange,
      tahsinFilled: false,

      murajaahFilled:
        draft.learningStatus === "reported" ||
        draft.learningStatus === "murajaah_only"
          ? murajaahEntries.length > 0
          : false,

      tahfizh:
        draft.learningStatus === "reported" && hasTahfizhRange
          ? {
              surah: surahName,
              ayahFrom: Number(draft.tahfizhAyahFrom),
              ayahTo: Number(draft.tahfizhAyahTo),
              quality: draft.tahfizhQuality,
              note: draft.tahfizhNote || "",
            }
          : undefined,

      murajaahEntries:
        draft.learningStatus === "reported" ||
        draft.learningStatus === "murajaah_only"
          ? murajaahEntries
          : [],

      absenceReason: draft.learningStatus === "absent" ? draft.generalNote || "" : "",
      note: noteParts.join(" | "),
    };
  }

  async function createStudentHistory(
    student: StudentRow,
    draft: StudentDraft,
    record: SessionStudentReportRecord,
    reportId: string,
    selectedStudyDate: string,
  ) {
    if (!classDetail) return;

    const payload = {
      mode: "create",
      item: {
        studentId: student.studentId,
        studentName: student.fullName,
        classId: classDetail.classId,
        className: classDetail.className,
        program: student.program || classDetail.program || "",
        teacherId: normalizeTeacherId(classDetail.teacherName),
        teacherName: classDetail.teacherName,
        sessionDate: selectedStudyDate,
        scheduledDay: classDetail.scheduledDay,
        scheduledTime: classDetail.scheduledTime,
        attendanceStatus: record.attendanceStatus,
        learningStatus:
          draft.learningStatus === "murajaah_only"
            ? "reported"
            : record.learningStatus,
        tahfizh: record.tahfizh
          ? {
              surah: String(record.tahfizh.surah || ""),
              ayahFrom: String(record.tahfizh.ayahFrom || ""),
              ayahTo: String(record.tahfizh.ayahTo || ""),
              quality: String(record.tahfizh.quality || ""),
              note: String(record.tahfizh.note || ""),
            }
          : undefined,
        murajaahEntries: Array.isArray(record.murajaahEntries)
          ? record.murajaahEntries.map((entry) => ({
              page: Number(entry.page || 0),
              durationMinutes: Number(entry.durationMinutes || 0),
              quality: String(entry.quality || ""),
              note: String(entry.note || ""),
            }))
          : [],
        note: record.note || "",
        reportId,
        reportSubmittedAt: new Date().toISOString(),
      },
    };

    const response = await fetch("/api/guru/student-history", {
      method: "POST",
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
      throw new Error(json.message || "Gagal menyimpan history siswa.");
    }
  }

  async function handleSubmit(mode: "stay" | "next") {
    if (!selectedStudent || !classDetail) {
      setSaveMessage("Pilih siswa terlebih dahulu.");
      return;
    }

    if (!studyDate) {
      setSaveMessage("Tanggal belajar wajib diisi.");
      return;
    }

    const draft = currentDraft;

    if (draft.learningStatus === "reported") {
      const hasTahfizh =
        draft.tahfizhAyahFrom !== "" &&
        draft.tahfizhAyahTo !== "" &&
        Number(draft.tahfizhAyahTo) >= Number(draft.tahfizhAyahFrom);

      const hasMurajaah =
        draft.murajaahPage !== "" &&
        draft.murajaahMinutes !== "" &&
        Number(draft.murajaahPage) > 0 &&
        Number(draft.murajaahMinutes) > 0;

      if (!hasTahfizh && !hasMurajaah) {
        setSaveMessage("Isi minimal tahfizh atau murajaah sebelum simpan.");
        return;
      }
    }

    if (draft.learningStatus === "murajaah_only") {
      const hasMurajaah =
        draft.murajaahPage !== "" &&
        draft.murajaahMinutes !== "" &&
        Number(draft.murajaahPage) > 0 &&
        Number(draft.murajaahMinutes) > 0;

      if (!hasMurajaah) {
        setSaveMessage("Isi halaman dan menit murajaah sebelum simpan.");
        return;
      }
    }

    setIsSubmitting(true);
    setSaveMessage("Menyimpan laporan...");

    try {
      const reportId = buildReportId(
        classDetail.classId,
        studyDate,
        classDetail.scheduledTime,
      );

      const currentRecord = buildStudentRecord(selectedStudent, draft);

      const nextSavedRecords = {
        ...savedRecords,
        [selectedStudent.studentId]: currentRecord,
      };

      const payload = {
        report: {
          id: reportId,
          classId: classDetail.classId,
          className: classDetail.className,
          teacherId: normalizeTeacherId(classDetail.teacherName),
          teacherName: classDetail.teacherName,
          scheduledDate: studyDate,
          scheduledDay: classDetail.scheduledDay,
          scheduledTime: classDetail.scheduledTime,
          scheduledStartAt: buildIsoFromDateAndTime(
            studyDate,
            classDetail.scheduledTime,
            0,
          ),
          scheduledEndAt: buildIsoFromDateAndTime(
            studyDate,
            classDetail.scheduledTime,
            60,
          ),
          reportSubmittedAt: new Date().toISOString(),
          reportStatus: "submitted" as const,
          totalStudentsPlanned: classDetail.students.length,
          teacherTeachingStatus: "taught" as const,
          notes: `Laporan bertahap dari panel guru. Tanggal belajar: ${studyDate}.`,
        },
        students: Object.values(nextSavedRecords),
      };

      const response = await fetch("/api/session-reports/submit", {
        method: "POST",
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
        throw new Error(json.message || "Gagal submit laporan sesi.");
      }

      await createStudentHistory(
        selectedStudent,
        draft,
        currentRecord,
        reportId,
        studyDate,
      );

      setSavedRecords(nextSavedRecords);

      setStudents((prev) =>
        prev.map((item) =>
          item.studentId === selectedStudent.studentId
            ? {
                ...item,
                hasReportToday: true,
                todayAttendance: currentRecord.attendanceStatus,
              }
            : item,
        ),
      );

      await loadStudentContext(selectedStudent.studentId);

      setSaveMessage(
        mode === "next"
          ? `Laporan tanggal belajar ${studyDate} berhasil disimpan. Lanjut ke siswa berikutnya.`
          : `Laporan tanggal belajar ${studyDate} berhasil disimpan.`,
      );

      if (mode === "next") {
        const currentIndex = filteredStudents.findIndex(
          (item) => item.id === selectedStudent.id,
        );
        const nextStudent = filteredStudents[currentIndex + 1];
        if (nextStudent) {
          setSelectedStudentId(nextStudent.id);
        }
      }
    } catch (error) {
      console.error(error);
      setSaveMessage(
        error instanceof Error ? error.message : "Gagal memproses aksi.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function resetCurrentStudentDraft() {
    if (!selectedStudentId) return;
    setDrafts((prev) => ({
      ...prev,
      [selectedStudentId]: buildDefaultDraft(selectedSnapshot),
    }));
    setSaveMessage(null);
  }

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar
          title="Kelas Guru"
          subtitle="Memuat data siswa, snapshot, dan evaluasi."
        />
        <LoadingState
          title="Memuat halaman kelas guru"
          description="Menyiapkan data siswa, snapshot, dan evaluasi."
        />
      </DashboardShell>
    );
  }

  if (errorMessage) {
    return (
      <DashboardShell>
        <Topbar
          title="Kelas Guru"
          subtitle="Terjadi kendala saat memuat halaman guru."
        />
        <ErrorState
          title="Halaman guru gagal dimuat"
          description={errorMessage}
          actionLabel="Coba lagi"
          onAction={() => void loadPage()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title={classDetail?.className ?? "Kelas Guru"}
        subtitle="Form guru sudah tersambung ke snapshot, history, submit laporan sesi, dan tanggal belajar."
      />

      <div className="space-y-5">
        <div className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <Link
              href="/guru"
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke dashboard guru
            </Link>

            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                {classDetail?.className ?? "Kelas Guru"}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1">
                  <User2 className="h-4 w-4" />
                  {classDetail?.teacherName ?? "-"}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1">
                  <Clock3 className="h-4 w-4" />
                  {classDetail?.scheduledDay ?? "-"} • {classDetail?.scheduledTime ?? "-"}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1">
                  <BookOpen className="h-4 w-4" />
                  {classDetail?.program ?? "-"}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1">
                  <CalendarDays className="h-4 w-4" />
                  Tanggal belajar: {formatDateDisplay(studyDate)}
                </span>
              </div>
            </div>
          </div>

          <Button
            variant="secondary"
            className="rounded-xl"
            onClick={handleRefresh}
            disabled={isSubmitting}
          >
            <RefreshCcw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="space-y-5 xl:col-span-8">
            <PremiumCard>
              <PremiumCardHeader
                title="Tanggal Belajar"
                description="Tanggal sesi belajar yang sebenarnya, bukan tanggal saat guru menginput."
              />
              <PremiumCardBody>
                <div className="grid gap-4 md:grid-cols-[220px_1fr] md:items-end">
                  <div>
                    <FieldLabel>Tanggal Belajar</FieldLabel>
                    <input
                      type="date"
                      value={studyDate}
                      onChange={(event) => setStudyDate(event.target.value)}
                      className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition focus:border-slate-400"
                    />
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                    Gunakan tanggal ini untuk kasus seperti:
                    <span className="font-medium text-slate-900"> belajar 11 April</span>,
                    tetapi baru
                    <span className="font-medium text-slate-900"> diinput 12 April</span>.
                    Sistem akan menyimpan sesi sebagai tanggal belajar yang dipilih.
                  </div>
                </div>
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardBody className="pt-6">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
                  <p className="text-lg font-semibold text-slate-900">
                    {selectedStudent?.fullName ?? "Belum dipilih"}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {selectedStudent?.studentId ?? "-"} • {selectedStudent?.program ?? "-"} •{" "}
                    {classDetail?.scheduledDay ?? "-"} • {classDetail?.scheduledTime ?? "-"} •{" "}
                    {formatDateDisplay(studyDate)}
                  </p>
                </div>
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardHeader
                title="Absensi & Status Belajar"
                description="Tentukan kehadiran dan jenis aktivitas utama siswa hari ini."
              />
              <PremiumCardBody className="space-y-5">
                <div>
                  <FieldLabel>Status Kehadiran</FieldLabel>
                  <div className="flex flex-wrap gap-2">
                    <ChoiceChip
                      label="Hadir"
                      value="present"
                      currentValue={currentDraft.attendanceStatus}
                      onSelect={(value) => setCurrentDraft({ attendanceStatus: value })}
                      activeClassName="border-emerald-600 bg-emerald-600 text-white"
                    />
                    <ChoiceChip
                      label="Terlambat"
                      value="late_join"
                      currentValue={currentDraft.attendanceStatus}
                      onSelect={(value) => setCurrentDraft({ attendanceStatus: value })}
                      activeClassName="border-amber-500 bg-amber-500 text-white"
                    />
                    <ChoiceChip
                      label="Izin"
                      value="absent_excused"
                      currentValue={currentDraft.attendanceStatus}
                      onSelect={(value) =>
                        setCurrentDraft({
                          attendanceStatus: value,
                          learningStatus: "absent",
                        })
                      }
                      activeClassName="border-sky-600 bg-sky-600 text-white"
                    />
                    <ChoiceChip
                      label="Alpha"
                      value="absent_unexcused"
                      currentValue={currentDraft.attendanceStatus}
                      onSelect={(value) =>
                        setCurrentDraft({
                          attendanceStatus: value,
                          learningStatus: "absent",
                        })
                      }
                      activeClassName="border-rose-600 bg-rose-600 text-white"
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel>Status Belajar</FieldLabel>
                  <div className="flex flex-wrap gap-2">
                    <ChoiceChip
                      label="Setor Tahfizh"
                      value="reported"
                      currentValue={currentDraft.learningStatus}
                      onSelect={(value) => setCurrentDraft({ learningStatus: value })}
                    />
                    <ChoiceChip
                      label="Murajaah"
                      value="murajaah_only"
                      currentValue={currentDraft.learningStatus}
                      onSelect={(value) => setCurrentDraft({ learningStatus: value })}
                    />
                    <ChoiceChip
                      label="Hadir tanpa Setoran"
                      value="present_no_setoran"
                      currentValue={currentDraft.learningStatus}
                      onSelect={(value) => setCurrentDraft({ learningStatus: value })}
                    />
                    <ChoiceChip
                      label="Tidak Hadir"
                      value="absent"
                      currentValue={currentDraft.learningStatus}
                      onSelect={(value) => setCurrentDraft({ learningStatus: value })}
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel>Catatan Umum</FieldLabel>
                  <textarea
                    value={currentDraft.generalNote}
                    onChange={(event) =>
                      setCurrentDraft({ generalNote: event.target.value })
                    }
                    rows={3}
                    placeholder="Catatan umum sesi hari ini..."
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-slate-400"
                  />
                </div>
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardHeader
                title="Evaluasi Tahfizh"
                description="Bagian inti setoran hafalan siswa."
              />
              <PremiumCardBody className="space-y-5">
                <div className="md:col-span-3">
                  <FieldLabel>Surah</FieldLabel>
                  <select
                    value={currentDraft.tahfizhSurahNumber}
                    onChange={(event) =>
                      setCurrentDraft({
                        tahfizhSurahNumber: Number(event.target.value),
                      })
                    }
                    className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition focus:border-slate-400"
                  >
                    {SURAH_OPTIONS.map((surah) => (
                      <option key={surah.number} value={surah.number}>
                        {surah.number}. {surah.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <FieldLabel>Ayat Awal</FieldLabel>
                    <input
                      type="number"
                      min={1}
                      value={currentDraft.tahfizhAyahFrom}
                      onChange={(event) =>
                        setCurrentDraft({
                          tahfizhAyahFrom: event.target.value
                            ? Number(event.target.value)
                            : "",
                        })
                      }
                      className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition focus:border-slate-400"
                    />
                  </div>

                  <div>
                    <FieldLabel>Ayat Akhir</FieldLabel>
                    <input
                      type="number"
                      min={1}
                      value={currentDraft.tahfizhAyahTo}
                      onChange={(event) =>
                        setCurrentDraft({
                          tahfizhAyahTo: event.target.value
                            ? Number(event.target.value)
                            : "",
                        })
                      }
                      className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition focus:border-slate-400"
                    />
                  </div>

                  <div>
                    <FieldLabel>Jenis Setoran</FieldLabel>
                    <select
                      value={currentDraft.tahfizhSubmissionType}
                      onChange={(event) =>
                        setCurrentDraft({
                          tahfizhSubmissionType:
                            event.target.value as TahfizhSubmissionType,
                        })
                      }
                      className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition focus:border-slate-400"
                    >
                      <option value="baru">Baru</option>
                      <option value="lanjut">Lanjut</option>
                      <option value="ulang">Ulang</option>
                    </select>
                  </div>
                </div>

                <div>
                  <FieldLabel>Kualitas Tahfizh</FieldLabel>
                  <div className="flex flex-wrap gap-2">
                    <ChoiceChip
                      label="Sangat Baik"
                      value="sangat_baik"
                      currentValue={currentDraft.tahfizhQuality}
                      onSelect={(value) => setCurrentDraft({ tahfizhQuality: value })}
                      activeClassName="border-emerald-600 bg-emerald-600 text-white"
                    />
                    <ChoiceChip
                      label="Baik"
                      value="baik"
                      currentValue={currentDraft.tahfizhQuality}
                      onSelect={(value) => setCurrentDraft({ tahfizhQuality: value })}
                      activeClassName="border-teal-600 bg-teal-600 text-white"
                    />
                    <ChoiceChip
                      label="Cukup"
                      value="cukup"
                      currentValue={currentDraft.tahfizhQuality}
                      onSelect={(value) => setCurrentDraft({ tahfizhQuality: value })}
                      activeClassName="border-amber-500 bg-amber-500 text-white"
                    />
                    <ChoiceChip
                      label="Perlu Bimbingan"
                      value="perlu_bimbingan"
                      currentValue={currentDraft.tahfizhQuality}
                      onSelect={(value) => setCurrentDraft({ tahfizhQuality: value })}
                      activeClassName="border-rose-600 bg-rose-600 text-white"
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel>Catatan Tahfizh</FieldLabel>
                  <textarea
                    value={currentDraft.tahfizhNote}
                    onChange={(event) =>
                      setCurrentDraft({ tahfizhNote: event.target.value })
                    }
                    rows={3}
                    placeholder="Catatan setoran tahfizh..."
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-slate-400"
                  />
                </div>
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardHeader
                title="Evaluasi Murajaah"
                description="Cukup halaman yang diulang dan jumlah menit."
              />
              <PremiumCardBody className="space-y-5">
                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <FieldLabel>Juz</FieldLabel>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={currentDraft.murajaahJuz}
                      onChange={(event) =>
                        setCurrentDraft({
                          murajaahJuz: event.target.value
                            ? Number(event.target.value)
                            : "",
                        })
                      }
                      className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition focus:border-slate-400"
                    />
                  </div>

                  <div>
                    <FieldLabel>Halaman</FieldLabel>
                    <input
                      type="number"
                      min={1}
                      max={604}
                      value={currentDraft.murajaahPage}
                      onChange={(event) =>
                        setCurrentDraft({
                          murajaahPage: event.target.value
                            ? Number(event.target.value)
                            : "",
                        })
                      }
                      placeholder="misal 582"
                      className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition focus:border-slate-400"
                    />
                  </div>

                  <div>
                    <FieldLabel>Jumlah Menit</FieldLabel>
                    <input
                      type="number"
                      min={1}
                      value={currentDraft.murajaahMinutes}
                      onChange={(event) =>
                        setCurrentDraft({
                          murajaahMinutes: event.target.value
                            ? Number(event.target.value)
                            : "",
                        })
                      }
                      placeholder="misal 10"
                      className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition focus:border-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel>Kualitas Murajaah</FieldLabel>
                  <div className="flex flex-wrap gap-2">
                    <ChoiceChip
                      label="Kuat"
                      value="kuat"
                      currentValue={currentDraft.murajaahQuality}
                      onSelect={(value) => setCurrentDraft({ murajaahQuality: value })}
                      activeClassName="border-emerald-600 bg-emerald-600 text-white"
                    />
                    <ChoiceChip
                      label="Cukup"
                      value="cukup"
                      currentValue={currentDraft.murajaahQuality}
                      onSelect={(value) => setCurrentDraft({ murajaahQuality: value })}
                      activeClassName="border-amber-500 bg-amber-500 text-white"
                    />
                    <ChoiceChip
                      label="Lemah"
                      value="lemah"
                      currentValue={currentDraft.murajaahQuality}
                      onSelect={(value) => setCurrentDraft({ murajaahQuality: value })}
                      activeClassName="border-rose-600 bg-rose-600 text-white"
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel>Catatan Murajaah</FieldLabel>
                  <textarea
                    value={currentDraft.murajaahNote}
                    onChange={(event) =>
                      setCurrentDraft({ murajaahNote: event.target.value })
                    }
                    rows={3}
                    placeholder="Catatan murajaah..."
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-slate-400"
                  />
                </div>
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardHeader
                title="Rekomendasi Guru"
                description="Acuan sesi berikutnya."
              />
              <PremiumCardBody className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <ChoiceChip
                    label="Lanjut"
                    value="lanjut"
                    currentValue={currentDraft.recommendation}
                    onSelect={(value) => setCurrentDraft({ recommendation: value })}
                  />
                  <ChoiceChip
                    label="Ulang"
                    value="ulang"
                    currentValue={currentDraft.recommendation}
                    onSelect={(value) => setCurrentDraft({ recommendation: value })}
                  />
                  <ChoiceChip
                    label="Fokus Murajaah"
                    value="fokus_murajaah"
                    currentValue={currentDraft.recommendation}
                    onSelect={(value) => setCurrentDraft({ recommendation: value })}
                  />
                  <ChoiceChip
                    label="Pendampingan"
                    value="pendampingan"
                    currentValue={currentDraft.recommendation}
                    onSelect={(value) => setCurrentDraft({ recommendation: value })}
                  />
                </div>

                <p className="text-sm text-slate-500">
                  Rekomendasi ini ikut masuk ke catatan history belajar siswa.
                </p>
              </PremiumCardBody>
            </PremiumCard>

            <div className="sticky bottom-4 z-10 rounded-3xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <CircleAlert className="h-4 w-4" />
                  {saveMessage ??
                    `Form guru aktif. Simpan akan memakai tanggal belajar ${formatDateDisplay(
                      studyDate,
                    )}.`}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    className="rounded-xl"
                    onClick={resetCurrentStudentDraft}
                    disabled={isSubmitting || !selectedStudent}
                  >
                    Reset
                  </Button>
                  <Button
                    variant="secondary"
                    className="rounded-xl"
                    onClick={() => void handleSubmit("next")}
                    disabled={isSubmitting || !selectedStudent}
                  >
                    {isSubmitting ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                    )}
                    Simpan & Lanjut
                  </Button>
                  <Button
                    className="rounded-xl"
                    onClick={() => void handleSubmit("stay")}
                    disabled={isSubmitting || !selectedStudent}
                  >
                    {isSubmitting ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="mr-2 h-4 w-4" />
                    )}
                    Simpan
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-5 xl:col-span-4">
            <PremiumCard>
              <PremiumCardHeader
                title="Daftar Siswa"
                description="Pilih siswa untuk evaluasi."
              />
              <PremiumCardBody className="space-y-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Cari nama / studentId / program"
                    className="h-12 w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-slate-400"
                  />
                </div>

                <div className="space-y-3">
                  {filteredStudents.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                      Tidak ada siswa yang cocok.
                    </div>
                  ) : (
                    filteredStudents.map((student) => {
                      const isActive = student.id === selectedStudentId;

                      return (
                        <button
                          key={student.id}
                          type="button"
                          onClick={() => setSelectedStudentId(student.id)}
                          className={cn(
                            "w-full rounded-2xl border p-4 text-left transition",
                            isActive
                              ? "border-slate-900 bg-slate-900 text-white shadow-md"
                              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50",
                          )}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p
                                className={cn(
                                  "text-sm font-semibold",
                                  isActive ? "text-white" : "text-slate-900",
                                )}
                              >
                                {student.fullName}
                              </p>
                              <p
                                className={cn(
                                  "mt-1 text-xs",
                                  isActive ? "text-slate-300" : "text-slate-500",
                                )}
                              >
                                {student.studentId} • {student.program}
                              </p>
                            </div>

                            <span
                              className={cn(
                                "rounded-full px-2.5 py-1 text-[11px] font-semibold",
                                isActive
                                  ? "bg-white/15 text-white"
                                  : student.hasReportToday
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-slate-100 text-slate-600",
                              )}
                            >
                              {student.hasReportToday ? "Sudah input" : "Belum"}
                            </span>
                          </div>

                          <div className="mt-3">
                            <span
                              className={cn(
                                "rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                                isActive
                                  ? "border-white/20 bg-white/10 text-white"
                                  : getAttendanceClass(student.todayAttendance),
                              )}
                            >
                              {getAttendanceLabel(student.todayAttendance)}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardHeader
                title="Snapshot Terakhir"
                description="Acuan cepat saat siswa pindah guru."
              />
              <PremiumCardBody>
                {!selectedStudent ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 p-5 text-sm text-slate-500">
                    Pilih siswa terlebih dahulu.
                  </div>
                ) : snapshotLoading ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 p-5 text-sm text-slate-500">
                    Memuat snapshot siswa...
                  </div>
                ) : !selectedSnapshot ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 p-5 text-sm text-slate-500">
                    Belum ada snapshot belajar untuk siswa ini.
                  </div>
                ) : (
                  <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Lanjut dari
                      </p>
                      <p className="mt-2 text-base font-bold text-slate-900">
                        {selectedSnapshot.lastTahfizhSurah || "-"}{" "}
                        {selectedSnapshot.lastTahfizhAyahFrom &&
                        selectedSnapshot.lastTahfizhAyahTo
                          ? `ayat ${selectedSnapshot.lastTahfizhAyahFrom}-${selectedSnapshot.lastTahfizhAyahTo}`
                          : ""}
                      </p>
                    </div>

                    <div className="text-sm text-slate-600">
                      <p>
                        <span className="font-semibold text-slate-800">
                          Rekomendasi:
                        </span>{" "}
                        {selectedSnapshot.recommendedLabel || "-"}
                      </p>
                      <p className="mt-1">
                        <span className="font-semibold text-slate-800">
                          Guru terakhir:
                        </span>{" "}
                        {selectedSnapshot.lastTeacherName || "-"}
                      </p>
                      <p className="mt-1">
                        <span className="font-semibold text-slate-800">
                          Tanggal:
                        </span>{" "}
                        {formatDateDisplay(selectedSnapshot.lastSessionDate)}
                      </p>
                      <p className="mt-1">
                        <span className="font-semibold text-slate-800">
                          Murajaah:
                        </span>{" "}
                        {selectedSnapshot.lastMurajaahSummary || "-"}
                      </p>
                    </div>
                  </div>
                )}
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardHeader
                title="Riwayat Singkat"
                description="5 laporan terakhir siswa terpilih."
              />
              <PremiumCardBody>
                {!selectedStudent ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 p-5 text-sm text-slate-500">
                    Pilih siswa untuk melihat history.
                  </div>
                ) : snapshotLoading ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 p-5 text-sm text-slate-500">
                    Memuat history siswa...
                  </div>
                ) : selectedHistory.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 p-5 text-sm text-slate-500">
                    Belum ada history belajar siswa.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedHistory.map((report) => (
                      <div
                        key={report.id}
                        className="rounded-2xl border border-slate-200 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-900">
                            {formatDateDisplay(report.sessionDate)}
                          </p>
                          <span
                            className={cn(
                              "rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                              getAttendanceClass(
                                report.attendanceStatus as AttendanceStatus,
                              ),
                            )}
                          >
                            {getAttendanceLabel(
                              report.attendanceStatus as AttendanceStatus,
                            )}
                          </span>
                        </div>

                        <p className="mt-1 text-xs text-slate-500">
                          {report.teacherName || "-"}
                        </p>

                        <p className="mt-2 text-xs text-slate-600">
                          {report.tahfizh
                            ? `${report.tahfizh.surah} ayat ${report.tahfizh.ayahFrom}-${report.tahfizh.ayahTo}`
                            : "Tanpa setoran tahfizh"}
                        </p>

                        <p className="mt-1 text-xs text-slate-600">
                          {report.murajaahEntries?.length
                            ? `Murajaah halaman ${report.murajaahEntries[0].page} selama ${report.murajaahEntries[0].durationMinutes} menit`
                            : "Tanpa murajaah"}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </PremiumCardBody>
            </PremiumCard>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}