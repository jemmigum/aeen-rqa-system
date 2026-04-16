import type { MurajaahLevel } from "@/types/murajaah-insight";

function levelClassName(level: MurajaahLevel) {
  if (level === "daif") {
    return "bg-red-100 text-red-700 border-red-200";
  }

  if (level === "bidayah") {
    return "bg-orange-100 text-orange-700 border-orange-200";
  }

  if (level === "jayyid") {
    return "bg-yellow-100 text-yellow-700 border-yellow-200";
  }

  if (level === "qawi") {
    return "bg-green-100 text-green-700 border-green-200";
  }

  return "bg-blue-100 text-blue-700 border-blue-200";
}

function levelLabel(level: MurajaahLevel) {
  if (level === "daif") return "Daif";
  if (level === "bidayah") return "Bidayah";
  if (level === "jayyid") return "Jayyid";
  if (level === "qawi") return "Qawi";
  return "Mutqin";
}

export function MurajaahLevelBadge({ level }: { level: MurajaahLevel }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${levelClassName(
        level
      )}`}
    >
      {levelLabel(level)}
    </span>
  );
}