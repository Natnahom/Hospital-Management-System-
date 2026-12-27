"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Building2,
  CalendarCheck,
  CalendarPlus,
  ClipboardList,
  Clock,
  History,
  Menu,
  ShieldCheck,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { UserRole } from "@/db/schema/auth";
import type { SessionUser } from "@/lib/rbac";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  iconName: string;
}

const ROLE_NAV_ITEMS: Record<UserRole, NavItem[]> = {
  patient: [
    { href: "/patient", label: "My Appointments", iconName: "CalendarCheck" },
    { href: "/patient/doctors", label: "Find a Doctor", iconName: "Stethoscope" },
    { href: "/patient/history", label: "Visit History", iconName: "History" },
  ],
  doctor: [
    { href: "/doctor", label: "Patient Queue", iconName: "ClipboardList" },
    { href: "/doctor/availability", label: "Weekly Schedule", iconName: "Clock" },
  ],
  receptionist: [
    { href: "/receptionist", label: "Clinic Schedule", iconName: "CalendarCheck" },
    { href: "/receptionist/book", label: "Walk-In Booking", iconName: "CalendarPlus" },
  ],
  admin: [
    { href: "/admin", label: "Analytics & Reports", iconName: "BarChart3" },
    { href: "/admin/doctors", label: "Doctor Profiles", iconName: "Users" },
    { href: "/admin/services", label: "Departments & Services", iconName: "Building2" },
  ],
};

function NavIcon({ name, className }: { name: string; className?: string }) {
  switch (name) {
    case "CalendarCheck":
      return <CalendarCheck className={className} />;
    case "Stethoscope":
      return <Stethoscope className={className} />;
    case "History":
      return <History className={className} />;
    case "ClipboardList":
      return <ClipboardList className={className} />;
    case "Clock":
      return <Clock className={className} />;
    case "CalendarPlus":
      return <CalendarPlus className={className} />;
    case "BarChart3":
      return <BarChart3 className={className} />;
    case "Users":
      return <Users className={className} />;
    case "Building2":
      return <Building2 className={className} />;
    default:
      return <Activity className={className} />;
  }
}

export function DashboardShell({
  user,
  isMocked,
  children,
}: {
  user: SessionUser;
  isMocked: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const navItems = ROLE_NAV_ITEMS[user.role];

  async function handleRoleSwitch(nextRole: string) {
    const res = await fetch("/api/dev/role", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: nextRole }),
    });
    if (res.ok) {
      router.push(`/${nextRole}`);
      router.refresh();
    }
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-white md:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white shadow-xs">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-slate-900">
              CareGrid HMS
            </p>
            <p className="text-[11px] text-slate-500">Appointment Module</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const active =
              item.href === `/${user.role}`
                ? pathname === item.href
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-teal-50 text-teal-800"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <NavIcon
                  name={item.iconName}
                  className={cn(
                    "h-4 w-4",
                    active ? "text-primary" : "text-slate-400"
                  )}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-4">
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs font-semibold text-slate-800">
                {user.name}
              </span>
              <Badge variant="info" className="capitalize">
                {user.role}
              </Badge>
            </div>
            <p className="mt-1 truncate text-[11px] text-slate-500">
              {user.email}
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-white p-4 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">
                CareGrid HMS
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
                    pathname === item.href
                      ? "bg-teal-50 text-teal-800"
                      : "text-slate-600 hover:bg-slate-100"
                  )}
                >
                  <NavIcon name={item.iconName} className="h-4 w-4" />
                  {item.label}
                </Link>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-white/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 md:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span className="font-semibold capitalize text-slate-900">
                {user.role} Workspace
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isMocked && (
              <div className="flex items-center gap-2">
                <span className="hidden text-xs font-medium text-amber-700 sm:inline">
                  Dev Role:
                </span>
                <Select value={user.role} onValueChange={handleRoleSwitch}>
                  <SelectTrigger className="h-8 w-[140px] border-amber-300 bg-amber-50 text-xs font-medium text-amber-900">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="patient">Patient</SelectItem>
                    <SelectItem value="doctor">Doctor</SelectItem>
                    <SelectItem value="receptionist">Receptionist</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
