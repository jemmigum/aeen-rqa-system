"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogIn, ShieldCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function StudentLoginPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setIsSubmitting(true);
      setError("");
      setSuccessMessage("");

      const response = await fetch("/api/auth/siswa/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username,
          password,
        }),
      });

      const json = (await response.json()) as {
        ok?: boolean;
        message?: string;
      };

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Login gagal.");
      }

      setSuccessMessage(json.message || "Login berhasil.");
      router.push("/siswa/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login gagal.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#f8fafc_0%,#ffffff_100%)] px-4 py-10">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-[32px] border border-[rgba(37,134,154,0.14)] bg-white/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] sm:p-8 lg:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(37,134,154,0.18)] bg-[rgba(37,134,154,0.08)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Portal Siswa Rumah Quran AEEN
          </div>

          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Login siswa dengan Student ID
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
            Siswa masuk menggunakan <strong>Student ID</strong> sebagai username
            dan <strong>6 digit terakhir nomor HP</strong> sebagai password
            awal.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
              <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm">
                <UserRound className="h-5 w-5 text-slate-700" />
              </div>
              <p className="text-sm font-semibold text-slate-900">Username</p>
              <p className="mt-1 text-sm text-slate-600">Gunakan Student ID</p>
            </div>

            <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
              <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm">
                <ShieldCheck className="h-5 w-5 text-slate-700" />
              </div>
              <p className="text-sm font-semibold text-slate-900">
                Password awal
              </p>
              <p className="mt-1 text-sm text-slate-600">
                6 digit terakhir nomor HP
              </p>
            </div>

            <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
              <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm">
                <LogIn className="h-5 w-5 text-slate-700" />
              </div>
              <p className="text-sm font-semibold text-slate-900">Arah masuk</p>
              <p className="mt-1 text-sm text-slate-600">Ke dashboard siswa</p>
            </div>
          </div>
        </section>

        <section className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] sm:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
            Form Login
          </p>

          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            Masuk ke area siswa
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Contoh:
            <br />
            Username: <strong>OSID-25-0001</strong>
            <br />
            Password: <strong>6 digit terakhir nomor HP</strong>
          </p>

          {successMessage ? (
            <div className="mt-5 rounded-[18px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {successMessage}
            </div>
          ) : null}

          {error ? (
            <div className="mt-5 rounded-[18px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-900">
                Student ID
              </label>
              <Input
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="OSID-25-0001"
                autoComplete="username"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-900">
                Password
              </label>
              <Input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="6 digit terakhir nomor HP"
                autoComplete="current-password"
              />
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogIn className="h-4 w-4" />
              )}
              Masuk
            </Button>
          </form>

          <div className="mt-6 rounded-[20px] border border-dashed border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600">
            Kalau tidak bisa login, biasanya karena:
            <br />
            1. Student ID belum cocok
            <br />
            2. Nomor HP belum tersimpan
            <br />
            3. Nomor HP kurang dari 6 digit
          </div>
        </section>
      </div>
    </main>
  );
}