import Link from "next/link";
import type { ReactNode } from "react";

export function SettingsNavCard({
  href,
  title,
  description,
  icon,
}: {
  href: string;
  title: string;
  description: string;
  icon?: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="rounded-[20px] border border-[var(--border)] bg-white p-4 transition-all hover:border-[rgba(37,134,154,0.22)] hover:bg-[var(--muted)]"
    >
      <div className="flex items-start gap-3">
        {icon ? (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-[var(--brand-primary-soft)] text-[var(--brand-primary-strong)]">
            {icon}
          </div>
        ) : null}

        <div className="min-w-0">
          <p className="font-medium text-[var(--foreground)]">{title}</p>
          <p className="mt-1.5 text-[13px] leading-6 text-[var(--muted-foreground)]">
            {description}
          </p>
        </div>
      </div>
    </Link>
  );
}