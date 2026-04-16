export function FormMessage({
  type = "info",
  message,
}: {
  type?: "info" | "success" | "warning" | "error";
  message: string;
}) {
  const styles =
    type === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : type === "warning"
      ? "border-amber-200 bg-amber-50 text-amber-700"
      : type === "error"
      ? "border-red-200 bg-red-50 text-red-700"
      : "border-sky-200 bg-sky-50 text-sky-700";

  return (
    <div className={`rounded-2xl border px-4 py-3 text-sm ${styles}`}>
      {message}
    </div>
  );
}