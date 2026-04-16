import type {
  ClassActionPriority,
  ClassHealthLevel,
  ClassOperationalSnapshot,
  ClassRecord,
} from "@/types/class";

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function getClassOccupancyRate(record: ClassRecord): number {
  if (record.maxCapacity <= 0) return 0;
  return Math.round((record.active / record.maxCapacity) * 100);
}

export function getClassUnpaidRate(record: ClassRecord): number {
  if (record.active <= 0) return 0;
  return Math.round((record.unpaid / record.active) * 100);
}

export function getClassAtRiskRate(record: ClassRecord): number {
  if (record.active <= 0) return 0;
  return Math.round((record.atRisk / record.active) * 100);
}

export function getClassHealthScore(record: ClassRecord): number {
  const occupancyRate = getClassOccupancyRate(record);
  const unpaidRate = getClassUnpaidRate(record);
  const atRiskRate = getClassAtRiskRate(record);

  let score = 100;

  if (record.active < record.minCapacity) score -= 35;
  else if (record.active < record.idealCapacity) score -= 12;

  score -= Math.round(unpaidRate * 0.35);
  score -= Math.round(atRiskRate * 0.25);

  if (record.status === "Warning") score -= 8;
  if (record.status === "Regroup") score -= 22;

  if (occupancyRate >= 90) score += 4;

  return clamp(score, 0, 100);
}

export function getClassHealthLevel(score: number): ClassHealthLevel {
  if (score >= 80) return "Sehat";
  if (score >= 65) return "Pantau";
  if (score >= 40) return "Warning";
  return "Regroup";
}

export function getClassActionPriority(
  level: ClassHealthLevel
): ClassActionPriority {
  if (level === "Regroup") return "Regroup Sekarang";
  if (level === "Warning") return "Stabilisasi Kelas";
  if (level === "Pantau") return "Follow-up Siswa";
  return "Pantau";
}

export function getClassPrimaryReason(record: ClassRecord): string {
  if (record.active < record.minCapacity) {
    return "Jumlah siswa di bawah batas minimum";
  }

  if (record.unpaid >= 2) {
    return "Unpaid mulai menekan cashflow kelas";
  }

  if (record.atRisk >= 2) {
    return "Terlalu banyak siswa berisiko";
  }

  return "Kelas masih cukup stabil";
}

export function toClassOperationalSnapshot(
  record: ClassRecord
): ClassOperationalSnapshot {
  const occupancyRate = getClassOccupancyRate(record);
  const unpaidRate = getClassUnpaidRate(record);
  const atRiskRate = getClassAtRiskRate(record);
  const healthScore = getClassHealthScore(record);
  const healthLevel = getClassHealthLevel(healthScore);
  const actionPriority = getClassActionPriority(healthLevel);

  const financialPressure =
    unpaidRate >= 30 || record.active < record.minCapacity
      ? "Tinggi"
      : unpaidRate >= 15
      ? "Sedang"
      : "Rendah";

  return {
    record,
    occupancyRate,
    unpaidRate,
    atRiskRate,
    seatGapToIdeal: record.idealCapacity - record.active,
    seatGapToMinimum: record.minCapacity - record.active,
    healthScore,
    healthLevel,
    actionPriority,
    primaryReason: getClassPrimaryReason(record),
    financialPressure,
  };
}

export function buildClassOperationalSnapshots(
  classes: ClassRecord[]
): ClassOperationalSnapshot[] {
  return classes.map(toClassOperationalSnapshot);
}