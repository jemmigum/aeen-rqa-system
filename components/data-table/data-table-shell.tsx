import { ReactNode } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";

export function DataTableShell({
  title,
  description,
  children,
  primaryAction,
}: {
  title: string;
  description: string;
  children: ReactNode;
  primaryAction?: ReactNode;
}) {
  return (
    <PremiumCard>
      <PremiumCardHeader
        eyebrow="Data Table"
        title={title}
        description={description}
        action={primaryAction}
      />
      <PremiumCardBody>
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
            <Input
              className="h-10 pl-11 text-[14px]"
              placeholder="Cari data..."
            />
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button variant="secondary" className="min-w-[96px]">
              <SlidersHorizontal className="h-4 w-4" />
              Filter
            </Button>
            <Button variant="secondary" className="min-w-[96px]">
              Export
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">{children}</div>
      </PremiumCardBody>
    </PremiumCard>
  );
}