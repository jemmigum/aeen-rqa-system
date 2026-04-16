import "server-only";

import { getZoomSettings as getCmsZoomSettings } from "@/lib/modules/admin-settings-cms/repository";

export type AdminZoomSettings = {
  mode: "global" | "class-specific";
  globalZoomLink: string;
  waitingRoomEnabled: boolean;
  requirePasscode: boolean;
  updatedAt?: string;
};

export async function getZoomSettings(
  _tenantId = "aeen-main"
): Promise<AdminZoomSettings> {
  const zoom = await getCmsZoomSettings();

  return {
    mode: zoom.mode,
    globalZoomLink: zoom.globalZoomLink || "",
    waitingRoomEnabled: Boolean(zoom.waitingRoomEnabled),
    requirePasscode: Boolean(zoom.requirePasscode),
    updatedAt: zoom.updatedAt,
  };
}