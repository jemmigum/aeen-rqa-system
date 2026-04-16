"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type LoginResponse = {
  ok?: boolean;
  message?: string;
  redirectTo?: string;
  profile?: {
    adminId: string;
    username: string;
    fullName: string;
    role: "admin";
  };
};

export default function AdminLoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function submitLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setIsSubmitting(true);
      setError("");

      const response = await fetch("/api/auth/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: username.trim().toLowerCase(),
          password: password.trim(),
        }),
      });

      const json = (await response.json()) as LoginResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Login admin gagal.");
      }

      window.location.href = json.redirectTo || "/admin";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login admin gagal.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#f8fbfd_0%,#eef5f8_100%)] px-4 py-8">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center">
        <div className="grid w-full gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <section className="rounded-[32px] border border-[rgba(37,134,154,0.14)] bg-[linear-gradient(180deg,rgba(37,134,154,0.10),rgba(255,255,255,0.96))] p-6 shadow-[0_18px_50px_rgba(15,23,42,0.08)] sm:p-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(37,134,154,0.18)] bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#25869a]">
              <ShieldCheck className="h-4 w-4" />
              Admin Login
            </div>

            <h1 className="mt-5 text-[32px] font-semibold tracking-tight text-slate-900 sm:text-[40px]">
              Masuk ke panel admin AEEN
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-7 text-slate-600 sm:text-[15px]">
              Halaman ini khusus untuk admin operasional AEEN yang mengelola
              siswa, kelas, invoice, session report, reminder, dan pengaturan.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-[22px] border border-white/70 bg-white/80 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#25869a]">
                  Arah login
                </p>
                <p className="mt-3 text-sm leading-7 text-slate-700">
                  Setelah berhasil login, admin akan diarahkan ke dashboard
                  <span className="ml-1 font-semibold text-slate-900">
                    /admin
                  </span>
                </p>
              </div>

              <div className="rounded-[22px] border border-white/70 bg-white/80 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#25869a]">
                  Sumber akun
                </p>
                <p className="mt-3 text-sm leading-7 text-slate-700">
                  Menggunakan data user pada collection tenant yang sama dengan
                  login guru.
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-[22px] border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-800">
              Gunakan username dan password admin yang memang sudah tersimpan di
              Firestore. Halaman ini tidak mengubah login guru maupun siswa.
            </div>

            <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-2 text-xs font-medium text-slate-600">
              <Sparkles className="h-4 w-4 text-[#25869a]" />
              Login admin dibuat terpisah agar aman dan cepat dipakai.
            </div>
          </section>

          <section className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-[0_18px_50px_rgba(15,23,42,0.08)] sm:p-8">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#25869a]">
                Form Login
              </p>
              <h2 className="mt-2 text-[28px] font-semibold tracking-tight text-slate-900">
                Masuk sebagai admin
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Gunakan akun admin yang sudah tersimpan di sistem.
              </p>
            </div>

            {error ? (
              <div className="mt-5 rounded-[18px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            ) : null}

            <form onSubmit={submitLogin} className="mt-6 space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-800">
                  Username Admin
                </label>
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="misal: admin-aeen"
                  autoComplete="username"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-800">
                  Password
                </label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password admin"
                    autoComplete="current-password"
                    className="pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-slate-800"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button type="submit" disabled={isSubmitting} className="w-full">
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4" />
                )}
                {isSubmitting ? "Masuk..." : "Masuk ke Panel Admin"}
              </Button>
            </form>

            <div className="mt-6 border-t border-slate-200 pt-5 text-sm text-slate-500">
              <p>
                Login guru dan siswa tetap berada di halaman masing-masing.
              </p>
              <div className="mt-3 flex flex-wrap gap-3">
                <Link
                  href="/login/guru"
                  className="inline-flex font-medium text-[#25869a] transition hover:opacity-80"
                >
                  Login Guru
                </Link>
                <Link
                  href="/login/siswa"
                  className="inline-flex font-medium text-[#25869a] transition hover:opacity-80"
                >
                  Login Siswa
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}