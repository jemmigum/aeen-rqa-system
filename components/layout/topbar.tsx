"use client";

import { useMemo, useState } from "react";
import { Bell, LogOut, Search } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export { default } from "@/components/ui-system/shell/app-header";

type TopbarProps = {
  title: string;
  subtitle?: string;
  showSearch?: boolean;
  searchPlaceholder?: string;
  showNotificationButton?: boolean;
  showLogout?: boolean;
};

function getRoleFromPathname(pathname: string) {
  if (pathname.startsWith("/admin")) return "admin";
  if (pathname.startsWith("/guru")) return "guru";
  if (pathname.startsWith("/siswa")) return "siswa";
  return "unknown";
}

function getLoginPath(role: string) {
  if (role === "admin") return "/login/admin";
  if (role === "guru") return "/login/guru";
  if (role === "siswa") return "/login/siswa";
  return "/";
}

export function Topbar({
  title,
  subtitle,
  showSearch = false,
  searchPlaceholder = "Cari data...",
  showNotificationButton = true,
  showLogout = true,
}: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const role = useMemo(() => getRoleFromPathname(pathname || ""), [pathname]);

  async function handleLogout() {
    try {
      setIsLoggingOut(true);

      const candidateEndpoints =
        role === "admin"
          ? ["/api/auth/admin/logout", "/api/admin/logout"]
          : role === "guru"
            ? ["/api/auth/guru/logout", "/api/guru/logout"]
            : role === "siswa"
              ? ["/api/auth/siswa/logout", "/api/siswa/logout"]
              : [];

      for (const endpoint of candidateEndpoints) {
        try {
          const response = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
          });

          if (response.ok) {
            break;
          }
        } catch {
          // lanjut ke endpoint berikutnya
        }
      }

      router.replace(getLoginPath(role));
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="mb-5">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <h1 className="text-[24px] font-semibold tracking-tight text-[var(--foreground)] md:text-[28px]">
            {title}
          </h1>

          {subtitle ? (
            <p className="mt-1.5 max-w-3xl text-[13px] leading-6 text-[var(--muted-foreground)]">
              {subtitle}
            </p>
          ) : null}
        </div>

        {(showSearch || showNotificationButton || showLogout) ? (
          <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-end xl:w-auto">
            {showSearch ? (
              <div className="relative w-full sm:min-w-[260px] xl:w-[300px]">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <Input className="pl-10" placeholder={searchPlaceholder} />
              </div>
            ) : null}

            {showNotificationButton ? (
              <Button size="icon" variant="secondary" className="shrink-0">
                <Bell className="h-4 w-4" />
              </Button>
            ) : null}

            {showLogout ? (
              <Button
                variant="secondary"
                className="shrink-0"
                onClick={() => void handleLogout()}
                disabled={isLoggingOut}
              >
                <LogOut className="h-4 w-4" />
                {isLoggingOut ? "Logout..." : "Logout"}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

