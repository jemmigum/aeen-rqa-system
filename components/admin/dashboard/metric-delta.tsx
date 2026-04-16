type MetricDeltaProps = {
  label: string;
  tone?: "positive" | "warning" | "danger";
};

export function MetricDelta({
  label,
  tone = "positive",
}: MetricDeltaProps) {
  const toneClass =
    tone === "danger"
      ? "bg-red-50 text-red-600"
      : tone === "warning"
        ? "bg-amber-50 text-amber-700"
        : "bg-emerald-50 text-emerald-700";

  return (
    <span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-semibold ${toneClass}`}>
      {label}
    </span>
  );
}

export default MetricDelta;