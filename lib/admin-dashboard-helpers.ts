import type { ReportingAlertItem } from "@/types/session-monitoring";
import { invoices } from "@/lib/mock/data";

export function getInvoicePreviewStatus(invoice: (typeof invoices)[number]) {
  if (invoice.outstandingAmount <= 0) return "Paid";
  if (invoice.status === "overdue") return "Overdue";
  if (invoice.paidAmount > 0 && invoice.outstandingAmount > 0) return "Partial";
  return "Upcoming";
}

export function getInvoiceProgram(invoice: (typeof invoices)[number]) {
  return typeof invoice.metadata?.program === "string"
    ? invoice.metadata.program
    : invoice.className || "-";
}

export function getAlertToneClass(severity: ReportingAlertItem["severity"]) {
  if (severity === "danger") {
    return "border-red-200 bg-[linear-gradient(135deg,rgba(254,226,226,0.92),rgba(255,255,255,0.96))]";
  }

  if (severity === "warning") {
    return "border-amber-200 bg-[linear-gradient(135deg,rgba(254,243,199,0.96),rgba(255,255,255,0.96))]";
  }

  return "border-sky-200 bg-[linear-gradient(135deg,rgba(224,242,254,0.96),rgba(255,255,255,0.96))]";
}