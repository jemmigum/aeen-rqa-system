type ScheduleSlot = {
  day: string;
  time: string;
  title: string;
  subtitle?: string;
  tone?: "default" | "warning" | "danger" | "success";
};

const toneClassMap: Record<NonNullable<ScheduleSlot["tone"]>, string> = {
  default: "border-[var(--border)] bg-white",
  success: "border-emerald-200 bg-emerald-50",
  warning: "border-amber-200 bg-amber-50",
  danger: "border-red-200 bg-red-50",
};

const toneTextMap: Record<NonNullable<ScheduleSlot["tone"]>, string> = {
  default: "text-[var(--foreground)]",
  success: "text-emerald-800",
  warning: "text-amber-800",
  danger: "text-red-800",
};

export function ScheduleBoard({
  title,
  description,
  slots,
}: {
  title: string;
  description?: string;
  slots: ScheduleSlot[];
}) {
  const days = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const times = Array.from(new Set(slots.map((slot) => slot.time))).sort((a, b) =>
    a.localeCompare(b, "id"),
  );

  return (
    <div className="rounded-[26px] border border-[var(--border)] bg-white/95 p-5 shadow-[0_18px_50px_rgba(15,23,42,0.06)] backdrop-blur-xl">
      <div className="mb-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--brand-primary)]">
          Weekly Board
        </p>
        <h3 className="mt-1 text-[18px] font-semibold tracking-tight text-[var(--foreground)]">
          {title}
        </h3>
        {description ? (
          <p className="mt-1.5 text-[13px] leading-6 text-[var(--muted-foreground)]">
            {description}
          </p>
        ) : null}
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[820px]">
          <div className="grid grid-cols-[108px_repeat(6,minmax(0,1fr))] gap-2.5">
            <div />
            {days.map((day) => (
              <div
                key={day}
                className="rounded-[18px] border border-[var(--border)] bg-[var(--muted)] px-3 py-2.5 text-center text-[13px] font-semibold text-[var(--foreground)]"
              >
                {day}
              </div>
            ))}

            {times.map((time) => (
              <div key={time} className="contents">
                <div className="rounded-[18px] border border-[var(--border)] bg-[var(--muted)] px-3 py-3 text-[13px] font-medium text-[var(--foreground)]">
                  {time}
                </div>

                {days.map((day) => {
                  const slot = slots.find((item) => item.day === day && item.time === time);

                  return (
                    <div
                      key={`${day}-${time}`}
                      className={`min-h-[96px] rounded-[18px] border p-3 transition-all ${
                        slot
                          ? toneClassMap[slot.tone ?? "default"]
                          : "border-dashed border-[var(--border)] bg-[var(--muted-2)]"
                      }`}
                    >
                      {slot ? (
                        <>
                          <p
                            className={`text-[13px] font-semibold leading-5 ${
                              toneTextMap[slot.tone ?? "default"]
                            }`}
                          >
                            {slot.title}
                          </p>
                          {slot.subtitle ? (
                            <p className="mt-1.5 text-[12px] leading-5 text-[var(--muted-foreground)]">
                              {slot.subtitle}
                            </p>
                          ) : null}
                        </>
                      ) : (
                        <p className="text-[12px] text-[var(--muted-foreground)]">
                          Kosong
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}