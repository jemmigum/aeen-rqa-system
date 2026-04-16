import type { ClassOperationalSnapshot, ClassRecord } from "@/types/class";
import type { InvoiceOperationalSnapshot, InvoiceRecord } from "@/types/invoice";
import type { ReminderQueueItem } from "@/types/reminder";
import type { TeacherReportingStat } from "@/types/session-report";
import type { StudentOperationalSnapshot, StudentRecord } from "@/types/student";
import type { StudentDetailBundle } from "@/types/student-history";

export type ApiErrorPayload = {
  ok: false;
  message: string;
  error?: string;
};

export type StudentsApiPayload = {
  ok: true;
  total: number;
  source: string;
  students: StudentRecord[];
  operational: StudentOperationalSnapshot[];
};

export type StudentDetailApiPayload = {
  ok: true;
  source: string;
  data: StudentDetailBundle;
};

export type ClassesApiPayload = {
  ok: true;
  total: number;
  source: string;
  classes: ClassRecord[];
  operational: ClassOperationalSnapshot[];
};

export type InvoicesApiPayload = {
  ok: true;
  total: number;
  source: string;
  invoices: InvoiceRecord[];
  operational: InvoiceOperationalSnapshot[];
};

export type TeacherReportingApiPayload = {
  ok: true;
  total: number;
  source: string;
  items: TeacherReportingStat[];
};

export type RemindersApiPayload = {
  ok: true;
  total: number;
  source: string;
  items: ReminderQueueItem[];
  summary?: {
    queued: number;
    sent: number;
    failed: number;
    cancelled: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
};

export type ClassHealthRebuildPayload = {
  ok: true;
  message: string;
  mode: "mock" | "firestore";
  count: number;
  items: ClassOperationalSnapshot[];
};

export type InvoiceRecheckPayload = {
  ok: true;
  mode?: "mock" | "firestore";
  message: string;
  summary: {
    total: number;
    paid: number;
    upcoming: number;
    overdue: number;
    critical: number;
  };
  items: InvoiceOperationalSnapshot[];
};

export type ReminderRunPayload = {
  ok: true;
  message: string;
  mode: "mock" | "firestore";
  rebuilt: {
    total: number;
  };
  processed: {
    totalQueuedBeforeRun: number;
    sent: number;
    failed: number;
    cancelled: number;
    remainingQueued: number;
  };
  summary: {
    total: number;
    queued: number;
    sent: number;
    failed: number;
    cancelled: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  items: ReminderQueueItem[];
};