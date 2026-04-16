import { cn } from "@/lib/utils";

function normalizeValue(value: string) {
  return String(value || "").trim().toLowerCase();
}

function getStatusClasses(value: string) {
  const normalized = normalizeValue(value);

  if (
    [
      "paid",
      "success",
      "submitted",
      "reported",
      "present",
      "hadir",
      "active",
      "done",
      "completed",
      "on time",
      "on_time",
    ].includes(normalized)
  ) {
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }

  if (
    [
      "warning",
      "pending",
      "upcoming",
      "late",
      "late_join",
      "review",
      "present_no_setoran",
      "draft",
    ].includes(normalized)
  ) {
    return "bg-amber-50 text-amber-700 border-amber-200";
  }

  if (
    [
      "error",
      "overdue",
      "danger",
      "absent",
      "absent_excused",
      "absent_unexcused",
      "no-show",
      "no_show",
      "failed",
    ].includes(normalized)
  ) {
    return "bg-red-50 text-red-700 border-red-200";
  }

  return "bg-slate-100 text-slate-700 border-slate-200";
}

function formatLabel(value: string) {
  const normalized = String(value || "").trim();

  if (!normalized) return "-";

  return normalized
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function StatusPill({
  value,
  className,
}: {
  value: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-semibold tracking-[0.02em]",
        getStatusClasses(value),
        className,
      )}
    >
      {formatLabel(value)}
    </span>
  );
}