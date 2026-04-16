import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { listMembers } from "@/lib/modules/members/member-repository";

type ImportSourceFile = {
  fileName: string;
  relativePath: string;
  exists: boolean;
  sizeBytes: number;
  sizeLabel: string;
  lastModifiedAt: string | null;
};

type ImportChecklistItem = {
  key: string;
  label: string;
  status: "ready" | "warning" | "missing";
  description: string;
};

type ImportPreviewItem = {
  index: number;
  studentId: string;
  fullName: string;
  className: string;
  city: string;
  email: string;
  phone: string;
  program: string;
  billingPeriod: string;
  memberStatus: string;
  initialPaymentStatus: string;
};

type ImportWorkspaceResponse = {
  ok: boolean;
  summary: {
    totalCurrentMembers: number;
    totalActive: number;
    totalInactive: number;
    totalCandidate: number;
    recommendedImportMode: "bootstrap_first" | "safe_append" | "review_first";
    previewSourceCount: number;
  };
  sourceFiles: ImportSourceFile[];
  checklist: ImportChecklistItem[];
  fieldMappingGuide: Array<{
    sourceField: string;
    targetField: string;
    required: boolean;
    notes: string;
  }>;
  currentPreview: ImportPreviewItem[];
  commands: {
    previewSheet: string;
    importSheet: string;
    bootstrapMemberArea: string;
    checkFirestore: string;
  };
  warnings: string[];
  message?: string;
};

