"use client";

import { UploadCloud } from "lucide-react";

export function UploadDropzone({
  label,
  description,
}: {
  label: string;
  description?: string;
}) {
  return (
    <div>
      <label className="mb-3 block text-sm font-medium text-[var(--foreground)]">
        {label}
      </label>

      <div className="rounded-[24px] border border-dashed border-[var(--border-strong)] bg-white px-6 py-10 text-center transition-all hover:bg-[var(--muted-2)]">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[20px] bg-[var(--brand-primary-soft)] text-[var(--brand-primary-strong)]">
          <UploadCloud className="h-6 w-6" />
        </div>

        <p className="text-sm font-medium text-[var(--foreground)]">
          Upload file atau drag & drop di sini
        </p>
        <p className="mt-2 text-xs leading-5 text-[var(--muted-foreground)]">
          {description ?? "Mendukung PDF, JPG, PNG, atau dokumen pendukung lainnya."}
        </p>
      </div>
    </div>
  );
}