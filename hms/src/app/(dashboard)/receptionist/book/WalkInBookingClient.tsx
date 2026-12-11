"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/utils";
import { SlotPicker } from "@/modules/appointments/components/SlotPicker";
import type {
  DoctorSummary,
  PatientSummary,
} from "@/modules/appointments/types";

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function WalkInBookingClient({
  patients,
  doctors,
}: {
  patients: PatientSummary[];
  doctors: DoctorSummary[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [patientId, setPatientId] = React.useState(patients[0]?.id ?? "");
  const [doctorId, setDoctorId] = React.useState(doctors[0]?.id ?? "");
  const [selectedDate, setSelectedDate] = React.useState(getTodayStr);
  const [selectedTime, setSelectedTime] = React.useState("");
  const [reasonForVisit, setReasonForVisit] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const selectedDoctor = doctors.find((d) => d.id === doctorId);
  const activeDaysOfWeek = selectedDoctor?.availability
    .filter((a) => a.isActive)
    .map((a) => a.dayOfWeek);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!patientId || !doctorId || !selectedTime) {
      toast({
        title: "Missing selection",
        description: "Please select a patient, doctor, and open time slot.",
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
          patientId,
          doctorId,
          appointmentDate: selectedDate,
          startTime: selectedTime,
          reasonForVisit: reasonForVisit.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to create walk-in booking");
      }

      toast({
        title: "Walk-in appointment booked",
        description: `Booked for ${selectedDate} at ${selectedTime}.`,
        variant: "success",
      });
      router.push("/receptionist");
      router.refresh();
    } catch (err: unknown) {
      toast({
        title: "Booking failed",
        description:
          err instanceof Error ? err.message : "Could not book appointment",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Walk-In & Phone Booking
        </h1>
        <p className="text-sm text-slate-500">
          Schedule an appointment on behalf of a registered patient.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Booking Details</CardTitle>
          <CardDescription>
            Select the patient, physician, and an available time slot.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Patient</Label>
                <Select value={patientId} onValueChange={setPatientId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a patient" />
                  </SelectTrigger>
                  <SelectContent>
                    {patients.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name} ({p.phone ?? p.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Doctor</Label>
                <Select
                  value={doctorId}
                  onValueChange={(val) => {
                    setDoctorId(val);
                    setSelectedTime("");
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a doctor" />
                  </SelectTrigger>
                  <SelectContent>
                    {doctors.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name} · {d.departmentName} (
                        {formatCurrency(d.consultationFee)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {selectedDoctor && (
              <SlotPicker
                doctorId={selectedDoctor.id}
                selectedDate={selectedDate}
                selectedTime={selectedTime}
                onDateChange={setSelectedDate}
                onTimeChange={setSelectedTime}
                activeDaysOfWeek={activeDaysOfWeek}
              />
            )}

            <div className="space-y-1.5">
              <Label htmlFor="walkin-reason">Reason for Visit</Label>
              <Textarea
                id="walkin-reason"
                value={reasonForVisit}
                onChange={(e) => setReasonForVisit(e.target.value)}
                placeholder="Walk-in complaint, referral note, or phone request summary..."
                required
                minLength={3}
                maxLength={500}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/receptionist")}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting || !selectedTime || !patientId || !doctorId}
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="h-4 w-4" />
                )}
                Book on Behalf of Patient
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
