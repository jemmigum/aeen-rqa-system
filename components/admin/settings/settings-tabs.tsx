"use client";

export function SettingsTabs({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const tabs = [
    { id: "zoom", label: "Zoom" },
    { id: "scheduler", label: "Scheduler" },
    { id: "reminder", label: "Reminder" },
    { id: "billing", label: "Billing" },
    { id: "honor", label: "Honor" },
  ];

  return (
    <div className="flex gap-2">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={`px-4 py-2 rounded-xl text-sm ${
            value === t.id
              ? "bg-[#25869a] text-white"
              : "bg-gray-100"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}