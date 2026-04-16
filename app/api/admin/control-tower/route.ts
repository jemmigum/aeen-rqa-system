import { NextResponse } from "next/server";
import { listMembers } from "@/lib/modules/members/member-repository";

type ProgramDistributionItem = {
  program: string;
  total: number;
};

type BillingDistributionItem = {
  billingPeriod: string;
  total: number;
};

type MemberStatusDistributionItem = {
  status: string;
  total: number;
};

type ControlTowerResponse = {
  ok: boolean;
  snapshotAt: string;
  overview: {
    totalMembers: number;
    totalActive: number;
    totalInactive: number;
    totalCandidate: number;
    totalAffiliateEligible: number;
    totalAffiliateActive: number;
    totalWithFreeEbook: number;
    totalWithHeatmapAccess: number;
    totalWithEcourseAccess: number;
    totalWithWebinarAccess: number;
  };
  health: {
    activeRate: number;
    inactiveRate: number;
    candidateRate: number;
    affiliateEligibleRate: number;
    heatmapAccessRate: number;
    ecourseAccessRate: number;
    webinarAccessRate: number;
  };
  distributions: {
    byProgram: ProgramDistributionItem[];
    byBillingPeriod: BillingDistributionItem[];
    byMemberStatus: MemberStatusDistributionItem[];
  };
  watchlists: {
    activationCandidates: Array<{
      studentId: string;
      fullName: string;
      program: string;
      className: string;
      initialPaymentStatus: string;
      billingStatus: string;
      billingPeriod: string;
    }>;
    inactiveButAffiliateReady: Array<{
      studentId: string;
      fullName: string;
      program: string;
      className: string;
      affiliateStatus: string;
    }>;
    activeWithoutHeatmap: Array<{
      studentId: string;
      fullName: string;
      program: string;
      className: string;
    }>;
    activeWithoutEcourse: Array<{
      studentId: string;
      fullName: string;
      program: string;
      className: string;
    }>;
    unpaidOrUnknownBilling: Array<{
      studentId: string;
      fullName: string;
      program: string;
      className: string;
      billingStatus: string;
      nextDueDate: string;
    }>;
  };
};

function toPercent(value: number, total: number) {
  if (!total) return 0;
  return Number(((value / total) * 100).toFixed(1));
}

export async function GET() {
  try {
    const result = await listMembers();
    const items = result.items;

    const totalMembers = items.length;
    const totalActive = items.filter((item) => item.memberStatus === "active").length;
    const totalInactive = items.filter((item) => item.memberStatus === "inactive").length;
    const totalCandidate = items.filter(
      (item) => item.memberStatus === "active_candidate",
    ).length;
    const totalAffiliateEligible = items.filter((item) => item.affiliateAccess).length;
    const totalAffiliateActive = items.filter(
      (item) => item.affiliateStatus === "active",
    ).length;
    const totalWithFreeEbook = items.filter((item) => item.ebookFree).length;
    const totalWithHeatmapAccess = items.filter((item) => item.heatmapAccess).length;
    const totalWithEcourseAccess = items.filter((item) => item.ecourseAccess).length;
    const totalWithWebinarAccess = items.filter(
      (item) => item.webinarRecordingAccess,
    ).length;

    const programMap = new Map<string, number>();
    const billingMap = new Map<string, number>();
    const statusMap = new Map<string, number>();

    for (const item of items) {
      programMap.set(item.program, (programMap.get(item.program) || 0) + 1);
      billingMap.set(item.billingPeriod, (billingMap.get(item.billingPeriod) || 0) + 1);
      statusMap.set(item.memberStatus, (statusMap.get(item.memberStatus) || 0) + 1);
    }

    const byProgram = Array.from(programMap.entries())
      .map(([program, total]) => ({ program, total }))
      .sort((a, b) => b.total - a.total);

    const byBillingPeriod = Array.from(billingMap.entries())
      .map(([billingPeriod, total]) => ({ billingPeriod, total }))
      .sort((a, b) => b.total - a.total);

    const byMemberStatus = Array.from(statusMap.entries())
      .map(([status, total]) => ({ status, total }))
      .sort((a, b) => b.total - a.total);

    const activationCandidates = items
      .filter((item) => item.memberStatus === "active_candidate")
      .slice(0, 20)
      .map((item) => ({
        studentId: item.studentId,
        fullName: item.fullName,
        program: item.program,
        className: item.className,
        initialPaymentStatus: item.initialPaymentStatus,
        billingStatus: item.billingStatus,
        billingPeriod: item.billingPeriod,
      }));

    const inactiveButAffiliateReady = items
      .filter(
        (item) => item.memberStatus === "inactive" && item.affiliateAccess,
      )
      .slice(0, 20)
      .map((item) => ({
        studentId: item.studentId,
        fullName: item.fullName,
        program: item.program,
        className: item.className,
        affiliateStatus: item.affiliateStatus,
      }));

    const activeWithoutHeatmap = items
      .filter((item) => item.memberStatus === "active" && !item.heatmapAccess)
      .slice(0, 20)
      .map((item) => ({
        studentId: item.studentId,
        fullName: item.fullName,
        program: item.program,
        className: item.className,
      }));

    const activeWithoutEcourse = items
      .filter((item) => item.memberStatus === "active" && !item.ecourseAccess)
      .slice(0, 20)
      .map((item) => ({
        studentId: item.studentId,
        fullName: item.fullName,
        program: item.program,
        className: item.className,
      }));

    const unpaidOrUnknownBilling = items
      .filter((item) => {
        const value = (item.billingStatus || "").trim().toLowerCase();

        return (
          !value ||
          value === "unpaid" ||
          value === "pending" ||
          value === "overdue" ||
          value === "unknown"
        );
      })
      .slice(0, 20)
      .map((item) => ({
        studentId: item.studentId,
        fullName: item.fullName,
        program: item.program,
        className: item.className,
        billingStatus: item.billingStatus || "-",
        nextDueDate: item.nextDueDate || "-",
      }));

    const payload: ControlTowerResponse = {
      ok: true,
      snapshotAt: new Date().toISOString(),
      overview: {
        totalMembers,
        totalActive,
        totalInactive,
        totalCandidate,
        totalAffiliateEligible,
        totalAffiliateActive,
        totalWithFreeEbook,
        totalWithHeatmapAccess,
        totalWithEcourseAccess,
        totalWithWebinarAccess,
      },
      health: {
        activeRate: toPercent(totalActive, totalMembers),
        inactiveRate: toPercent(totalInactive, totalMembers),
        candidateRate: toPercent(totalCandidate, totalMembers),
        affiliateEligibleRate: toPercent(totalAffiliateEligible, totalMembers),
        heatmapAccessRate: toPercent(totalWithHeatmapAccess, totalMembers),
        ecourseAccessRate: toPercent(totalWithEcourseAccess, totalMembers),
        webinarAccessRate: toPercent(totalWithWebinarAccess, totalMembers),
      },
      distributions: {
        byProgram,
        byBillingPeriod,
        byMemberStatus,
      },
      watchlists: {
        activationCandidates,
        inactiveButAffiliateReady,
        activeWithoutHeatmap,
        activeWithoutEcourse,
        unpaidOrUnknownBilling,
      },
    };

    return NextResponse.json(payload);
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal mengambil data control tower.",
      },
      { status: 500 },
    );
  }
}