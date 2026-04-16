import { Loader2 } from "lucide-react";

export function LoadingState({
  title = "Memuat data...",
  description,
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="rounded-[26px] border border-[var(--border)] bg-white/95 p-8 text-center shadow-[0_18px_50px_rgba(15,23,42,0.06)] backdrop-blur-xl">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[rgba(37,134,154,0.08)] text-[var(--brand-primary-strong)]">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>

      <h3 className="mt-4 text-[18px] font-semibold tracking-tight text-[var(--foreground)]">
        {title}
      </h3>

      {description ? (
        <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-[var(--muted-foreground)]">
          {description}
        </p>
      ) : null}
    </div>
  );
}

export default LoadingState;