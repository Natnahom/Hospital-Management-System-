"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarCheck, Clock, Plus, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { QueueTable } from "@/modules/appointments/components/QueueTable";
import type { AppointmentRecord } from "@/modules/appointments/types";

export function PatientOverviewClient({
  patientName,
  initialAppointments,
}: {
  patientName: string;
  initialAppointments: AppointmentRecord[];
}) {
  const [appointments, setAppointments] = React.useState(initialAppointments);

  const refresh = React.useCallback(async () => {
    const res = await fetch("/api/appointments");
    if (res.ok) {
      const data = await res.json();
      setAppointments(data.appointments);
    }
  }, []);

  const upcoming = appointments.filter((a) =>
    ["PENDING", "CONFIRMED"].includes(a.status)
  );
  const confirmedCount = upcoming.filter((a) => a.status === "CONFIRMED").length;
  const pendingCount = upcoming.filter((a) => a.status === "PENDING").length;
  const completedCount = appointments.filter(
    (a) => a.status === "COMPLETED"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {patientName}
          </h1>
          <p className="text-sm text-slate-500">
            Track upcoming consultations, reschedule pending requests, or book a
            new visit.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/patient/history">View History</Link>
          </Button>
          <Button asChild>
            <Link href="/patient/doctors">
              <Plus className="h-4 w-4" />
              Book Appointment
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Confirmed Visits
            </CardTitle>
            <CalendarCheck className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-900">
              {confirmedCount}
            </p>
            <p className="text-xs text-slate-500">Ready for consultation</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Pending Approval
            </CardTitle>
            <Clock className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-900">{pendingCount}</p>
            <p className="text-xs text-slate-500">Eligible for rescheduling</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Completed Visits
            </CardTitle>
            <Stethoscope className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-900">
              {completedCount}
            </p>
            <p className="text-xs text-slate-500">With clinical history</p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Upcoming Appointments
        </h2>
        <QueueTable
          appointments={upcoming}
          viewerRole="patient"
          onRefresh={refresh}
          emptyMessage="You have no upcoming appointments. Browse our doctor directory to book one."
        />
      </div>
    </div>
  );
}
