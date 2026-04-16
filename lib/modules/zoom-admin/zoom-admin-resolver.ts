export function resolveZoomLink(params: {
  mode: "global" | "class";
  classZoom?: string;
  globalZoom?: string;
}) {
  if (params.mode === "class" && params.classZoom) {
    return params.classZoom;
  }

  return params.globalZoom || "";
}