function formatBytes(bytes: number) {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  return `${value.toFixed(value >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

function getImportFile(relativePath: string): ImportSourceFile {
  const absolutePath = path.resolve(process.cwd(), relativePath);

  if (!fs.existsSync(absolutePath)) {
    return {
      fileName: path.basename(relativePath),
      relativePath,
      exists: false,
      sizeBytes: 0,
      sizeLabel: "0 B",
      lastModifiedAt: null,
    };
  }

  const stat = fs.statSync(absolutePath);

  return {
    fileName: path.basename(relativePath),
    relativePath,
    exists: true,
    sizeBytes: stat.size,
    sizeLabel: formatBytes(stat.size),
    lastModifiedAt: stat.mtime.toISOString(),
  };
}

function buildChecklist(
  totalCurrentMembers: number,
  sourceFiles: ImportSourceFile[],
): ImportChecklistItem[] {
  const hasImportFile = sourceFiles.some((file) => file.exists);
  const hasLargeBase = totalCurrentMembers >= 100;
  const hasMeaningfulBase = totalCurrentMembers >= 20;

  return [
    {
      key: "source-file",
      label: "Sumber file import tersedia",
      status: hasImportFile ? "ready" : "missing",
      description: hasImportFile
        ? "File sumber ditemukan di folder imports/students."
        : "Belum ada file sumber yang bisa dipreview/import.",
    },
    {
      key: "member-base",
      label: "Basis data saat ini sudah terbaca",
      status: hasMeaningfulBase ? "ready" : "warning",
      description: hasMeaningfulBase
        ? "Data existing members sudah cukup untuk dibandingkan sebelum import besar."
        : "Data existing masih terlalu sedikit, review dulu sebelum append besar.",
    },
    {
      key: "scale-check",
      label: "Skala import perlu governance",
      status: hasLargeBase ? "ready" : "warning",
      description: hasLargeBase
        ? "Dengan data existing cukup besar, append perlu dicek konflik studentId, program, dan status."
        : "Skala basis masih kecil, tetap tes 20-50 data dulu sebelum import massal.",
    },
    {
      key: "member-area",
      label: "Member area bootstrap sebaiknya siap",
      status: "ready",
      description:
        "Setelah import siswa, lanjutkan sinkronisasi memberAccess dan memberEntitlements bila perlu.",
    },
  ];
}

function buildWarnings(
  totalCurrentMembers: number,
  sourceFiles: ImportSourceFile[],
): string[] {
  const warnings: string[] = [];

  if (!sourceFiles.some((file) => file.exists)) {
    warnings.push("Belum ada file import yang ditemukan di folder imports/students.");
  }

  if (totalCurrentMembers > 0) {
    warnings.push(
      "Jangan langsung import 2.500 data sekaligus tanpa preview dan tanpa cek kemungkinan studentId bentrok.",
    );
  }

  warnings.push(
    "Sebelum import besar, cek 20-50 data sampel dulu dan validasi hasilnya di /admin/members, /admin/members/access, /admin/members/activation, dan /admin/members/entitlements.",
  );

  warnings.push(
    "Pastikan format field seperti fullName, className, program, durationType, paymentDate, dan initialPaymentStatus konsisten agar mapping tidak berantakan.",
  );

  warnings.push(
    "Setelah import siswa selesai, evaluasi lagi siapa yang hanya basic member, siapa candidate, dan siapa yang harus langsung active.",
  );

  return warnings;
}

export async function GET() {
  try {
    const memberResult = await listMembers();

    const sourceFiles: ImportSourceFile[] = [
      getImportFile("imports/students/osha-4500.xlsx"),
    ];

    const totalCurrentMembers = memberResult.items.length;
    const totalActive = memberResult.items.filter(
      (item) => item.memberStatus === "active",
    ).length;
    const totalInactive = memberResult.items.filter(
      (item) => item.memberStatus === "inactive",
    ).length;
    const totalCandidate = memberResult.items.filter(
      (item) => item.memberStatus === "active_candidate",
    ).length;

    const currentPreview: ImportPreviewItem[] = memberResult.items
      .slice(0, 20)
      .map((item, index) => ({
        index: index + 1,
        studentId: item.studentId,
        fullName: item.fullName,
        className: item.className || "",
        city: item.city || "",
        email: item.email || "",
        phone: item.phone || "",
        program: item.program,
        billingPeriod: item.billingPeriod,
        memberStatus: item.memberStatus,
        initialPaymentStatus: item.initialPaymentStatus || "",
      }));

    const payload: ImportWorkspaceResponse = {
      ok: true,
      summary: {
        totalCurrentMembers,
        totalActive,
        totalInactive,
        totalCandidate,
        recommendedImportMode:
          totalCurrentMembers >= 500
            ? "safe_append"
            : totalCurrentMembers >= 20
              ? "review_first"
              : "bootstrap_first",
        previewSourceCount: sourceFiles.filter((file) => file.exists).length,
      },
      sourceFiles,
      checklist: buildChecklist(totalCurrentMembers, sourceFiles),
      fieldMappingGuide: [
        {
          sourceField: "studentId / OSID",
          targetField: "students.{id}",
          required: true,
          notes: "Harus unik. Jangan sampai bentrok dengan studentId yang sudah ada.",
        },
        {
          sourceField: "fullName / nama",
          targetField: "students.fullName",
          required: true,
          notes: "Nama utama member untuk seluruh panel admin.",
        },
        {
          sourceField: "className / kelas",
          targetField: "students.className",
          required: false,
          notes: "Penting untuk filtering operasional dan kelas.",
        },
        {
          sourceField: "program",
          targetField: "students.program",
          required: true,
          notes: "Gunakan kode konsisten seperti RQA, LITE, TNO, OSHA.",
        },
        {
          sourceField: "durationType",
          targetField: "students.durationType",
          required: false,
          notes: "Akan dipakai untuk normalisasi billingPeriod member.",
        },
        {
          sourceField: "initialPaymentStatus",
          targetField: "students.initialPaymentStatus",
          required: false,
          notes: "Misalnya done/paid/pending. Ini memengaruhi candidate vs active logic.",
        },
        {
          sourceField: "paymentDate",
          targetField: "students.paymentDate",
          required: false,
          notes: "Dipakai untuk audit dan validasi aktivasi.",
        },
        {
          sourceField: "email / phone",
          targetField: "students.email / students.phone",
          required: false,
          notes: "Sangat penting untuk CRM, reminder, dan member identity.",
        },
      ],
      currentPreview,
      commands: {
        previewSheet:
          "node tools/firestore/preview_students_from_sheet.cjs",
        importSheet:
          "node tools/firestore/import_students_from_sheet.cjs",
        bootstrapMemberArea:
          "node tools/firestore/bootstrap_member_area.cjs",
        checkFirestore:
          "node tools/firestore/check_firestore.cjs",
      },
      warnings: buildWarnings(totalCurrentMembers, sourceFiles),
    };

    return NextResponse.json(payload);
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal mengambil data import workspace.",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      action?: "preview" | "check";
    };

    const action = body?.action || "preview";

    if (action === "check" || action === "preview") {
      const memberResult = await listMembers();
      return NextResponse.json({
        ok: true,
        action,
        message:
          action === "check"
            ? "Workspace import sudah siap dicek."
            : "Workspace import siap untuk preview.",
        currentMemberCount: memberResult.items.length,
      });
    }

    return NextResponse.json(
      {
        ok: false,
        message: "Action import belum dikenali.",
      },
      { status: 400 },
    );
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal menjalankan import workspace action.",
      },
      { status: 500 },
    );
  }
}