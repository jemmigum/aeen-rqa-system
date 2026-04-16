"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import { Loader2, Lock, Save, UploadCloud, UserCircle2 } from "lucide-react";

type TeacherProfileResponse = {
  ok?: boolean;
  message?: string;
  data?: {
    teacherId: string;
    teacherUserId?: string;
    username: string;
    fullName: string;
    role: string;
    photoUrl: string;
    totalHafalan: number;
    lastSetoranPlace: string;
    bio: string;
    updatedAt: string;
    hasPassword?: boolean;
  };
};

type SaveResponse = {
  ok?: boolean;
  message?: string;
  data?: Record<string, unknown>;
};

function formatUpdatedAt(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("id-ID");
}

export default function GuruProfilPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const [message, setMessage] = useState<string | null>(null);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);

  const [teacherId, setTeacherId] = useState("");
  const [teacherUserId, setTeacherUserId] = useState("");
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("guru");
  const [photoUrl, setPhotoUrl] = useState("");
  const [totalHafalan, setTotalHafalan] = useState<number>(0);
  const [lastSetoranPlace, setLastSetoranPlace] = useState("");
  const [bio, setBio] = useState("");
  const [updatedAt, setUpdatedAt] = useState("");
  const [hasPassword, setHasPassword] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  async function loadProfile() {
    try {
      setIsLoading(true);
      setMessage(null);
      setPasswordMessage(null);

      const response = await fetch("/api/guru/profile", {
        method: "GET",
        cache: "no-store",
      });

      const json = (await response.json()) as TeacherProfileResponse;

      if (!response.ok || !json.ok || !json.data) {
        throw new Error(json.message || "Gagal memuat profil guru.");
      }

      const data = json.data;
      setTeacherId(data.teacherId || "");
      setTeacherUserId(data.teacherUserId || "");
      setUsername(data.username || "");
      setFullName(data.fullName || "");
      setRole(data.role || "guru");
      setPhotoUrl(data.photoUrl || "");
      setTotalHafalan(Number(data.totalHafalan || 0));
      setLastSetoranPlace(data.lastSetoranPlace || "");
      setBio(data.bio || "");
      setUpdatedAt(data.updatedAt || "");
      setHasPassword(Boolean(data.hasPassword));
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Gagal memuat profil guru."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadProfile();
  }, []);

  const initials = useMemo(() => {
    const text = fullName.trim();
    if (!text) return "G";
    return text
      .split(/\s+/)
      .slice(0, 2)
      .map((item) => item.charAt(0).toUpperCase())
      .join("");
  }, [fullName]);

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setIsSavingProfile(true);
      setMessage(null);

      const response = await fetch("/api/guru/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName,
          photoUrl,
          totalHafalan,
          lastSetoranPlace,
          bio,
        }),
      });

      const json = (await response.json()) as SaveResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal menyimpan profil guru.");
      }

      setMessage(json.message || "Profil guru berhasil diperbarui.");
      await loadProfile();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Gagal menyimpan profil guru."
      );
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setIsSavingPassword(true);
      setPasswordMessage(null);

      if (!currentPassword || !newPassword || !confirmNewPassword) {
        throw new Error("Semua kolom password wajib diisi.");
      }

      const response = await fetch("/api/guru/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmNewPassword,
        }),
      });

      const json = (await response.json()) as SaveResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal mengganti password.");
      }

      setPasswordMessage(json.message || "Password berhasil diganti.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      await loadProfile();
    } catch (error) {
      setPasswordMessage(
        error instanceof Error ? error.message : "Gagal mengganti password."
      );
    } finally {
      setIsSavingPassword(false);
    }
  }

  async function handleUploadPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingPhoto(true);
      setMessage(null);

      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/guru/profile", {
        method: "POST",
        body: formData,
      });

      const json = (await response.json()) as SaveResponse & {
        data?: {
          photoUrl?: string;
        };
      };

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal mengunggah foto profil.");
      }

      if (json.data?.photoUrl) {
        setPhotoUrl(json.data.photoUrl);
      }

      setMessage(json.message || "Foto profil berhasil diunggah.");
      await loadProfile();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Gagal mengunggah foto profil."
      );
    } finally {
      setIsUploadingPhoto(false);
      event.target.value = "";
    }
  }

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex items-center gap-3 text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin" />
            Memuat profil guru...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Profil Guru</h1>
        <p className="mt-2 text-sm text-slate-500">
          Kelola profil, foto, dan password akun guru dari satu halaman.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-1">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col items-center text-center">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={fullName || "Foto guru"}
                  className="h-28 w-28 rounded-full object-cover ring-4 ring-slate-100"
                />
              ) : (
                <div className="flex h-28 w-28 items-center justify-center rounded-full bg-slate-100 text-2xl font-bold text-slate-700 ring-4 ring-slate-100">
                  {initials}
                </div>
              )}

              <h2 className="mt-4 text-lg font-semibold text-slate-900">
                {fullName || "-"}
              </h2>
              <p className="text-sm text-slate-500">@{username || "-"}</p>

              <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                {isUploadingPhoto ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UploadCloud className="h-4 w-4" />
                )}
                Upload Foto
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleUploadPhoto}
                  disabled={isUploadingPhoto}
                />
              </label>
            </div>

            <div className="mt-6 space-y-3 rounded-2xl bg-slate-50 p-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Teacher ID</span>
                <span className="font-medium text-slate-900">{teacherId || "-"}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">User ID</span>
                <span className="font-medium text-slate-900">
                  {teacherUserId || "-"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Role</span>
                <span className="font-medium capitalize text-slate-900">
                  {role || "-"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Update terakhir</span>
                <span className="font-medium text-slate-900">
                  {formatUpdatedAt(updatedAt)}
                </span>
              </div>
            </div>

            {message ? (
              <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                {message}
              </div>
            ) : null}
          </div>
        </div>

        <div className="space-y-6 xl:col-span-2">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="mb-6 flex items-center gap-3">
              <UserCircle2 className="h-5 w-5 text-slate-600" />
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Data Profil
                </h2>
                <p className="text-sm text-slate-500">
                  Ubah data profil guru tanpa mengganggu login.
                </p>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Nama Lengkap
                </label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-12 w-full rounded-2xl border border-slate-200 px-4 outline-none focus:border-slate-400"
                  placeholder="Nama lengkap guru"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Username
                </label>
                <input
                  value={username}
                  disabled
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-slate-500 outline-none"
                  placeholder="Username"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Total Hafalan
                </label>
                <input
                  type="number"
                  min={0}
                  value={totalHafalan}
                  onChange={(e) =>
                    setTotalHafalan(Math.max(0, Number(e.target.value || 0)))
                  }
                  className="h-12 w-full rounded-2xl border border-slate-200 px-4 outline-none focus:border-slate-400"
                  placeholder="0"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Tempat Setoran Terakhir
                </label>
                <input
                  value={lastSetoranPlace}
                  onChange={(e) => setLastSetoranPlace(e.target.value)}
                  className="h-12 w-full rounded-2xl border border-slate-200 px-4 outline-none focus:border-slate-400"
                  placeholder="Contoh: Zoom / Kelas A / Rumah"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Bio Singkat
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={5}
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-slate-400"
                  placeholder="Tulis bio singkat guru..."
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="submit"
                disabled={isSavingProfile}
                className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {isSavingProfile ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Simpan Profil
              </button>
            </div>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="mb-6 flex items-center gap-3">
              <Lock className="h-5 w-5 text-slate-600" />
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Ganti Password
                </h2>
                <p className="text-sm text-slate-500">
                  Password akan diperbarui di akun login guru pada collection users.
                </p>
              </div>
            </div>

            {!hasPassword ? (
              <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Password akun belum terdeteksi di users. Kalau gagal disimpan,
                cek sinkronisasi teacher ke users dari master guru.
              </div>
            ) : null}

            <div className="grid gap-5 md:grid-cols-3">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Password Lama
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="h-12 w-full rounded-2xl border border-slate-200 px-4 outline-none focus:border-slate-400"
                  placeholder="Masukkan password lama"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Password Baru
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="h-12 w-full rounded-2xl border border-slate-200 px-4 outline-none focus:border-slate-400"
                  placeholder="Minimal 6 karakter"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Konfirmasi Password Baru
                </label>
                <input
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="h-12 w-full rounded-2xl border border-slate-200 px-4 outline-none focus:border-slate-400"
                  placeholder="Ulangi password baru"
                />
              </div>
            </div>

            {passwordMessage ? (
              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                {passwordMessage}
              </div>
            ) : null}

            <div className="mt-6 flex justify-end">
              <button
                type="submit"
                disabled={isSavingPassword}
                className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {isSavingPassword ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                Simpan Password Baru
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}