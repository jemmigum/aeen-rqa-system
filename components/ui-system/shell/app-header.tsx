"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronRight,
  LayoutDashboard,
  Search,
  Settings,
  UserCircle2,
  LogOut,
} from "lucide-react";

import { cn } from "@/lib/utils";

type HeaderRole = "admin" | "guru" | "siswa";

function getRoleFromPath(pathname: string): HeaderRole {
  if (pathname.startsWith("/guru")) return "guru";
  if (pathname.startsWith("/siswa")) return "siswa";
  return "admin";
}

function getRoleLabel(role: HeaderRole) {
  if (role === "guru") return "Guru Panel";
  if (role === "siswa") return "Portal Siswa";
  return "Admin Panel";
}

function getRoleUserLabel(role: HeaderRole) {
  if (role === "guru") return "Guru AEEN";
  if (role === "siswa") return "Siswa AEEN";
  return "Admin AEEN";
}

function getRoleUserSubLabel(role: HeaderRole) {
  if (role === "guru") return "Pengajar aktif";
  if (role === "siswa") return "Portal peserta";
  return "Operasional & pengaturan";
}

function getRoleHome(role: HeaderRole) {
  if (role === "guru") return "/guru";
  if (role === "siswa") return "/siswa";
  return "/admin";
}

function getRoleLogin(role: HeaderRole) {
  if (role === "guru") return "/login/guru";
  if (role === "siswa") return "/login/siswa";
  return "/login/admin";
}

function getSearchPlaceholder(role: HeaderRole) {
  if (role === "guru") return "Cari kelas, siswa, jadwal...";
  return "Cari halaman, siswa, invoice...";
}

function shouldShowSearch(role: HeaderRole) {
  return role !== "siswa";
}

function getPageTitle(pathname: string) {
  if (pathname === "/admin") return "Dashboard Admin";
  if (pathname === "/guru") return "Dashboard Guru";
  if (pathname === "/siswa") return "Dashboard Siswa";

  if (pathname.startsWith("/admin/control-tower")) return "Control Tower";
  if (pathname.startsWith("/admin/decision-center")) return "Decision Center";
  if (pathname.startsWith("/admin/automation-center")) return "Automation Center";
  if (pathname.startsWith("/admin/growth-center")) return "Growth Center";
  if (pathname.startsWith("/admin/siswa")) return "Data Siswa";
  if (pathname.startsWith("/admin/kelas")) return "Data Kelas";
  if (pathname.startsWith("/admin/invoice")) return "Invoice";
  if (pathname.startsWith("/admin/payments")) return "Payments";
  if (pathname.startsWith("/admin/honor")) return "Honor";
  if (pathname.startsWith("/admin/reminders")) return "Reminders";
  if (pathname.startsWith("/admin/session-reports")) return "Session Reports";
  if (pathname.startsWith("/admin/members")) return "Members";
  if (pathname.startsWith("/admin/settings")) return "Settings";

  if (pathname.startsWith("/guru/kelas")) return "Kelas Guru";
  if (pathname.startsWith("/guru/jadwal")) return "Jadwal Guru";
  if (pathname.startsWith("/guru/honor")) return "Honor Guru";

  if (pathname.startsWith("/siswa/progress")) return "Progress";
  if (pathname.startsWith("/siswa/tahfizh")) return "Tahfizh";
  if (pathname.startsWith("/siswa/murajaah")) return "Murajaah";
  if (pathname.startsWith("/siswa/jadwal")) return "Jadwal";
  if (pathname.startsWith("/siswa/pembayaran")) return "Pembayaran";
  if (pathname.startsWith("/siswa/notifications")) return "Notifications";
  if (pathname.startsWith("/siswa/reminders")) return "Reminders";
  if (pathname.startsWith("/siswa/bonus")) return "Bonus";
  if (pathname.startsWith("/siswa/referral")) return "Referral";
  if (pathname.startsWith("/siswa/upsell")) return "Upsell";

  return "Dashboard";
}

