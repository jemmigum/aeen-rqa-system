import type {
  CreateHonorRequestPayload,
  HonorDashboardResponse,
  HonorRequestMutationResponse,
  TeacherHonorDetailResponse,
} from "@/types/honor";
import type { HonorConfig, HonorPayoutRecord } from "@/types/honor-config";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

export async function fetchHonorDashboard(params?: {
  tenantId?: string;
}): Promise<HonorDashboardResponse> {
  const tenantId = params?.tenantId ?? DEFAULT_TENANT_ID;

  const response = await fetch(`/api/honor?tenantId=${tenantId}`, {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Gagal mengambil dashboard honor");
  }

  return response.json();
}

export async function fetchTeacherHonorDetail(params: {
  teacherId: string;
  tenantId?: string;
}): Promise<TeacherHonorDetailResponse> {
  const tenantId = params.tenantId ?? DEFAULT_TENANT_ID;

  const response = await fetch(
    `/api/honor/${params.teacherId}?tenantId=${tenantId}`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error("Gagal mengambil detail honor guru");
  }

  return response.json();
}

export async function createHonorRequestApi(
  payload: CreateHonorRequestPayload,
): Promise<HonorRequestMutationResponse> {
  const tenantId = payload.tenantId ?? DEFAULT_TENANT_ID;

  const response = await fetch(
    `/api/honor/requests/create?tenantId=${tenantId}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...payload,
        tenantId,
      }),
    },
  );

  if (!response.ok) {
    const json = await response.json().catch(() => null);
    throw new Error(json?.message || "Gagal membuat request honor");
  }

  return response.json();
}

export async function approveHonorRequestApi(params: {
  requestId: string;
  tenantId?: string;
  adminNote?: string;
}): Promise<HonorRequestMutationResponse> {
  const tenantId = params.tenantId ?? DEFAULT_TENANT_ID;

  const response = await fetch(
    `/api/honor/requests/${params.requestId}/approve?tenantId=${tenantId}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tenantId,
        adminNote: params.adminNote,
      }),
    },
  );

  if (!response.ok) {
    const json = await response.json().catch(() => null);
    throw new Error(json?.message || "Gagal approve request honor");
  }

  return response.json();
}

export async function rejectHonorRequestApi(params: {
  requestId: string;
  tenantId?: string;
  adminNote?: string;
}): Promise<HonorRequestMutationResponse> {
  const tenantId = params.tenantId ?? DEFAULT_TENANT_ID;

  const response = await fetch(
    `/api/honor/requests/${params.requestId}/reject?tenantId=${tenantId}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tenantId,
        adminNote: params.adminNote,
      }),
    },
  );

  if (!response.ok) {
    const json = await response.json().catch(() => null);
    throw new Error(json?.message || "Gagal reject request honor");
  }

  return response.json();
}

export async function markHonorRequestPaidApi(params: {
  requestId: string;
  tenantId?: string;
  adminNote?: string;
}): Promise<HonorRequestMutationResponse> {
  const tenantId = params.tenantId ?? DEFAULT_TENANT_ID;

  const response = await fetch(
    `/api/honor/requests/${params.requestId}/mark-paid?tenantId=${tenantId}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tenantId,
        adminNote: params.adminNote,
      }),
    },
  );

  if (!response.ok) {
    const json = await response.json().catch(() => null);
    throw new Error(json?.message || "Gagal mark paid honor");
  }

  return response.json();
}

export async function fetchHonorConfig(params?: {
  tenantId?: string;
}): Promise<HonorConfig> {
  const tenantId = params?.tenantId ?? DEFAULT_TENANT_ID;

  const response = await fetch(`/api/honor/settings?tenantId=${tenantId}`, {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Gagal mengambil honor config");
  }

  return response.json();
}

export async function updateHonorConfig(params: {
  tenantId?: string;
  unitRate: number;
  payoutNotes?: string | null;
}): Promise<HonorConfig> {
  const tenantId = params.tenantId ?? DEFAULT_TENANT_ID;

  const response = await fetch(`/api/honor/settings?tenantId=${tenantId}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      tenantId,
      unitRate: params.unitRate,
      payoutNotes: params.payoutNotes ?? null,
    }),
  });

  if (!response.ok) {
    const json = await response.json().catch(() => null);
    throw new Error(json?.message || "Gagal update honor config");
  }

  return response.json();
}

export async function fetchHonorPayouts(params?: {
  tenantId?: string;
}): Promise<HonorPayoutRecord[]> {
  const tenantId = params?.tenantId ?? DEFAULT_TENANT_ID;

  const response = await fetch(
    `/api/honor/settings?tenantId=${tenantId}&includePayouts=1`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error("Gagal mengambil honor payouts");
  }

  const json = await response.json();
  return Array.isArray(json.payouts) ? json.payouts : [];
}