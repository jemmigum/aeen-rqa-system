import "server-only";

import {
  getZoomSettings as getCmsZoomSettings,
  saveZoomSettings as saveCmsZoomSettings,
  type ZoomSettings,
} from "@/lib/modules/admin-settings-cms/repository";

export async function getZoomSettings(): Promise<ZoomSettings> {
  return getCmsZoomSettings();
}

export async function setZoomSettings(
  payload: Partial<ZoomSettings>
): Promise<ZoomSettings> {
  return saveCmsZoomSettings(payload);
}