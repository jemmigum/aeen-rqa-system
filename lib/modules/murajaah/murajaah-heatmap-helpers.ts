type HeatmapLevel = "Belum Lancar" | "Lancar" | "Hampir Mutqin" | "Mutqin";

type MurajaahLogLike = {
  id?: string;
  studentId: string;
  studentName?: string;
  page?: number | string;
  pageFrom?: number | string;
  pageTo?: number | string;
  durationMinutes?: number;
  minutes?: number;
  quality?: string;
  note?: string;
  date?: string;
  updatedAt?: string;
  createdAt?: string;
};

export type MurajaahHeatmapCellRecord = {
  id: string;
  studentId: string;
  page: number;
  totalMinutes: number;
  level: HeatmapLevel;
  latestDate: string;
  updatedAt: string;
};

export type MurajaahHeatmapBundle = {
  studentId: string;
  totalPagesTracked: number;
  totalMinutes: number;
  cells: MurajaahHeatmapCellRecord[];
};

/**
 * Alias supaya tetap kompatibel kalau file lain memakai nama ini.
 */
export type StudentMurajaahHeatmapBundle = MurajaahHeatmapBundle;

/**
 * Alias supaya tetap kompatibel kalau file lain import nama ini dari helper.
 */
export type MurajaahLogRecord = MurajaahLogLike;

function toNumber(value: unknown) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function normalizePageRange(log: MurajaahLogLike) {
  const single = toNumber(log.page);
  const from = toNumber(log.pageFrom);
  const to = toNumber(log.pageTo);

  if (single > 0) {
    return { from: single, to: single };
  }

  if (from > 0 && to > 0 && to >= from) {
    return { from, to };
  }

  if (from > 0) {
    return { from, to: from };
  }

  return null;
}

function resolveMinutes(log: MurajaahLogLike) {
  const direct = toNumber(log.durationMinutes);
  if (direct > 0) return direct;

  const alt = toNumber(log.minutes);
  if (alt > 0) return alt;

  return 0;
}

function resolveLevel(totalMinutes: number): HeatmapLevel {
  if (totalMinutes >= 300) return "Mutqin";
  if (totalMinutes >= 120) return "Hampir Mutqin";
  if (totalMinutes >= 60) return "Lancar";
  return "Belum Lancar";
}

function resolveLatestDate(log: MurajaahLogLike) {
  return (
    log.date ||
    log.updatedAt ||
    log.createdAt ||
    new Date().toISOString().slice(0, 10)
  );
}

export function buildMurajaahHeatmapBundle(params: {
  studentId: string;
  logs: MurajaahLogLike[];
}): MurajaahHeatmapBundle {
  const pageMap = new Map<
    number,
    {
      totalMinutes: number;
      latestDate: string;
    }
  >();

  for (const log of params.logs) {
    if (!log || log.studentId !== params.studentId) continue;

    const range = normalizePageRange(log);
    if (!range) continue;

    const minutes = resolveMinutes(log);
    if (minutes <= 0) continue;

    const pageCount = range.to - range.from + 1;
    const distributed =
      pageCount > 0 ? Math.max(1, Math.floor(minutes / pageCount)) : minutes;
    const latestDate = resolveLatestDate(log);

    for (let page = range.from; page <= range.to; page += 1) {
      const current = pageMap.get(page) || {
        totalMinutes: 0,
        latestDate,
      };

      const nextLatest =
        new Date(latestDate).getTime() > new Date(current.latestDate).getTime()
          ? latestDate
          : current.latestDate;

      pageMap.set(page, {
        totalMinutes: current.totalMinutes + distributed,
        latestDate: nextLatest,
      });
    }
  }

  const cells: MurajaahHeatmapCellRecord[] = Array.from(pageMap.entries())
    .map(([page, value]) => ({
      id: `${params.studentId}_P${page}`,
      studentId: params.studentId,
      page,
      totalMinutes: value.totalMinutes,
      level: resolveLevel(value.totalMinutes),
      latestDate: value.latestDate,
      updatedAt: new Date().toISOString(),
    }))
    .sort((a, b) => a.page - b.page);

  const totalMinutes = cells.reduce((sum, cell) => sum + cell.totalMinutes, 0);

  return {
    studentId: params.studentId,
    totalPagesTracked: cells.length,
    totalMinutes,
    cells,
  };
}