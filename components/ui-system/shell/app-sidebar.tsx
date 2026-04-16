"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  BookOpen,
  Bot,
  Briefcase,
  Building2,
  CreditCard,
  FileBarChart2,
  FileClock,
  Gift,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  MonitorCog,
  Receipt,
  Repeat,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  UserCog,
  UserCircle2,
} from "lucide-react";

import { cn } from "@/lib/utils";

type SidebarRole = "admin" | "guru" | "siswa";

type MenuItem = {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
};

type MenuGroup = {
  label: string;
  items: MenuItem[];
};

const adminGroups: MenuGroup[] = [
  {
    label: "Ringkasan",
    items: [
      { label: "Dashboard", href: "/admin", icon: LayoutDashboard, exact: true },
      { label: "Control Tower", href: "/admin/control-tower", icon: MonitorCog },
      { label: "Decision Center", href: "/admin/decision-center", icon: ShieldCheck },
      { label: "Automation Center", href: "/admin/automation-center", icon: Bot },
      { label: "Growth Center", href: "/admin/growth-center", icon: Sparkles },
    ],
  },
  {
    label: "Operasional",
    items: [
      { label: "Siswa", href: "/admin/siswa", icon: Users },
      { label: "Guru", href: "/admin/master-guru", icon: UserCog },
      { label: "Kelas", href: "/admin/kelas", icon: BookOpen },
      { label: "Session Reports", href: "/admin/session-reports", icon: FileClock },
      { label: "Reminders", href: "/admin/reminders", icon: Bell },
      { label: "Members", href: "/admin/members", icon: Building2 },
    ],
  },
  {
    label: "Keuangan",
    items: [
      { label: "Invoice", href: "/admin/invoice", icon: Receipt },
      { label: "Payments", href: "/admin/payments", icon: CreditCard },
      { label: "Honor", href: "/admin/honor", icon: Wallet },
    ],
  },
  {
    label: "Pengaturan",
    items: [{ label: "Settings", href: "/admin/settings", icon: Settings }],
  },
];

const guruGroups: MenuGroup[] = [
  {
    label: "Utama",
    items: [
      { label: "Dashboard", href: "/guru", icon: LayoutDashboard, exact: true },
      { label: "Kelas", href: "/guru/kelas", icon: BookOpen },
      { label: "Jadwal", href: "/guru/jadwal", icon: FileClock },
      { label: "Honor", href: "/guru/honor", icon: Wallet },
    ],
  },
  {
    label: "Akun",
    items: [{ label: "Profil", href: "/guru/profil", icon: UserCircle2 }],
  },
];

const siswaGroups: MenuGroup[] = [
  {
    label: "Belajar",
    items: [
      { label: "Dashboard", href: "/siswa", icon: LayoutDashboard, exact: true },
      { label: "Tahfizh", href: "/siswa/tahfizh", icon: GraduationCap },
      { label: "Murajaah", href: "/siswa/murajaah", icon: Repeat },
      { label: "Jadwal", href: "/siswa/jadwal", icon: FileClock },
    ],
  },
  {
    label: "Akun",
    items: [
      { label: "Profil", href: "/siswa/profil", icon: UserCircle2 },
      { label: "Pembayaran", href: "/siswa/pembayaran", icon: CreditCard },
      { label: "Reminders", href: "/siswa/reminders", icon: Bell },
      { label: "Notifications", href: "/siswa/notifications", icon: Megaphone },
      { label: "Bonus", href: "/siswa/bonus", icon: Gift },
      { label: "Referral", href: "/siswa/referral", icon: Briefcase },
      { label: "Upsell", href: "/siswa/upsell", icon: FileBarChart2 },
    ],
  },
];

function isItemActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function getGroupsByRole(role: SidebarRole): MenuGroup[] {
  if (role === "guru") return guruGroups;
  if (role === "siswa") return siswaGroups;
  return adminGroups;
}

function getRoleFromPath(pathname: string): SidebarRole {
  if (pathname.startsWith("/guru")) return "guru";
  if (pathname.startsWith("/siswa")) return "siswa";
  return "admin";
}

export default function AppSidebar() {
  const pathname = usePathname();
  const role = getRoleFromPath(pathname);
  const groups = getGroupsByRole(role);

  return (
    <aside className="hidden xl:flex xl:w-[236px] xl:flex-col xl:border-r xl:border-slate-200 xl:bg-white">
      <div className="flex h-[68px] items-center border-b border-slate-200 px-4">
        <Link href="/" className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
            <span className="text-xs font-bold tracking-wide">AEEN</span>
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              AEEN Tahfizh OS
            </p>
            <p className="truncate text-[11px] text-slate-500">
              Dashboard Operasional
            </p>
          </div>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto px-2.5 py-3">
        <nav className="space-y-3">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                {group.label}
              </p>

              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isItemActive(pathname, item.href, item.exact);
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "group flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-[13px] font-medium transition-all",
                        active
                          ? "bg-slate-900 text-white shadow-sm"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                      )}
                    >
                      <div
                        className={cn(
                          "flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-lg transition-colors",
                          active
                            ? "bg-white text-slate-900"
                            : "bg-slate-100 text-slate-500 group-hover:bg-white group-hover:text-slate-900",
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </div>

                      <span className={cn("truncate", active ? "text-white" : "")}>
                        {item.label}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-slate-200 p-2.5">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-sm font-semibold text-slate-900">
            AEEN Internal CMS
          </p>
          <p className="mt-1 text-[11px] leading-4 text-slate-500">
            Sidebar dipadatkan agar menu lebih efisien dan warna aktif lebih tegas.
          </p>
        </div>
      </div>
    </aside>
  );
}