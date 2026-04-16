import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type ReminderItem = {
  id: string;
  title: string;
  audience: string;
  channel: string;
  schedule: string;
  status: "Scheduled" | "Sent" | "Need Review";
};

export function ReminderCenter({
  title,
  description,
  items,
}: {
  title: string;
  description?: string;
  items: ReminderItem[];
}) {
  const statusVariant = (status: ReminderItem["status"]) => {
    if (status === "Sent") return "success";
    if (status === "Need Review") return "warning";
    return "info";
  };

  return (
    <div className="rounded-[26px] border border-[var(--border)] bg-white p-4.5 shadow-[var(--shadow-card)] sm:p-5">
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h3 className="text-[18px] font-semibold tracking-tight text-[var(--foreground)]">
            {title}
          </h3>
          {description ? (
            <p className="mt-1.5 text-[14px] leading-6 text-[var(--muted-foreground)]">
              {description}
            </p>
          ) : null}
        </div>

        <Button className="whitespace-nowrap">+ Buat Reminder</Button>
      </div>

      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="rounded-[22px] border border-[var(--border)] bg-[var(--muted-2)] p-4"
          >
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0">
                <p className="font-medium text-[var(--foreground)]">{item.title}</p>
                <p className="mt-1.5 text-[14px] leading-6 text-[var(--muted-foreground)]">
                  {item.audience} • {item.channel}
                </p>
                <p className="mt-1 text-[13px] text-[var(--muted-foreground)]">
                  {item.schedule}
                </p>
              </div>

              <Badge variant={statusVariant(item.status)}>{item.status}</Badge>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}