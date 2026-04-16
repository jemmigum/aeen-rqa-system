"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function SiteBreadcrumb() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  return (
    <div className="mb-4 flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
      <Link href="/dashboard" className="hover:underline">
        Home
      </Link>

      {segments.map((segment, index) => {
        const href = "/" + segments.slice(0, index + 1).join("/");

        return (
          <span key={index} className="flex items-center gap-2">
            <span>/</span>
            {index === segments.length - 1 ? (
              <span className="capitalize text-[var(--foreground)]">
                {segment}
              </span>
            ) : (
              <Link href={href} className="capitalize hover:underline">
                {segment}
              </Link>
            )}
          </span>
        );
      })}
    </div>
  );
}