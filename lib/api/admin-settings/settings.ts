export async function saveZoomSettings(data: any) {
  await fetch("/api/admin/zoom-settings", {
    method: "POST",
    body: JSON.stringify(data),
  });
}