"use client";

import { AlertTriangle, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ErrorState({
  title = "Terjadi kesalahan",
  description,
  actionLabel = "Coba lagi",
  onAction,
}: {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-[26px] border border-red-100 bg-white/95 p-8 text-center shadow-[0_18px_50px_rgba(15,23,42,0.06)] backdrop-blur-xl">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
        <AlertTriangle className="h-6 w-6" />
      </div>

      <h3 className="mt-4 text-[18px] font-semibold tracking-tight text-[var(--foreground)]">
        {title}
      </h3>

      {description ? (
        <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-[var(--muted-foreground)]">
          {description}
        </p>
      ) : null}

      {onAction ? (
        <div className="mt-5">
          <Button variant="secondary" onClick={onAction}>
            <RefreshCcw className="h-4 w-4" />
            {actionLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export default ErrorState;