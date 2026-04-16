import { CheckCircle2, Clock3, AlertTriangle, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

type ActivityTimelineItem = {
  title: string;
  time: string;
  description: string;
  tone?: "default" | "success" | "warning" | "danger";
};

function toneStyles(tone: NonNullable<ActivityTimelineItem["tone"]>) {
  if (tone === "success") {
    return {
      dot: "bg-emerald-500",
      ring: "bg-emerald-50 text-emerald-700",
      icon: <CheckCircle2 className="h-4 w-4" />,
    };
  }

  if (tone === "warning") {
    return {
      dot: "bg-amber-500",
      ring: "bg-amber-50 text-amber-700",
      icon: <AlertTriangle className="h-4 w-4" />,
    };
  }

  if (tone === "danger") {
    return {
      dot: "bg-red-500",
      ring: "bg-red-50 text-red-700",
      icon: <AlertTriangle className="h-4 w-4" />,
    };
  }

  return {
    dot: "bg-[var(--brand-primary-strong)]",
    ring: "bg-[rgba(37,134,154,0.08)] text-[var(--brand-primary-strong)]",
    icon: <Sparkles className="h-4 w-4" />,
  };
}

export function ActivityTimeline({
  title,
  items,
}: {
  title: string;
  items: ActivityTimelineItem[];
}) {
  return (
    <div className="rounded-[26px] border border-[var(--border)] bg-white/95 p-5 shadow-[0_18px_50px_rgba(15,23,42,0.06)] backdrop-blur-xl">
      <div className="mb-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--brand-primary)]">
          Session Flow
        </p>
        <h3 className="mt-1 text-[18px] font-semibold tracking-tight text-[var(--foreground)]">
          {title}
        </h3>
      </div>

      <div className="space-y-4">
        {items.map((item, index) => {
          const tone = toneStyles(item.tone ?? "default");
          const last = index === items.length - 1;

          return (
            <div key={`${item.title}-${index}`} className="relative flex gap-3">
              <div className="relative flex w-10 shrink-0 justify-center">
                <div
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-2xl",
                    tone.ring,
                  )}
                >
                  {tone.icon}
                </div>

                {!last ? (
                  <div className="absolute top-11 h-[calc(100%-1.5rem)] w-px bg-[var(--border)]" />
                ) : null}
              </div>

              <div className="min-w-0 flex-1 rounded-[20px] border border-[var(--border)] bg-[var(--muted-2)] px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-[var(--foreground)]">{item.title}</p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-[var(--muted-foreground)]">
                    <Clock3 className="h-3.5 w-3.5" />
                    {item.time}
                  </span>
                </div>
                <p className="mt-1.5 text-[13px] leading-6 text-[var(--muted-foreground)]">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}

        {items.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-[var(--border)] bg-[var(--muted-2)] p-4 text-sm text-[var(--muted-foreground)]">
            Belum ada alur aktivitas.
          </div>
        ) : null}
      </div>
    </div>
  );
}