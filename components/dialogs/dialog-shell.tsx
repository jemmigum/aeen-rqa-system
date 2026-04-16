import { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DialogShell({
  open = true,
  title,
  description,
  children,
  onClose,
  footer,
}: {
  open?: boolean;
  title: string;
  description?: string;
  children: ReactNode;
  onClose?: () => void;
  footer?: ReactNode;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(15,23,42,0.35)] p-4">
      <div className="w-full max-w-2xl rounded-[32px] border border-[var(--border)] bg-white shadow-[0_24px_70px_rgba(15,23,42,0.2)]">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-6 py-5">
          <div>
            <h3 className="text-xl font-semibold tracking-tight text-[var(--foreground)]">
              {title}
            </h3>
            {description ? (
              <p className="mt-2 text-sm leading-6 text-[var(--muted-foreground)]">
                {description}
              </p>
            ) : null}
          </div>

          <Button variant="secondary" className="h-10 min-w-[40px] px-0" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="px-6 py-5">{children}</div>

        {footer ? (
          <div className="flex flex-wrap justify-end gap-3 border-t border-[var(--border)] px-6 py-5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}