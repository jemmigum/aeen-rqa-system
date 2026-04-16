import type {
  TenantClassOpsSettings,
  TenantNotificationSettings,
  TenantSettingsBundle,
} from "@/types/tenant-settings";

type GenericOkResponse<T> = {
  ok: true;
  tenantId: string;
  data: T;
};

type GenericSectionResponse<T> = {
  ok: true;
  tenantId: string;
  section: string;
  data: T;
};

async function parseJson<T>(response: Response): Promise<T> {
  const json = (await response.json()) as T & { message?: string };

  if (!response.ok) {
    throw new Error(
      typeof (json as { message?: string }).message === "string"
        ? (json as { message?: string }).message
        : "Request gagal"
    );
  }

  return json;
}

export async function getAdminSettingsBundleApi() {
  return parseJson<GenericOkResponse<TenantSettingsBundle>>(
    await fetch("/api/admin/settings", {
      cache: "no-store",
    })
  );
}

export async function getAdminClassOpsSettingsApi() {
  return parseJson<GenericSectionResponse<TenantClassOpsSettings>>(
    await fetch("/api/admin/settings/class-ops", {
      cache: "no-store",
    })
  );
}

export async function updateAdminClassOpsSettingsApi(
  payload: Partial<TenantClassOpsSettings>
) {
  return parseJson<GenericSectionResponse<TenantClassOpsSettings>>(
    await fetch("/api/admin/settings/class-ops", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    })
  );
}

export async function getAdminNotificationSettingsApi() {
  return parseJson<GenericSectionResponse<TenantNotificationSettings>>(
    await fetch("/api/admin/settings/notifications", {
      cache: "no-store",
    })
  );
}

export async function updateAdminNotificationSettingsApi(
  payload: Partial<TenantNotificationSettings>
) {
  return parseJson<GenericSectionResponse<TenantNotificationSettings>>(
    await fetch("/api/admin/settings/notifications", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    })
  );
}