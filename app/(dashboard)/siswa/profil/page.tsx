"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  UserCircle2,
  Phone,
  Mail,
  GraduationCap,
  CalendarDays,
  ShieldCheck,
  RefreshCcw,
  Save,
  Users,
  MapPinned,
  Upload,
  Loader2,
  Trash2,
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
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";

type StudentMeResponse = {
  ok?: boolean;
  profile?: {
    studentId: string;
    fullName: string;
    phone: string;
    email: string;
    className: string;
    program: string;
    memberStatus: string;
    billingStatus: string;
    accessTier: string;
  };
  message?: string;
};

type StudentProfileResponse = {
  ok?: boolean;
  data?: {
    id: string;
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
    memberStatus: string;
    billingStatus: string;
    accessTier: string;
    photoUrl: string;
    photoPath?: string;
    photoUpdatedAt?: string;
  };
  message?: string;
};

function normalizeStatusValue(value?: string | null) {
  return String(value || "").trim().toLowerCase();
}

function getReadableAccessStatus(input: {
  memberStatus?: string;
  billingStatus?: string;
  accessTier?: string;
}) {
  const memberStatus = normalizeStatusValue(input.memberStatus);
  const billingStatus = normalizeStatusValue(input.billingStatus);
  const accessTier = normalizeStatusValue(input.accessTier);

  if (
    memberStatus.includes("hold") ||
    memberStatus.includes("pause") ||
    memberStatus.includes("suspend")
  ) {
    return {
      label: "Ditahan Admin",
      hint: "Hubungi admin untuk aktivasi ulang.",
      tone: "border-amber-200 bg-amber-50 text-amber-700",
    };
  }

  if (
    billingStatus.includes("expired") ||
    billingStatus.includes("overdue") ||
    billingStatus.includes("unpaid") ||
    billingStatus.includes("inactive") ||
    billingStatus.includes("belum")
  ) {
    return {
      label: "Tidak Aktif",
      hint: "Akses belajar perlu diaktifkan kembali.",
      tone: "border-rose-200 bg-rose-50 text-rose-700",
    };
  }

  if (
    billingStatus.includes("expiring") ||
    billingStatus.includes("hampir") ||
    billingStatus.includes("upcoming")
  ) {
    return {
      label: "Hampir Habis",
      hint: "Segera cek pembayaran agar akses tidak terputus.",
      tone: "border-amber-200 bg-amber-50 text-amber-700",
    };
  }

  if (
    billingStatus.includes("paid") ||
    billingStatus.includes("aktif") ||
    billingStatus.includes("active") ||
    memberStatus.includes("active") ||
    accessTier.length > 0
  ) {
    return {
      label: "Aktif",
      hint: "Akses belajar dapat digunakan seperti biasa.",
      tone: "border-emerald-200 bg-emerald-50 text-emerald-700",
    };
  }

  return {
    label: "Perlu Cek Admin",
    hint: "Status akses belum lengkap di sistem.",
    tone: "border-slate-200 bg-slate-50 text-slate-700",
  };
}

function getInitials(name: string) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (!parts.length) return "S";
  return parts.map((part) => part[0]?.toUpperCase() || "").join("");
}

function loadImageFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Gagal membaca file gambar."));
    };

    image.src = objectUrl;
  });
}

async function compressProfileImage(file: File): Promise<File> {
  const image = await loadImageFile(file);

  const maxSize = 512;
  const scale = Math.min(maxSize / image.width, maxSize / image.height, 1);
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas browser tidak tersedia.");
  }

  ctx.drawImage(image, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(
      (result) => resolve(result),
      "image/jpeg",
      0.78,
    );
  });

  if (!blob) {
    throw new Error("Gagal mengompres gambar.");
  }

  return new File([blob], "profile.jpg", { type: "image/jpeg" });
}

