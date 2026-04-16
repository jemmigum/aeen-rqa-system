import { ReactNode } from "react";
import { Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: ReactNode;
}) {
  return (
    <div className="rounded-[28px] border border-dashed border-[var(--border-strong)] bg-white px-6 py-10 text-center shadow-[var(--shadow-soft)]">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[20px] bg-[var(--brand-primary-soft)] text-[var(--brand-primary-strong)]">
        {icon ?? <Inbox className="h-6 w-6" />}
      </div>

      <h3 className="text-xl font-semibold tracking-tight text-[var(--foreground)]">
        {title}
      </h3>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-[var(--muted-foreground)]">
        {description}
      </p>

      {actionLabel ? (
        <div className="mt-5">
          <Button onClick={onAction}>{actionLabel}</Button>
        </div>
      ) : null}
    </div>
  );
}