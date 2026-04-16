type ReminderTimelineItem = {
  step: string;
  title: string;
  description: string;
};

export function ReminderTimeline({
  title,
  description,
  items,
}: {
  title: string;
  description?: string;
  items: ReminderTimelineItem[];
}) {
  return (
    <div className="rounded-[26px] border border-[var(--border)] bg-white p-4.5 shadow-[var(--shadow-card)] sm:p-5">
      <div className="mb-4">
        <h3 className="text-[18px] font-semibold tracking-tight text-[var(--foreground)]">
          {title}
        </h3>
        {description ? (
          <p className="mt-1.5 text-[14px] leading-6 text-[var(--muted-foreground)]">
            {description}
          </p>
        ) : null}
      </div>

      <div className="space-y-4">
        {items.map((item, index) => (
          <div key={`${item.step}-${item.title}`} className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--brand-primary)] text-[11px] font-semibold text-white">
                {index + 1}
              </div>
              {index !== items.length - 1 ? (
                <div className="mt-2 h-full min-h-[42px] w-px bg-[var(--border)]" />
              ) : null}
            </div>

            <div className="pb-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
                {item.step}
              </p>
              <p className="mt-1 font-medium text-[var(--foreground)]">{item.title}</p>
              <p className="mt-1.5 text-[14px] leading-6 text-[var(--muted-foreground)]">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}