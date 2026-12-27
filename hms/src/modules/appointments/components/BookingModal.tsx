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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/utils";
import type { DoctorSummary } from "@/modules/appointments/types";
import { SlotPicker } from "./SlotPicker";

interface BookingModalProps {
  doctor: DoctorSummary | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  patientId?: string;
}

function getDefaultBookingDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function BookingFormBody({
  doctor,
  onClose,
  onSuccess,
  patientId,
}: {
  doctor: DoctorSummary;
  onClose: () => void;
  onSuccess?: () => void;
  patientId?: string;
}) {
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = React.useState(getDefaultBookingDate);
  const [selectedTime, setSelectedTime] = React.useState("");
  const [reasonForVisit, setReasonForVisit] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const activeDaysOfWeek = doctor.availability
    .filter((a) => a.isActive)
    .map((a) => a.dayOfWeek);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!selectedTime) {
      toast({
        title: "Select a time slot",
        description: "Please pick an available consultation slot.",
        variant: "error",
      });
      return;
    }

    if (reasonForVisit.trim().length < 3) {
      toast({
        title: "Reason required",
        description: "Please enter at least 3 characters describing the visit.",
        variant: "error",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId: doctor.id,
          appointmentDate: selectedDate,
          startTime: selectedTime,
          reasonForVisit: reasonForVisit.trim(),
          ...(patientId ? { patientId } : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Could not book appointment");
      }

      toast({
        title: "Appointment booked",
        description: `Scheduled with ${doctor.name} on ${selectedDate} at ${selectedTime}.`,
        variant: "success",
      });

      onClose();
      onSuccess?.();
    } catch (err: unknown) {
      toast({
        title: "Booking failed",
        description:
          err instanceof Error ? err.message : "Unexpected booking error",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <SlotPicker
        doctorId={doctor.id}
        selectedDate={selectedDate}
        selectedTime={selectedTime}
        onDateChange={setSelectedDate}
        onTimeChange={setSelectedTime}
        activeDaysOfWeek={activeDaysOfWeek}
      />

      <div className="space-y-1.5">
        <Label htmlFor="booking-reason">Reason for Visit</Label>
        <Textarea
          id="booking-reason"
          placeholder="Briefly describe symptoms, follow-up needs, or consultation reason..."
          value={reasonForVisit}
          onChange={(e) => setReasonForVisit(e.target.value)}
          required
          minLength={3}
          maxLength={500}
        />
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={submitting}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={submitting || !selectedTime}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Confirm Booking
        </Button>
      </DialogFooter>
    </form>
  );
}

export function BookingModal({
  doctor,
  open,
  onOpenChange,
  onSuccess,
  patientId,
}: BookingModalProps) {
  if (!doctor) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Book Appointment with {doctor.name}</DialogTitle>
          <DialogDescription>
            {doctor.departmentName} · {doctor.specialization} ·{" "}
            {doctor.consultationRoom} · Fee:{" "}
            {formatCurrency(doctor.consultationFee)}
          </DialogDescription>
        </DialogHeader>

        <BookingFormBody
          key={`${doctor.id}-${open ? "open" : "closed"}`}
          doctor={doctor}
          onClose={() => onOpenChange(false)}
          onSuccess={onSuccess}
          patientId={patientId}
        />
      </DialogContent>
    </Dialog>
  );
}
