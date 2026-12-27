"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarClock, CheckCircle2, ClipboardList, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QueueTable } from "@/modules/appointments/components/QueueTable";
import type { AppointmentRecord } from "@/modules/appointments/types";

function getTodayStr(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function DoctorQueueClient({
  doctorName,
  specialization,
  consultationRoom,
  initialAppointments,
}: {
  doctorName: string;
  specialization: string;
  consultationRoom: string;
  initialAppointments: AppointmentRecord[];
}) {
  const [appointments, setAppointments] = React.useState(initialAppointments);
  const todayStr = React.useMemo(() => getTodayStr(), []);

  const refresh = React.useCallback(async () => {
    const res = await fetch("/api/appointments");
    if (res.ok) {
      const data = await res.json();
      setAppointments(data.appointments);
    }
  }, []);

  const todaysQueue = appointments.filter(
    (a) =>
      a.appointmentDate === todayStr &&
      !["CANCELLED", "REJECTED"].includes(a.status)
  );
  const upcoming = appointments.filter(
    (a) =>
      a.appointmentDate >= todayStr &&
      ["PENDING", "CONFIRMED"].includes(a.status)
  );
  const pendingRequests = appointments.filter((a) => a.status === "PENDING");
  const completedAll = appointments.filter((a) => a.status === "COMPLETED");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {doctorName}
          </h1>
          <p className="text-sm text-slate-500">
            {specialization} · {consultationRoom}
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/doctor/availability">
            <CalendarClock className="h-4 w-4" />
            Manage Weekly Availability
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Today&apos;s Queue
            </CardTitle>
            <ClipboardList className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-900">
              {todaysQueue.length}
            </p>
            <p className="text-xs text-slate-500">Scheduled for {todayStr}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Pending Confirmation
            </CardTitle>
            <Clock className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-900">
              {pendingRequests.length}
            </p>
            <p className="text-xs text-slate-500">Awaiting review</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Completed Consultations
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-slate-900">
              {completedAll.length}
            </p>
            <p className="text-xs text-slate-500">Total finished visits</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="upcoming">
        <TabsList>
          <TabsTrigger value="today">
            Today&apos;s Queue ({todaysQueue.length})
          </TabsTrigger>
          <TabsTrigger value="upcoming">
            Upcoming ({upcoming.length})
          </TabsTrigger>
          <TabsTrigger value="all">
            All Assigned ({appointments.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="today">
          <QueueTable
            appointments={todaysQueue}
            viewerRole="doctor"
            onRefresh={refresh}
            emptyMessage="No active patient visits scheduled for today."
          />
        </TabsContent>

        <TabsContent value="upcoming">
          <QueueTable
            appointments={upcoming}
            viewerRole="doctor"
            onRefresh={refresh}
            emptyMessage="No upcoming pending or confirmed appointments."
          />
        </TabsContent>

        <TabsContent value="all">
          <QueueTable
            appointments={appointments}
            viewerRole="doctor"
            onRefresh={refresh}
            emptyMessage="No appointments assigned yet."
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
