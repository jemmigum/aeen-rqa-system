export function MurajaahHeatmap({ logs }: { logs: any[] }) {
  const map: Record<string, number> = {};

  logs.forEach((log) => {
    log.pages.forEach((p: string) => {
      map[p] = (map[p] || 0) + log.minutes;
    });
  });

  const getColor = (m: number) => {
    if (m >= 300) return "bg-emerald-600";
    if (m >= 120) return "bg-emerald-400";
    if (m >= 60) return "bg-amber-400";
    return "bg-red-400";
  };

  return (
    <div className="grid grid-cols-12 gap-2">
      {Object.entries(map).map(([page, m]) => (
        <div
          key={page}
          className={`h-10 rounded-lg text-white flex items-center justify-center text-xs ${getColor(
            m
          )}`}
        >
          {page}
        </div>
      ))}
    </div>
  );
}