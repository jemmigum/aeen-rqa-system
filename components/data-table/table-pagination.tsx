"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function TablePagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}) {
  const start = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalItems);

  return (
    <div className="flex flex-col gap-4 rounded-[24px] border border-[var(--border)] bg-white px-4 py-4 shadow-[var(--shadow-card)] lg:flex-row lg:items-center lg:justify-between">
      <div className="text-[14px] leading-6 text-[var(--muted-foreground)]">
        Menampilkan{" "}
        <span className="font-medium text-[var(--foreground)]">{start}</span>–
        <span className="font-medium text-[var(--foreground)]">{end}</span> dari{" "}
        <span className="font-medium text-[var(--foreground)]">{totalItems}</span>{" "}
        data
      </div>

      <div className="flex items-center gap-2.5">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          className="whitespace-nowrap"
        >
          <ChevronLeft className="h-4 w-4" />
          Prev
        </Button>

        <div className="rounded-[14px] bg-[var(--muted)] px-3 py-2 text-[13px] font-medium text-[var(--foreground)]">
          {currentPage} / {Math.max(totalPages, 1)}
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage >= totalPages}
          className="whitespace-nowrap"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}