export default function StudentProfilePage() {
  const [studentId, setStudentId] = useState("");
  const [profile, setProfile] = useState<StudentProfileResponse["data"] | null>(
    null,
  );
  const [programInfo, setProgramInfo] = useState<{
    className: string;
    program: string;
    memberStatus: string;
    billingStatus: string;
    accessTier: string;
  } | null>(null);

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    city: "",
    parentName: "",
    gender: "",
    photoUrl: "",
  });

  const [imageFailed, setImageFailed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function loadProfile() {
    try {
      setIsLoading(true);
      setError("");
      setSaveMessage("");

      const meResponse = await fetch("/api/auth/siswa/me", {
        cache: "no-store",
      });
      const meJson = (await meResponse.json()) as StudentMeResponse;

      if (!meResponse.ok || !meJson.ok || !meJson.profile?.studentId) {
        throw new Error(meJson.message || "Session siswa tidak ditemukan.");
      }

      setStudentId(meJson.profile.studentId);
      setProgramInfo({
        className: meJson.profile.className || "",
        program: meJson.profile.program || "",
        memberStatus: meJson.profile.memberStatus || "",
        billingStatus: meJson.profile.billingStatus || "",
        accessTier: meJson.profile.accessTier || "",
      });

      const profileResponse = await fetch(
        `/api/students/${encodeURIComponent(meJson.profile.studentId)}/profile`,
        { cache: "no-store" },
      );
      const profileJson = (await profileResponse.json()) as StudentProfileResponse;

      if (!profileResponse.ok || !profileJson.ok || !profileJson.data?.id) {
        throw new Error(profileJson.message || "Gagal memuat profil siswa.");
      }

      setProfile(profileJson.data);
      setImageFailed(false);
      setForm({
        fullName: profileJson.data.fullName || "",
        phone: profileJson.data.phone || "",
        email: profileJson.data.email || "",
        city: profileJson.data.city || "",
        parentName: profileJson.data.parentName || "",
        gender: profileJson.data.gender || "",
        photoUrl: profileJson.data.photoUrl || "",
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat profil siswa.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function saveProfile() {
    try {
      if (!studentId) {
        throw new Error("Session siswa tidak ditemukan.");
      }

      setIsSaving(true);
      setError("");
      setSaveMessage("");

      const response = await fetch(
        `/api/students/${encodeURIComponent(studentId)}/profile`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...form,
            mode: "student",
          }),
        },
      );

      const json = (await response.json()) as StudentProfileResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal menyimpan profil siswa.");
      }

      await loadProfile();
      setSaveMessage("Profil siswa berhasil diperbarui.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan profil siswa.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handlePhotoUpload(file: File) {
    try {
      if (!studentId) {
        throw new Error("Session siswa tidak ditemukan.");
      }

      const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
      if (!allowedTypes.includes(file.type)) {
        throw new Error("Format foto harus JPG, PNG, atau WebP.");
      }

      if (file.size > 10_000_000) {
        throw new Error("Ukuran file asli terlalu besar. Maksimal 10 MB.");
      }

      setIsUploadingPhoto(true);
      setError("");
      setSaveMessage("");

      const compressed = await compressProfileImage(file);

      if (compressed.size > 1_500_000) {
        throw new Error(
          "Foto hasil kompres masih terlalu besar. Coba gunakan gambar lain.",
        );
      }

      const formData = new FormData();
      formData.append("file", compressed);

      const response = await fetch(
        `/api/students/${encodeURIComponent(studentId)}/profile`,
        {
          method: "POST",
          body: formData,
        },
      );

      const json = (await response.json()) as {
        ok?: boolean;
        message?: string;
        data?: {
          photoUrl?: string;
        };
      };

      if (!response.ok || !json.ok || !json.data?.photoUrl) {
        throw new Error(json.message || "Gagal mengunggah foto profil.");
      }

      setImageFailed(false);
      setForm((prev) => ({
        ...prev,
        photoUrl: json.data?.photoUrl || "",
      }));

      await loadProfile();
      setSaveMessage("Foto profil berhasil diperbarui.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengunggah foto profil.",
      );
    } finally {
      setIsUploadingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  useEffect(() => {
    void loadProfile();
  }, []);

  const statusAccess = useMemo(
    () =>
      getReadableAccessStatus({
        memberStatus: programInfo?.memberStatus || profile?.memberStatus || "",
        billingStatus: programInfo?.billingStatus || profile?.billingStatus || "",
        accessTier: programInfo?.accessTier || profile?.accessTier || "",
      }),
    [programInfo, profile],
  );

  const displayPhotoUrl = useMemo(() => {
    const value = form.photoUrl || profile?.photoUrl || "";
    return value.trim();
  }, [form.photoUrl, profile?.photoUrl]);

  const initials = useMemo(() => getInitials(form.fullName), [form.fullName]);

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar
          title="Profil Saya"
          subtitle="Memuat biodata dan status akun siswa."
        />
        <LoadingState title="Memuat profil siswa" />
      </DashboardShell>
    );
  }

  if (error && !profile) {
    return (
      <DashboardShell>
        <Topbar
          title="Profil Saya"
          subtitle="Biodata, program, dan status akun siswa."
        />
        <ErrorState
          title="Gagal memuat profil"
          description={error || "Profil siswa tidak ditemukan."}
          onAction={() => void loadProfile()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Profil Saya"
        subtitle="Biodata, foto profil, dan status akun siswa."
      />

      <div className="space-y-5">
        <div className="aeen-brand-panel aeen-premium-border overflow-hidden rounded-[28px] p-5 shadow-[var(--shadow-brand)]">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-slate-100 shadow-sm">
                  {displayPhotoUrl && !imageFailed ? (
                    <img
                      src={displayPhotoUrl}
                      alt={form.fullName || "Foto siswa"}
                      className="h-full w-full object-cover"
                      onError={() => setImageFailed(true)}
                    />
                  ) : (
                    <span className="text-2xl font-semibold text-slate-700">
                      {initials}
                    </span>
                  )}
                </div>
              </div>

              <div className="max-w-4xl">
                <div className="mb-2.5 inline-flex items-center rounded-full border border-[rgba(37,134,154,0.18)] bg-[rgba(37,134,154,0.08)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                  Profil Siswa
                </div>

                <h2 className="text-[28px] font-semibold tracking-tight text-[var(--foreground)] sm:text-[34px]">
                  {form.fullName || "-"}
                </h2>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted-foreground)]">
                  Anda bisa mengubah data profil dasar dan foto profil. Program,
                  kelas, dan aktivasi akses tetap dikontrol admin.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => void loadProfile()}>
                <RefreshCcw className="h-4 w-4" />
                Refresh
              </Button>
              <Button onClick={() => void saveProfile()} disabled={isSaving}>
                <Save className="h-4 w-4" />
                {isSaving ? "Menyimpan..." : "Simpan Profil"}
              </Button>
            </div>
          </div>
        </div>

        {error ? (
          <div className="rounded-[18px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        {saveMessage ? (
          <div className="rounded-[18px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {saveMessage}
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <PremiumCard>
            <PremiumCardBody className="py-5">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-slate-100 p-3 text-slate-700">
                  <UserCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Student ID
                  </p>
                  <p className="text-base font-semibold text-[var(--foreground)]">
                    {studentId || "-"}
                  </p>
                </div>
              </div>
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardBody className="py-5">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-slate-100 p-3 text-slate-700">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Program
                  </p>
                  <p className="text-base font-semibold text-[var(--foreground)]">
                    {programInfo?.program || profile?.program || "-"}
                  </p>
                </div>
              </div>
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardBody className="py-5">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-slate-100 p-3 text-slate-700">
                  <CalendarDays className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-[var(--muted-foreground)]">Kelas</p>
                  <p className="text-base font-semibold text-[var(--foreground)]">
                    {programInfo?.className || profile?.className || "-"}
                  </p>
                </div>
              </div>
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardBody className="py-5">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-slate-100 p-3 text-slate-700">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Status Akses
                  </p>
                  <p className="text-base font-semibold text-[var(--foreground)]">
                    {statusAccess.label}
                  </p>
                </div>
              </div>
            </PremiumCardBody>
          </PremiumCard>
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Edit Profil"
              title="Data yang bisa diubah sendiri"
              description="Field aman untuk self-service siswa."
            />
            <PremiumCardBody className="space-y-4">
              <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border bg-white">
                    {displayPhotoUrl && !imageFailed ? (
                      <img
                        src={displayPhotoUrl}
                        alt={form.fullName || "Foto siswa"}
                        className="h-full w-full object-cover"
                        onError={() => setImageFailed(true)}
                      />
                    ) : (
                      <span className="text-2xl font-semibold text-slate-700">
                        {initials}
                      </span>
                    )}
                  </div>

                  <div className="flex-1">
                    <p className="text-sm font-semibold text-[var(--foreground)]">
                      Foto Profil
                    </p>
                    <p className="mt-1 text-xs leading-5 text-[var(--muted-foreground)]">
                      Foto akan diperkecil otomatis menjadi maksimal 512x512 dan
                      disimpan menimpa file lama agar storage tetap hemat.
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            void handlePhotoUpload(file);
                          }
                        }}
                      />

                      <Button
                        type="button"
                        variant="secondary"
                        disabled={isUploadingPhoto}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        {isUploadingPhoto ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4" />
                        )}
                        {isUploadingPhoto ? "Mengunggah..." : "Upload Foto"}
                      </Button>

                      {displayPhotoUrl ? (
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={isSaving}
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              photoUrl: "",
                            }))
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                          Kosongkan URL
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <UserCircle2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                  <Input
                    value={form.fullName}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        fullName: e.target.value,
                      }))
                    }
                    className="pl-10"
                    placeholder="Nama lengkap"
                  />
                </div>
              </div>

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

              <div>
                <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                  Gender
                </label>
                <select
                  value={form.gender}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, gender: e.target.value }))
                  }
                  className="h-11 w-full rounded-[14px] border border-[var(--border)] bg-white px-3 text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--brand-primary-strong)]"
                >
                  <option value="">Pilih gender</option>
                  <option value="Ikhwan">Ikhwan</option>
                  <option value="Akhwat">Akhwat</option>
                </select>
              </div>
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Ringkasan Akun"
              title="Informasi yang penting untuk siswa"
              description="Dipadatkan agar lebih jelas dan tidak terlalu internal."
            />
            <PremiumCardBody className="space-y-4">
              <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs text-[var(--muted-foreground)]">Program</p>
                <p className="mt-1 text-base font-semibold text-[var(--foreground)]">
                  {programInfo?.program || profile?.program || "-"}
                </p>
              </div>

              <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs text-[var(--muted-foreground)]">Kelas</p>
                <p className="mt-1 text-base font-semibold text-[var(--foreground)]">
                  {programInfo?.className || profile?.className || "-"}
                </p>
              </div>

              <div className={`rounded-[20px] border p-4 ${statusAccess.tone}`}>
                <p className="text-xs opacity-80">Status Akses</p>
                <p className="mt-1 text-base font-semibold">
                  {statusAccess.label}
                </p>
                <p className="mt-1 text-sm opacity-90">{statusAccess.hint}</p>
              </div>
            </PremiumCardBody>
          </PremiumCard>
        </div>
      </div>
    </DashboardShell>
  );
}