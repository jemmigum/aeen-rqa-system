import {
  BellRing,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  Dot,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type NotificationTone = "default" | "success" | "warning" | "danger";

export type NotificationListItem = {
  title: string;
  description: string;
  meta?: string;
  time?: string;
  isUnread?: boolean;
  tone?: NotificationTone;
};

function toneClasses(tone: NotificationTone) {
  if (tone === "success") {
    return {
      wrap: "bg-emerald-50 border-emerald-200",
      icon: "text-emerald-600 bg-white",
      Icon: CheckCircle2,
    };
  }

  if (tone === "warning") {
    return {
      wrap: "bg-amber-50 border-amber-200",
      icon: "text-amber-600 bg-white",
      Icon: Clock3,
    };
  }

  if (tone === "danger") {
    return {
      wrap: "bg-red-50 border-red-200",
      icon: "text-red-600 bg-white",
      Icon: AlertTriangle,
    };
  }

  return {
    wrap: "bg-[var(--muted-2)] border-[var(--border)]",
    icon: "text-[var(--brand-primary-strong)] bg-white",
    Icon: BellRing,
  };
}

export function NotificationList({
  title,
  description,
  items,
}: {
  title: string;
  description?: string;
  items: NotificationListItem[];
}) {
  return (
    <div className="rounded-[26px] border border-[var(--border)] bg-white shadow-[var(--shadow-card)]">
      <div className="border-b border-[var(--border)] px-5 py-4.5">
        <p className="text-[18px] font-semibold tracking-tight text-[var(--foreground)]">
          {title}
        </p>
        {description ? (
          <p className="mt-1 text-[14px] leading-6 text-[var(--muted-foreground)]">
            {description}
          </p>
        ) : null}
      </div>

      <div className="space-y-3 px-5 py-5">
        {items.map((item, index) => {
          const tone = toneClasses(item.tone ?? "default");
          const Icon = tone.Icon;
          const footerText = item.meta || item.time;

          return (
            <div
              key={`${item.title}-${index}`}
              className={cn("rounded-[22px] border p-4", tone.wrap)}
            >
              <div className="flex items-start gap-3">
                <div
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-[0_8px_18px_rgba(15,23,42,0.04)]",
                    tone.icon
                  )}
                >
                  <Icon className="h-4.5 w-4.5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-[var(--foreground)]">
                      {item.title}
                    </p>

                    {item.isUnread ? (
                      <span className="inline-flex items-center rounded-full bg-[var(--brand-primary-soft)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                        <Dot className="-ml-1 h-4 w-4" />
                        Baru
                      </span>
                    ) : null}
                  </div>

                  <p className="mt-1 text-[14px] leading-6 text-[var(--muted-foreground)]">
                    {item.description}
                  </p>

                  {footerText ? (
                    <p className="mt-2 text-[12px] font-medium text-[var(--muted-foreground)]">
                      {footerText}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}