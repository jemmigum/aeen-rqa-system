export function MurajaahHeatmapLegend() {
  const items = [
    {
      label: "Daif",
      helper: "< 20 menit",
      className: "bg-red-100 text-red-700 border-red-200",
    },
    {
      label: "Bidayah",
      helper: "20–59 menit",
      className: "bg-orange-100 text-orange-700 border-orange-200",
    },
    {
      label: "Jayyid",
      helper: "60–119 menit",
      className: "bg-yellow-100 text-yellow-700 border-yellow-200",
    },
    {
      label: "Qawi",
      helper: "120–299 menit",
      className: "bg-green-100 text-green-700 border-green-200",
    },
    {
      label: "Mutqin",
      helper: "≥ 300 menit",
      className: "bg-blue-100 text-blue-700 border-blue-200",
    },
  ];

  return (
    <div className="rounded-[24px] border border-[var(--border)] bg-white p-4">
      <p className="text-sm font-semibold">Legenda Heatmap AEEN</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {items.map((item) => (
          <span
            key={item.label}
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${item.className}`}
          >
            {item.label} • {item.helper}
          </span>
        ))}
      </div>
    </div>
  );
}