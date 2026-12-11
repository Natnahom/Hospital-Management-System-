"use client";

import * as React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QueueTable } from "@/modules/appointments/components/QueueTable";
import type { AppointmentRecord } from "@/modules/appointments/types";

export function PatientHistoryClient({
  initialAppointments,
}: {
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

  const pastAll = appointments.filter((a) =>
    ["COMPLETED", "CANCELLED", "REJECTED", "NO_SHOW"].includes(a.status)
  );
  const completed = pastAll.filter((a) => a.status === "COMPLETED");
  const cancelledOrMissed = pastAll.filter((a) =>
    ["CANCELLED", "REJECTED", "NO_SHOW"].includes(a.status)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Appointment History
        </h1>
        <p className="text-sm text-slate-500">
          Review completed consultations, clinical notes, and cancelled visits.
        </p>
      </div>

      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All Past ({pastAll.length})</TabsTrigger>
          <TabsTrigger value="completed">
            Completed ({completed.length})
          </TabsTrigger>
          <TabsTrigger value="cancelled">
            Cancelled / Missed ({cancelledOrMissed.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <QueueTable
            appointments={pastAll}
            viewerRole="patient"
            onRefresh={refresh}
            emptyMessage="No past appointments recorded yet."
          />
        </TabsContent>

        <TabsContent value="completed">
          <QueueTable
            appointments={completed}
            viewerRole="patient"
            onRefresh={refresh}
            emptyMessage="No completed appointments yet."
          />
        </TabsContent>

        <TabsContent value="cancelled">
          <QueueTable
            appointments={cancelledOrMissed}
            viewerRole="patient"
            onRefresh={refresh}
            emptyMessage="No cancelled or missed appointments."
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
