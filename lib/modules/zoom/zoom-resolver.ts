export function resolveZoomLink(params: {
  classZoom?: string;
  globalZoom?: string;
}) {
  if (params.classZoom) return params.classZoom;
  if (params.globalZoom) return params.globalZoom;
  return "";
}