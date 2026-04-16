import { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SideDrawer({
  open = true,
  title,
  description,
  children,
  onClose,
}: {
  open?: boolean;
  title: string;
  description?: string;
  children: ReactNode;
  onClose?: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[rgba(15,23,42,0.28)]">
      <div className="h-full w-full max-w-xl border-l border-[var(--border)] bg-white shadow-[0_24px_70px_rgba(15,23,42,0.18)]">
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

        <div className="h-[calc(100%-96px)] overflow-y-auto px-6 py-5">
          {children}
        </div>
      </div>
    </div>
  );
}