"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import type { AppointmentRecord } from "@/modules/appointments/types";
import { SlotPicker } from "./SlotPicker";

interface RescheduleModalProps {
  appointment: AppointmentRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

function RescheduleFormBody({
  appointment,
  onClose,
  onSuccess,
}: {
  appointment: AppointmentRecord;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = React.useState(
    appointment.appointmentDate
  );
  const [selectedTime, setSelectedTime] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTime) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/appointments/${appointment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointmentDate: selectedDate,
          startTime: selectedTime,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to reschedule appointment");
      }

      toast({
        title: "Appointment rescheduled",
        description: `Moved to ${selectedDate} at ${selectedTime}.`,
        variant: "success",
      });
      onClose();
      onSuccess?.();
    } catch (err: unknown) {
      toast({
        title: "Reschedule failed",
        description:
          err instanceof Error ? err.message : "Could not reschedule slot",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <SlotPicker
        doctorId={appointment.doctorId}
        selectedDate={selectedDate}
        selectedTime={selectedTime}
        onDateChange={setSelectedDate}
        onTimeChange={setSelectedTime}
      />

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={submitting}
        >
          Keep Current Slot
        </Button>
        <Button type="submit" disabled={submitting || !selectedTime}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Save New Time
        </Button>
      </DialogFooter>
    </form>
  );
}

export function RescheduleModal({
  appointment,
  open,
  onOpenChange,
  onSuccess,
}: RescheduleModalProps) {
  if (!appointment) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Reschedule Appointment</DialogTitle>
          <DialogDescription>
            {appointment.doctorName} · Currently scheduled for{" "}
            {appointment.appointmentDate} at {appointment.startTime}
          </DialogDescription>
        </DialogHeader>

        <RescheduleFormBody
          key={`${appointment.id}-${open ? "open" : "closed"}`}
          appointment={appointment}
          onClose={() => onOpenChange(false)}
          onSuccess={onSuccess}
        />
      </DialogContent>
    </Dialog>
  );
}
