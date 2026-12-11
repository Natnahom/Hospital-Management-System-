"use client";

import * as React from "react";
import {
  CalendarClock,
  Check,
  FileText,
  Loader2,
  UserCheck,
  UserX,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import type { AppointmentStatus } from "@/db/schema/appointments";
import type { UserRole } from "@/db/schema/auth";
import { formatDisplayDate } from "@/lib/utils";
import type { AppointmentRecord } from "@/modules/appointments/types";
import { RescheduleModal } from "./RescheduleModal";
import { StatusBadge } from "./StatusBadge";

interface QueueTableProps {
  appointments: AppointmentRecord[];
  viewerRole: UserRole;
  onRefresh: () => void;
  emptyMessage?: string;
}

export function QueueTable({
  appointments,
  viewerRole,
  onRefresh,
  emptyMessage = "No appointments match the current view.",
}: QueueTableProps) {
  const { toast } = useToast();
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [rescheduleTarget, setRescheduleTarget] =
    React.useState<AppointmentRecord | null>(null);
  const [notesTarget, setNotesTarget] =
    React.useState<AppointmentRecord | null>(null);
  const [notesText, setNotesText] = React.useState("");
  const [savingNotes, setSavingNotes] = React.useState(false);

  async function updateStatus(id: string, status: AppointmentStatus) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Status update failed");
      }
      toast({
        title: "Appointment updated",
        description: `Status changed to ${status}.`,
        variant: "success",
      });
      onRefresh();
    } catch (err: unknown) {
      toast({
        title: "Action failed",
        description:
          err instanceof Error ? err.message : "Could not update appointment",
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveNotes(e: React.FormEvent) {
    e.preventDefault();
    if (!notesTarget) return;

    setSavingNotes(true);
    try {
      const res = await fetch(`/api/appointments/${notesTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consultationNotes: notesText }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to save consultation notes");
      }
      toast({
        title: "Notes saved",
        description: "Consultation notes have been updated.",
        variant: "success",
      });
      setNotesTarget(null);
      onRefresh();
    } catch (err: unknown) {
      toast({
        title: "Save failed",
        description: err instanceof Error ? err.message : "Error saving notes",
        variant: "error",
      });
    } finally {
      setSavingNotes(false);
    }
  }

  if (appointments.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-white p-10 text-center text-sm text-slate-500">
        {emptyMessage}
      </div>
    );
  }

  return (
    <>
      <div className="rounded-xl border border-border bg-white shadow-xs">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date & Time</TableHead>
              {viewerRole !== "patient" && <TableHead>Patient</TableHead>}
              {viewerRole !== "doctor" && <TableHead>Doctor</TableHead>}
              <TableHead>Reason / Room</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {appointments.map((appt) => {
              const isBusy = busyId === appt.id;
              return (
                <TableRow key={appt.id}>
                  <TableCell className="whitespace-nowrap">
                    <div className="font-medium text-slate-900">
                      {formatDisplayDate(appt.appointmentDate)}
                    </div>
                    <div className="text-xs text-slate-500">
                      {appt.startTime} – {appt.endTime}
                    </div>
                  </TableCell>

                  {viewerRole !== "patient" && (
                    <TableCell>
                      <div className="font-medium text-slate-900">
                        {appt.patientName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {appt.patientPhone ?? appt.patientEmail}
                      </div>
                    </TableCell>
                  )}

                  {viewerRole !== "doctor" && (
                    <TableCell>
                      <div className="font-medium text-slate-900">
                        {appt.doctorName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {appt.departmentName} · {appt.doctorSpecialization}
                      </div>
                    </TableCell>
                  )}

                  <TableCell className="max-w-xs">
                    <p className="line-clamp-2 text-xs text-slate-700">
                      {appt.reasonForVisit}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {appt.consultationRoom}
                    </p>
                    {appt.consultationNotes && (
                      <p className="mt-1 rounded bg-teal-50 px-2 py-1 text-[11px] text-teal-900">
                        Notes: {appt.consultationNotes}
                      </p>
                    )}
                  </TableCell>

                  <TableCell>
                    <StatusBadge status={appt.status} />
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {viewerRole === "patient" && (
                        <>
                          {appt.status === "PENDING" && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isBusy}
                              onClick={() => setRescheduleTarget(appt)}
                            >
                              <CalendarClock className="h-3.5 w-3.5" />
                              Reschedule
                            </Button>
                          )}
                          {(appt.status === "PENDING" ||
                            appt.status === "CONFIRMED") && (
                            <Button
                              size="sm"
                              variant="destructive"
                              disabled={isBusy}
                              onClick={() => updateStatus(appt.id, "CANCELLED")}
                            >
                              {isBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <XCircle className="h-3.5 w-3.5" />
                              )}
                              Cancel
                            </Button>
                          )}
                        </>
                      )}

                      {viewerRole === "doctor" && (
                        <>
                          {appt.status === "PENDING" && (
                            <>
                              <Button
                                size="sm"
                                disabled={isBusy}
                                onClick={() =>
                                  updateStatus(appt.id, "CONFIRMED")
                                }
                              >
                                <Check className="h-3.5 w-3.5" />
                                Confirm
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={isBusy}
                                onClick={() =>
                                  updateStatus(appt.id, "REJECTED")
                                }
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Reject
                              </Button>
                            </>
                          )}
                          {appt.status === "CONFIRMED" && (
                            <>
                              <Button
                                size="sm"
                                disabled={isBusy}
                                onClick={() =>
                                  updateStatus(appt.id, "COMPLETED")
                                }
                              >
                                <UserCheck className="h-3.5 w-3.5" />
                                Complete
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isBusy}
                                onClick={() =>
                                  updateStatus(appt.id, "NO_SHOW")
                                }
                              >
                                <UserX className="h-3.5 w-3.5" />
                                No Show
                              </Button>
                            </>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setNotesTarget(appt);
                              setNotesText(appt.consultationNotes ?? "");
                            }}
                          >
                            <FileText className="h-3.5 w-3.5" />
                            Notes
                          </Button>
                        </>
                      )}

                      {(viewerRole === "receptionist" ||
                        viewerRole === "admin") && (
                        <>
                          {appt.status === "PENDING" && (
                            <Button
                              size="sm"
                              disabled={isBusy}
                              onClick={() => updateStatus(appt.id, "CONFIRMED")}
                            >
                              <Check className="h-3.5 w-3.5" />
                              Check In
                            </Button>
                          )}
                          {(appt.status === "PENDING" ||
                            appt.status === "CONFIRMED") && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isBusy}
                                onClick={() => setRescheduleTarget(appt)}
                              >
                                <CalendarClock className="h-3.5 w-3.5" />
                                Reschedule
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={isBusy}
                                onClick={() =>
                                  updateStatus(appt.id, "CANCELLED")
                                }
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Cancel
                              </Button>
                            </>
                          )}
                          {viewerRole === "admin" &&
                            appt.status === "CONFIRMED" && (
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={isBusy}
                                onClick={() =>
                                  updateStatus(appt.id, "COMPLETED")
                                }
                              >
                                Complete
                              </Button>
                            )}
                          {viewerRole === "admin" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setNotesTarget(appt);
                                setNotesText(appt.consultationNotes ?? "");
                              }}
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Notes
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <RescheduleModal
        appointment={rescheduleTarget}
        open={Boolean(rescheduleTarget)}
        onOpenChange={(open) => {
          if (!open) setRescheduleTarget(null);
        }}
        onSuccess={onRefresh}
      />

      <Dialog
        open={Boolean(notesTarget)}
        onOpenChange={(open) => {
          if (!open) setNotesTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Consultation Notes</DialogTitle>
            <DialogDescription>
              {notesTarget?.patientName} · {notesTarget?.appointmentDate}{" "}
              {notesTarget?.startTime}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveNotes} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="consultation-notes">Clinical Findings & Plan</Label>
              <Textarea
                id="consultation-notes"
                rows={5}
                value={notesText}
                onChange={(e) => setNotesText(e.target.value)}
                placeholder="Enter diagnosis summary, vitals, or follow-up guidance..."
                maxLength={2000}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setNotesTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingNotes}>
                {savingNotes && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Notes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
