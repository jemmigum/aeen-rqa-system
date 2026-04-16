import type {
  GrowthAffiliateListResponse,
  GrowthAffiliateMutationResponse,
  GrowthOverviewResponse,
  GrowthReferralListResponse,
  GrowthReferralMutationResponse,
  GrowthUpsellListResponse,
  StudentGrowthOverviewResponse,
} from "@/types/growth";

async function parseJson<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as T & {
    ok?: boolean;
    message?: string;
    error?: string;
  };

  if (
    !response.ok ||
    (typeof payload === "object" && payload && payload.ok === false)
  ) {
    const message =
      (payload as { error?: string }).error ||
      (payload as { message?: string }).message ||
      "Request gagal diproses";
    throw new Error(message);
  }

  return payload as T;
}

export async function getGrowthOverviewApi() {
  const response = await fetch("/api/growth", {
    method: "GET",
    cache: "no-store",
  });

  return parseJson<GrowthOverviewResponse>(response);
}

export async function getGrowthReferralsApi() {
  const response = await fetch("/api/growth/referrals", {
    method: "GET",
    cache: "no-store",
  });

  return parseJson<GrowthReferralListResponse>(response);
}

export async function createGrowthReferralApi(payload: {
  studentId?: string;
  parentName: string;
  referredName: string;
  referredPhone?: string;
  referredProgramInterest?: string;
  notes?: string;
}) {
  const response = await fetch("/api/growth/referrals/create", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  return parseJson<GrowthReferralMutationResponse>(response);
}

export async function getGrowthAffiliateApi() {
  const response = await fetch("/api/growth/affiliate", {
    method: "GET",
    cache: "no-store",
  });

  return parseJson<GrowthAffiliateListResponse>(response);
}

export async function createGrowthAffiliateApi(payload: {
  affiliateName: string;
  affiliateCode: string;
  leadName: string;
  leadPhone?: string;
  productType: "rqa" | "ecourse" | "webinar";
  commissionAmount?: number;
}) {
  const response = await fetch("/api/growth/affiliate/create", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  return parseJson<GrowthAffiliateMutationResponse>(response);
}

export async function getGrowthUpsellsApi() {
  const response = await fetch("/api/growth/upsells", {
    method: "GET",
    cache: "no-store",
  });

  return parseJson<GrowthUpsellListResponse>(response);
}

export async function getStudentGrowthOverviewApi(studentId: string) {
  const response = await fetch(`/api/students/${studentId}/growth`, {
    method: "GET",
    cache: "no-store",
  });

  return parseJson<StudentGrowthOverviewResponse>(response);
}