"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  Merge,
  RefreshCcw,
  Save,
  SplitSquareHorizontal,
  Users,
  Wand2,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";

type ClassOpsSettings = {
  defaultClassCapacity: number;
  minHealthyClassCapacity: number;
  maxHealthyClassCapacity: number;
  regroupThreshold: number;
  mergeBelowCount: number;
  splitAboveCount: number;
  allowSimulationOnly: boolean;
  updatedAt?: string;
};

type DecisionSuggestion = {
  id?: string;
  classId?: string;
  className?: string;
  studentCount?: number;
  reason?: string;
  recommendedAction?: string;
  targetClassId?: string;
  targetClassName?: string;
};

type ClassOpsAction = {
  id: string;
  createdAt: string;
  actionType: "regroup" | "merge" | "split";
  sourceClassId?: string;
  sourceClassName?: string;
  targetClassId?: string;
  targetClassName?: string;
  mode: "simulation" | "execute";
  note: string;
  status: "queued" | "reviewed" | "done";
};

type ApiResponse<T> = {
  ok?: boolean;
  data?: T;
  items?: T extends unknown[] ? T : never;
  suggestions?: T extends unknown[] ? T : never;
  message?: string;
};

const EMPTY_FORM: ClassOpsSettings = {
  defaultClassCapacity: 10,
  minHealthyClassCapacity: 7,
  maxHealthyClassCapacity: 12,
  regroupThreshold: 3,
  mergeBelowCount: 4,
  splitAboveCount: 13,
  allowSimulationOnly: true,
};

function normalizeSuggestions(
  payload:
    | DecisionSuggestion[]
    | {
        data?: DecisionSuggestion[];
        items?: DecisionSuggestion[];
        suggestions?: DecisionSuggestion[];
      }
    | null
    | undefined
) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.suggestions)) return payload.suggestions;
  return [];
}

function normalizeLogs(
  payload:
    | ClassOpsAction[]
    | {
        data?: ClassOpsAction[];
        items?: ClassOpsAction[];
      }
    | null
    | undefined
) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
}

