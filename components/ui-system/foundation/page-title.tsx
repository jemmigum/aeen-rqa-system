"use client";

import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export default function PageTitle({
  title,
  className,
}: {
  title?: string;
  className?: string;
}) {
  const pathname = usePathname();
  const name = pathname?.split("/").filter(Boolean).join(" ");

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-4",
        className
      )}
    >
      <h1 className="text-2xl font-semibold capitalize text-[var(--foreground)]">
        {title ? title : name}
      </h1>
    </div>
  );
}