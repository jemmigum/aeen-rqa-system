"use client";

import Link from "next/link";
import { MoreHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

export type RowActionItem = {
  label: string;
  href?: string;
  onClick?: () => void;
  tone?: "default" | "danger";
};

export function RowActions({
  label,
  actions,
}: {
  label?: string;
  actions: RowActionItem[];
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          size="icon"
          variant="secondary"
          aria-label={label || "Aksi"}
          title={label || "Aksi"}
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-[210px] rounded-[18px] border border-[var(--border)] bg-white p-2 shadow-[0_20px_50px_rgba(15,23,42,0.12)]"
      >
        {actions.map((action, index) => {
          const itemClass =
            action.tone === "danger"
              ? "text-red-600 focus:bg-red-50"
              : "text-[var(--foreground)] focus:bg-[var(--muted)]";

          const content = action.href ? (
            <Link href={action.href} className="block w-full">
              {action.label}
            </Link>
          ) : (
            action.label
          );

          return (
            <DropdownMenuItem
              key={`${action.label}-${index}`}
              asChild={Boolean(action.href)}
              onClick={action.href ? undefined : action.onClick}
              className={`cursor-pointer rounded-[12px] px-3 py-2.5 text-[14px] font-medium transition-colors ${itemClass}`}
            >
              {content}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}