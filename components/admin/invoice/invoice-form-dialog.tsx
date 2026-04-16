"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import type { InvoiceRecord } from "@/types/invoice";
import type { CreateInvoiceRequest } from "@/types/invoice-form";

type Props = {
  open: boolean;
  mode: "create" | "edit";
  initialInvoice?: InvoiceRecord | null;
  onClose: () => void;
  onSubmit: (values: CreateInvoiceRequest) => Promise<void>;
};

function toInputDate(iso: string | null | undefined) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

export function InvoiceFormDialog({
  open,
  mode,
  initialInvoice,
  onClose,
  onSubmit,
}: Props) {
  const [studentName, setStudentName] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [className, setClassName] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [lineItemLabel, setLineItemLabel] = useState("");
  const [lineItemDescription, setLineItemDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"draft" | "issued">("issued");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;

    if (mode === "edit" && initialInvoice) {
      setStudentName(initialInvoice.studentName || "");
      setGuardianName(initialInvoice.guardianName || "");
      setClassName(initialInvoice.className || "");
      setIssueDate(toInputDate(initialInvoice.issueDate));
      setDueDate(toInputDate(initialInvoice.dueDate));
      setLineItemLabel(initialInvoice.lineItems[0]?.label || "");
      setLineItemDescription(initialInvoice.lineItems[0]?.description || "");
      setAmount(String(initialInvoice.totalAmount || 0));
      setNote(initialInvoice.note || "");
      setStatus(initialInvoice.status === "draft" ? "draft" : "issued");
    } else {
      const today = new Date().toISOString().slice(0, 10);
      setStudentName("");
      setGuardianName("");
      setClassName("");
      setIssueDate(today);
      setDueDate(today);
      setLineItemLabel("");
      setLineItemDescription("");
      setAmount("");
      setNote("");
      setStatus("issued");
    }

    setError("");
  }, [open, mode, initialInvoice]);

  const title = useMemo(
    () => (mode === "create" ? "Buat Invoice" : "Edit Invoice"),
    [mode],
  );

  if (!open) return null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setSubmitting(true);
      setError("");

      const amountNumber = Number(amount);
      if (!studentName.trim()) throw new Error("Nama siswa wajib diisi");
      if (!className.trim()) throw new Error("Nama kelas wajib diisi");
      if (!lineItemLabel.trim()) throw new Error("Item tagihan wajib diisi");
      if (!issueDate) throw new Error("Tanggal terbit wajib diisi");
      if (!dueDate) throw new Error("Tanggal jatuh tempo wajib diisi");
      if (!Number.isFinite(amountNumber) || amountNumber <= 0) {
        throw new Error("Nominal harus lebih dari 0");
      }

      await onSubmit({
        studentName: studentName.trim(),
        guardianName: guardianName.trim() || null,
        className: className.trim(),
        issueDate,
        dueDate,
        lineItemLabel: lineItemLabel.trim(),
        lineItemDescription: lineItemDescription.trim() || null,
        amount: amountNumber,
        note: note.trim() || null,
        status,
      });

      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan invoice");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
      <div className="w-full max-w-2xl rounded-[28px] bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-500">
              Simpan invoice real ke Firestore untuk billing operasional.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
          >
            Tutup
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-sm font-medium text-slate-700">Nama siswa</span>
              <input
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[rgb(37,134,154)]"
              />
            </label>

            <label className="grid gap-2">
              <span className="text-sm font-medium text-slate-700">Nama wali</span>
              <input
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                className="rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[rgb(37,134,154)]"
              />
            </label>

            <label className="grid gap-2">
              <span className="text-sm font-medium text-slate-700">Nama kelas</span>
              <input
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[rgb(37,134,154)]"
              />
            </label>

            <label className="grid gap-2">
              <span className="text-sm font-medium text-slate-700">Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "draft" | "issued")}
                className="rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[rgb(37,134,154)]"
              >
                <option value="issued">Issued</option>
                <option value="draft">Draft</option>
              </select>
            </label>

            <label className="grid gap-2">
              <span className="text-sm font-medium text-slate-700">Tanggal terbit</span>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[rgb(37,134,154)]"
              />
            </label>

            <label className="grid gap-2">
              <span className="text-sm font-medium text-slate-700">Jatuh tempo</span>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[rgb(37,134,154)]"
              />
            </label>

            <label className="grid gap-2 md:col-span-2">
              <span className="text-sm font-medium text-slate-700">Item tagihan</span>
              <input
                value={lineItemLabel}
                onChange={(e) => setLineItemLabel(e.target.value)}
                className="rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[rgb(37,134,154)]"
              />
            </label>

            <label className="grid gap-2 md:col-span-2">
              <span className="text-sm font-medium text-slate-700">Deskripsi item</span>
              <input
                value={lineItemDescription}
                onChange={(e) => setLineItemDescription(e.target.value)}
                className="rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[rgb(37,134,154)]"
              />
            </label>

            <label className="grid gap-2">
              <span className="text-sm font-medium text-slate-700">Nominal</span>
              <input
                type="number"
                min={0}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[rgb(37,134,154)]"
              />
            </label>

            <label className="grid gap-2 md:col-span-2">
              <span className="text-sm font-medium text-slate-700">Catatan</span>
              <textarea
                rows={4}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-[rgb(37,134,154)]"
              />
            </label>
          </div>

          {error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-2xl bg-[rgb(37,134,154)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {mode === "create" ? "Simpan Invoice" : "Update Invoice"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}