export default function AdminClassOpsPage() {
  const [form, setForm] = useState<ClassOpsSettings>(EMPTY_FORM);
  const [suggestions, setSuggestions] = useState<DecisionSuggestion[]>([]);
  const [actionLogs, setActionLogs] = useState<ClassOpsAction[]>([]);
  const [note, setNote] = useState("");
  const [selectedAction, setSelectedAction] = useState<"regroup" | "merge" | "split">(
    "merge"
  );
  const [selectedSuggestionId, setSelectedSuggestionId] = useState("");
  const [selectedMode, setSelectedMode] = useState<"simulation" | "execute">(
    "simulation"
  );

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);
  const [isRebuilding, setIsRebuilding] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadSettings() {
    const response = await fetch("/api/admin/settings/class-ops", {
      cache: "no-store",
    });
    const json = (await response.json()) as ApiResponse<ClassOpsSettings>;

    if (!response.ok || !json.ok) {
      throw new Error(json.message || "Gagal memuat class ops settings");
    }

    setForm(json.data ?? EMPTY_FORM);
  }

  async function loadSuggestions() {
    setIsLoadingSuggestions(true);

    try {
      const response = await fetch("/api/decision/classes-to-merge", {
        cache: "no-store",
      });
      const json = (await response.json()) as ApiResponse<DecisionSuggestion[]>;

      setSuggestions(normalizeSuggestions(json));
    } finally {
      setIsLoadingSuggestions(false);
    }
  }

  async function loadActionLogs() {
    const response = await fetch("/api/admin/settings/class-ops/actions", {
      cache: "no-store",
    });
    const json = (await response.json()) as ApiResponse<ClassOpsAction[]>;

    if (!response.ok || !json.ok) {
      throw new Error(json.message || "Gagal memuat action logs");
    }

    setActionLogs(normalizeLogs(json));
  }

  async function loadAll() {
    try {
      setIsLoading(true);
      setError("");

      await Promise.all([loadSettings(), loadSuggestions(), loadActionLogs()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat class ops");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  const selectedSuggestion = useMemo(
    () => suggestions.find((item) => (item.id || item.classId) === selectedSuggestionId),
    [selectedSuggestionId, suggestions]
  );

  const healthStatus =
    form.defaultClassCapacity < form.minHealthyClassCapacity
      ? "Under-capacity"
      : form.defaultClassCapacity > form.maxHealthyClassCapacity
      ? "Over-capacity"
      : "Healthy";

  async function handleSave() {
    try {
      setIsSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch("/api/admin/settings/class-ops", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const json = (await response.json()) as ApiResponse<ClassOpsSettings>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal menyimpan class ops settings");
      }

      setForm(json.data ?? EMPTY_FORM);
      setSuccess("Class ops manager berhasil disimpan.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan class ops manager"
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleRebuild() {
    try {
      setIsRebuilding(true);
      setError("");
      setSuccess("");

      const response = await fetch("/api/class-health/rebuild", {
        method: "POST",
      });

      const json = (await response.json()) as ApiResponse<unknown>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal rebuild class health");
      }

      setSuccess("Class health berhasil direbuild.");
      await Promise.all([loadSuggestions(), loadActionLogs()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal rebuild class health");
    } finally {
      setIsRebuilding(false);
    }
  }

  async function handleSubmitAction() {
    try {
      setIsSubmittingAction(true);
      setError("");
      setSuccess("");

      const response = await fetch("/api/admin/settings/class-ops/actions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          actionType: selectedAction,
          sourceClassId: selectedSuggestion?.classId ?? "",
          sourceClassName: selectedSuggestion?.className ?? "",
          targetClassId: selectedSuggestion?.targetClassId ?? "",
          targetClassName: selectedSuggestion?.targetClassName ?? "",
          mode: selectedMode,
          note,
        }),
      });

      const json = (await response.json()) as ApiResponse<ClassOpsAction>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal membuat action request");
      }

      setSuccess(
        selectedMode === "simulation"
          ? "Simulation request berhasil dibuat."
          : "Execution request berhasil dibuat."
      );
      setNote("");
      await loadActionLogs();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal membuat class ops action"
      );
    } finally {
      setIsSubmittingAction(false);
    }
  }

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar title="Class Ops Manager" subtitle="Memuat class operations." />
        <LoadingState title="Memuat Class Ops Manager" />
      </DashboardShell>
    );
  }

  if (error && !form.defaultClassCapacity) {
    return (
      <DashboardShell>
        <Topbar title="Class Ops Manager" subtitle="Kontrol kelas internal." />
        <ErrorState
          title="Gagal memuat Class Ops Manager"
          description={error}
          onAction={() => void loadAll()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Class Ops Manager"
        subtitle="Kapasitas sehat, regroup threshold, merge/split rules, rekomendasi kelas, dan request operasional."
      />

      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/settings">
            <Button variant="secondary">
              <ArrowLeft className="h-4 w-4" />
              Kembali
            </Button>
          </Link>

          <Button onClick={() => void handleSave()} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Simpan Class Ops
              </>
            )}
          </Button>

          <Button
            variant="secondary"
            onClick={() => void handleRebuild()}
            disabled={isRebuilding}
          >
            {isRebuilding ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Rebuilding...
              </>
            ) : (
              <>
                <RefreshCcw className="h-4 w-4" />
                Rebuild Health
              </>
            )}
          </Button>
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.04fr_0.96fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Class Rule"
              title="Atur rule kesehatan kelas"
              description="Dasar logika regroup, merge, dan split dibaca dari sini."
              action={
                <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[rgba(37,134,154,0.12)] text-[var(--brand-primary-strong)]">
                  <Users className="h-5 w-5" />
                </div>
              }
            />
            <PremiumCardBody className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">Default Capacity</label>
                <Input
                  type="number"
                  value={form.defaultClassCapacity}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      defaultClassCapacity: Number(e.target.value),
                    }))
                  }
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Regroup Threshold</label>
                <Input
                  type="number"
                  value={form.regroupThreshold}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      regroupThreshold: Number(e.target.value),
                    }))
                  }
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Min Healthy</label>
                <Input
                  type="number"
                  value={form.minHealthyClassCapacity}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      minHealthyClassCapacity: Number(e.target.value),
                    }))
                  }
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Max Healthy</label>
                <Input
                  type="number"
                  value={form.maxHealthyClassCapacity}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      maxHealthyClassCapacity: Number(e.target.value),
                    }))
                  }
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Merge Below Count</label>
                <Input
                  type="number"
                  value={form.mergeBelowCount}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      mergeBelowCount: Number(e.target.value),
                    }))
                  }
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Split Above Count</label>
                <Input
                  type="number"
                  value={form.splitAboveCount}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      splitAboveCount: Number(e.target.value),
                    }))
                  }
                />
              </div>

              <label className="flex items-center gap-3 rounded-[16px] border border-[var(--border)] bg-white px-4 py-3 md:col-span-2">
                <input
                  type="checkbox"
                  checked={form.allowSimulationOnly}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      allowSimulationOnly: e.target.checked,
                    }))
                  }
                />
                <div>
                  <p className="text-sm font-medium">Simulation Only Default</p>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Admin bisa menahan sistem agar default-nya hanya simulasi,
                    bukan eksekusi.
                  </p>
                </div>
              </label>
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Class Reading"
              title="Baca kondisi class ops"
              description="Agar admin cepat tahu apakah rule saat ini terlalu padat atau terlalu longgar."
            />
            <PremiumCardBody className="space-y-3">
              <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
                <p className="text-[13px] font-medium">Status default capacity</p>
                <p className="mt-2 text-[13px] leading-6 text-[var(--muted-foreground)]">
                  Kapasitas default saat ini terbaca sebagai{" "}
                  <strong>{healthStatus}</strong> terhadap range sehat{" "}
                  <strong>
                    {form.minHealthyClassCapacity}-{form.maxHealthyClassCapacity}
                  </strong>
                  .
                </p>
              </div>

              <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
                <p className="text-[13px] font-medium">Logika merge / split</p>
                <p className="mt-2 text-[13px] leading-6 text-[var(--muted-foreground)]">
                  Merge di bawah <strong>{form.mergeBelowCount}</strong> siswa,
                  split di atas <strong>{form.splitAboveCount}</strong> siswa.
                </p>
              </div>

              <div className="rounded-[20px] bg-[var(--muted)] p-4">
                <p className="text-[12px] text-[var(--muted-foreground)]">
                  Simulation default
                </p>
                <p className="mt-2 text-[13px] leading-6 text-[var(--muted-foreground)]">
                  {form.allowSimulationOnly
                    ? "Default diarahkan ke simulation agar admin review dulu."
                    : "Admin diperbolehkan langsung membuat execution request."}
                </p>
              </div>
            </PremiumCardBody>
          </PremiumCard>
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.08fr_0.92fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Decision Suggestion"
              title="Rekomendasi regroup / merge / split"
              description="Panel ini nyata karena memakai suggestion dari decision layer lalu diturunkan menjadi request operasional."
              action={
                <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[rgba(37,134,154,0.12)] text-[var(--brand-primary-strong)]">
                  <Merge className="h-5 w-5" />
                </div>
              }
            />
            <PremiumCardBody className="space-y-3">
              {isLoadingSuggestions ? (
                <div className="rounded-[18px] border border-[var(--border)] bg-[var(--muted)] p-4 text-sm text-[var(--muted-foreground)]">
                  Memuat rekomendasi kelas...
                </div>
              ) : suggestions.length > 0 ? (
                suggestions.map((item, index) => {
                  const itemId = item.id || item.classId || `row-${index}`;
                  return (
                    <label
                      key={itemId}
                      className="flex cursor-pointer gap-3 rounded-[18px] border border-[var(--border)] bg-white p-4"
                    >
                      <input
                        type="radio"
                        name="selected-suggestion"
                        checked={selectedSuggestionId === itemId}
                        onChange={() => setSelectedSuggestionId(itemId)}
                      />
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-[var(--foreground)]">
                          {item.className || "Kelas tanpa nama"}
                        </p>
                        <p className="mt-1 text-[12px] leading-5 text-[var(--muted-foreground)]">
                          {item.reason || "Belum ada alasan detail"}
                        </p>
                        <p className="mt-2 text-[12px] text-[var(--muted-foreground)]">
                          Siswa {item.studentCount ?? 0} • Action{" "}
                          {item.recommendedAction || "review"}
                          {item.targetClassName
                            ? ` • Target ${item.targetClassName}`
                            : ""}
                        </p>
                      </div>
                    </label>
                  );
                })
              ) : (
                <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--muted)] p-5 text-sm text-[var(--muted-foreground)]">
                  Belum ada suggestion. Jalankan rebuild class health dulu.
                </div>
              )}
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Execution Request"
              title="Buat request operasional"
              description="Bukan dummy button kosong. Action disimpan sebagai request nyata agar bisa direview / dieksekusi bertahap."
            />
            <PremiumCardBody className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Action Type</label>
                <select
                  value={selectedAction}
                  onChange={(e) =>
                    setSelectedAction(
                      e.target.value as "regroup" | "merge" | "split"
                    )
                  }
                  className="h-11 w-full rounded-[16px] border border-[var(--border)] bg-white px-4 text-sm outline-none"
                >
                  <option value="merge">Merge</option>
                  <option value="regroup">Regroup</option>
                  <option value="split">Split</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Mode</label>
                <select
                  value={selectedMode}
                  onChange={(e) =>
                    setSelectedMode(e.target.value as "simulation" | "execute")
                  }
                  className="h-11 w-full rounded-[16px] border border-[var(--border)] bg-white px-4 text-sm outline-none"
                >
                  <option value="simulation">Simulation</option>
                  <option value="execute">Execute</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Catatan Admin</label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: merge setelah batch invoice bulan ini selesai"
                  className="min-h-[110px] w-full rounded-[16px] border border-[var(--border)] bg-white px-4 py-3 text-sm outline-none"
                />
              </div>

              <Button
                onClick={() => void handleSubmitAction()}
                disabled={isSubmittingAction || !selectedSuggestion}
              >
                {isSubmittingAction ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Mengirim...
                  </>
                ) : (
                  <>
                    {selectedAction === "split" ? (
                      <SplitSquareHorizontal className="h-4 w-4" />
                    ) : (
                      <Wand2 className="h-4 w-4" />
                    )}
                    Buat Request
                  </>
                )}
              </Button>
            </PremiumCardBody>
          </PremiumCard>
        </div>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Action Log"
            title="Log request class ops"
            description="Admin bisa melacak request simulation maupun execute yang sudah dibuat."
          />
          <PremiumCardBody className="space-y-3">
            {actionLogs.length > 0 ? (
              actionLogs.map((item) => (
                <div
                  key={item.id}
                  className="rounded-[18px] border border-[var(--border)] bg-white p-4"
                >
                  <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="text-[14px] font-semibold text-[var(--foreground)]">
                        {item.actionType.toUpperCase()} • {item.mode}
                      </p>
                      <p className="mt-1 text-[12px] leading-5 text-[var(--muted-foreground)]">
                        {item.sourceClassName || "-"}
                        {item.targetClassName ? ` → ${item.targetClassName}` : ""}
                      </p>
                      <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                        {item.note || "Tanpa catatan"}
                      </p>
                    </div>

                    <div className="text-[12px] text-[var(--muted-foreground)]">
                      {item.status} • {new Date(item.createdAt).toLocaleString("id-ID")}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--muted)] p-5 text-sm text-[var(--muted-foreground)]">
                Belum ada request class ops.
              </div>
            )}
          </PremiumCardBody>
        </PremiumCard>

        {error ? (
          <div className="rounded-[18px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        {success ? (
          <div className="rounded-[18px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {success}
          </div>
        ) : null}
      </div>
    </DashboardShell>
  );
}