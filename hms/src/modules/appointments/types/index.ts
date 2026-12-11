import type { AppointmentStatus } from "@/db/schema/appointments";

export interface TimeSlot {
  startTime: string;
  endTime: string;
  available: boolean;
}

export interface DoctorAvailabilityRecord {
  id: string;
  doctorId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  isActive: boolean;
}

export interface DoctorSummary {
  id: string;
  userId: string;
  name: string;
  email: string;
  departmentId: string;
  departmentName: string;
  specialization: string;
  consultationRoom: string;
  consultationFee: number;
  bio: string | null;
  availability: DoctorAvailabilityRecord[];
}

export interface AppointmentRecord {
  id: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  patientPhone: string | null;
  doctorId: string;
  doctorName: string;
  doctorSpecialization: string;
  consultationRoom: string;
  consultationFee: number;
  departmentId: string;
  departmentName: string;
  bookedByUserId: string;
  bookedByName: string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  reasonForVisit: string;
  status: AppointmentStatus;
  consultationNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HospitalServiceRecord {
  id: string;
  departmentId: string;
  departmentName: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  fee: number;
  isActive: boolean;
  createdAt: string;
}

export interface DepartmentRecord {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  doctorCount: number;
  services: HospitalServiceRecord[];
}

export interface PatientSummary {
  id: string;
  name: string;
  email: string;
  phone: string | null;
}