function buildBreadcrumbs(pathname: string) {
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length === 0) {
    return [{ label: "Home", href: "/" }];
  }

  const items: { label: string; href: string }[] = [];
  let currentPath = "";

  for (const segment of segments) {
    currentPath += `/${segment}`;

    const label =
      segment === "admin"
        ? "Admin"
        : segment === "guru"
          ? "Guru"
          : segment === "siswa"
            ? "Siswa"
            : segment === "control-tower"
              ? "Control Tower"
              : segment === "decision-center"
                ? "Decision Center"
                : segment === "automation-center"
                  ? "Automation Center"
                  : segment === "growth-center"
                    ? "Growth Center"
                    : segment === "session-reports"
                      ? "Session Reports"
                      : segment === "settings"
                        ? "Settings"
                        : segment === "kelas"
                          ? "Kelas"
                          : segment === "invoice"
                            ? "Invoice"
                            : segment === "payments"
                              ? "Payments"
                              : segment === "honor"
                                ? "Honor"
                                : segment === "reminders"
                                  ? "Reminders"
                                  : segment === "members"
                                    ? "Members"
                                    : segment === "pembayaran"
                                      ? "Pembayaran"
                                      : segment.charAt(0).toUpperCase() + segment.slice(1);

    items.push({
      label,
      href: currentPath,
    });
  }

  return items;
}

async function tryLogout(role: HeaderRole) {
  const candidateEndpoints =
    role === "admin"
      ? ["/api/auth/admin/logout", "/api/admin/logout"]
      : role === "guru"
        ? ["/api/auth/guru/logout", "/api/guru/logout"]
        : ["/api/auth/siswa/logout", "/api/siswa/logout"];

  for (const endpoint of candidateEndpoints) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        return true;
      }
    } catch {
      // coba endpoint berikutnya
    }
  }

  return false;
}

export default function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();

  const role = getRoleFromPath(pathname);
  const pageTitle = getPageTitle(pathname);
  const breadcrumbs = buildBreadcrumbs(pathname);

  async function handleLogout() {
    await tryLogout(role);
    router.replace(getRoleLogin(role));
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/92 backdrop-blur">
      <div className="flex min-h-[72px] items-center justify-between gap-4 px-4 md:px-6">
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap items-center gap-1 text-xs text-slate-400">
            <Link
              href={getRoleHome(role)}
              className="font-medium text-slate-500 transition hover:text-slate-900"
            >
              {getRoleLabel(role)}
            </Link>

            {breadcrumbs.map((crumb, index) => (
              <div key={crumb.href} className="flex items-center gap-1">
                <ChevronRight className="h-3.5 w-3.5" />
                <Link
                  href={crumb.href}
                  className={cn(
                    "transition hover:text-slate-900",
                    index === breadcrumbs.length - 1
                      ? "font-semibold text-slate-700"
                      : "text-slate-400"
                  )}
                >
                  {crumb.label}
                </Link>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm">
              <LayoutDashboard className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold tracking-tight text-slate-900 md:text-xl">
                {pageTitle}
              </h1>
              <p className="truncate text-sm text-slate-500">
                AEEN Tahfizh OS • {getRoleLabel(role)}
              </p>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 md:gap-3">
          {shouldShowSearch(role) ? (
            <div className="hidden items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 md:flex">
              <Search className="h-4 w-4 text-slate-400" />
              <span className="text-sm text-slate-400">
                {getSearchPlaceholder(role)}
              </span>
            </div>
          ) : null}

          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:text-slate-900"
          >
            <Bell className="h-5 w-5" />
          </button>

          <Link
            href={role === "admin" ? "/admin/settings" : role === "guru" ? "/guru" : "/siswa"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:text-slate-900"
          >
            <Settings className="h-5 w-5" />
          </Link>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden text-sm font-medium md:inline">Logout</span>
          </button>

          <div className="hidden items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-sm md:flex">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <UserCircle2 className="h-6 w-6" />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {getRoleUserLabel(role)}
              </p>
              <p className="truncate text-xs text-slate-500">
                {getRoleUserSubLabel(role)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}