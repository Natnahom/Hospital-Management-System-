"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Stethoscope,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { QueueTable } from "@/modules/appointments/components/QueueTable";
import type { AppointmentRecord } from "@/modules/appointments/types";

export function AdminAnalyticsClient({
  initialAppointments,
  doctorCount,
  departmentCount,
  serviceCount,
}: {
  initialAppointments: AppointmentRecord[];
  doctorCount: number;
  departmentCount: number;
  serviceCount: number;
}) {
  const [appointments, setAppointments] = React.useState(initialAppointments);

  const refresh = React.useCallback(async () => {
    const res = await fetch("/api/appointments");
    if (res.ok) {
      const data = await res.json();
      setAppointments(data.appointments);
    }
  }, []);

  const total = appointments.length;
  const completed = appointments.filter((a) => a.status === "COMPLETED");
  const active = appointments.filter((a) =>
    ["PENDING", "CONFIRMED"].includes(a.status)
  );
  const cancelledOrNoShow = appointments.filter((a) =>
    ["CANCELLED", "REJECTED", "NO_SHOW"].includes(a.status)
  );

  const estimatedRevenue = completed.reduce(
    (sum, a) => sum + a.consultationFee,
    0
  );

  const deptBreakdown = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const appt of appointments) {
      map.set(appt.departmentName, (map.get(appt.departmentName) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [appointments]);

  const statusBreakdown = React.useMemo(() => {
    const statuses = [
      "PENDING",
      "CONFIRMED",
      "COMPLETED",
      "CANCELLED",
      "REJECTED",
      "NO_SHOW",
    ] as const;
    return statuses.map((s) => ({
      status: s,
      count: appointments.filter((a) => a.status === s).length,
    }));
  }, [appointments]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Clinic Analytics & Administration
          </h1>
          <p className="text-sm text-slate-500">
            Hospital-wide appointment throughput, department utilization, and
            override controls.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/admin/doctors">Manage Doctors</Link>
          </Button>
          <Button asChild>
            <Link href="/admin/services">Departments & Services</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Total Appointments
            </CardTitle>
            <CalendarCheck className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-900">{total}</p>
            <p className="text-xs text-slate-500">
              {active.length} active · {cancelledOrNoShow.length} closed/missed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Completed Visits
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-900">
              {completed.length}
            </p>
            <p className="text-xs text-slate-500">
              Consultation fees: {formatCurrency(estimatedRevenue)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Active Physicians
            </CardTitle>
            <Stethoscope className="h-4 w-4 text-sky-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-900">{doctorCount}</p>
            <p className="text-xs text-slate-500">
              Across {departmentCount} departments
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Hospital Services
            </CardTitle>
            <Building2 className="h-4 w-4 text-indigo-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-900">{serviceCount}</p>
            <p className="text-xs text-slate-500">Configured clinical catalog</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              Appointments by Department
            </CardTitle>
            <CardDescription>
              Volume distribution across hospital units
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {deptBreakdown.length === 0 ? (
              <p className="text-xs text-slate-500">No appointment data yet.</p>
            ) : (
              deptBreakdown.map(([dept, count]) => {
                const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                return (
                  <div key={dept} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-800">{dept}</span>
                      <span className="text-slate-500">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              Lifecycle Status Breakdown
            </CardTitle>
            <CardDescription>
              Real-time state counts across all appointments
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {statusBreakdown.map((item) => (
              <div
                key={item.status}
                className="rounded-lg border border-border bg-slate-50/70 p-3"
              >
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  {item.status}
                </p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {item.count}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          All Clinic Appointments (Admin Override Enabled)
        </h2>
        <QueueTable
          appointments={appointments}
          viewerRole="admin"
          onRefresh={refresh}
          emptyMessage="No appointments recorded across the clinic."
        />
      </div>
    </div>
  );
}
