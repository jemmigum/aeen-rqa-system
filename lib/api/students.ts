import { fetchJson } from "@/lib/api/http";
import type { StudentDetailApiPayload, StudentsApiPayload } from "@/types/api";

export type StudentsApiQuery = {
  page?: number;
  pageSize?: number;
  search?: string;
  risk?: "all" | "safe" | "attention" | "critical";
  billing?: "all" | "unpaid" | "active" | "expiring" | "expired";
  sortKey?: "fullName" | "program" | "billingStatus" | "riskScore";
  sortDirection?: "asc" | "desc";
};

function buildStudentsQuery(params: StudentsApiQuery) {
  const query = new URLSearchParams();

  if (params.page) query.set("page", String(params.page));
  if (params.pageSize) query.set("pageSize", String(params.pageSize));
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.risk && params.risk !== "all") query.set("risk", params.risk);
  if (params.billing && params.billing !== "all") query.set("billing", params.billing);
  if (params.sortKey) query.set("sortKey", params.sortKey);
  if (params.sortDirection) query.set("sortDirection", params.sortDirection);

  const text = query.toString();
  return text ? `?${text}` : "";
}

export async function getStudentsApi(params: StudentsApiQuery = {}) {
  return fetchJson<StudentsApiPayload>(`/api/students${buildStudentsQuery(params)}`);
}

export async function getStudentDetailApi(studentId: string) {
  return fetchJson<StudentDetailApiPayload>(`/api/students/${studentId}`);
}