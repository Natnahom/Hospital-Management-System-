"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BookingModal } from "@/modules/appointments/components/BookingModal";
import { DoctorCard } from "@/modules/appointments/components/DoctorCard";
import type {
  DepartmentRecord,
  DoctorSummary,
} from "@/modules/appointments/types";

export function DoctorDirectoryClient({
  doctors,
  departments,
}: {
  doctors: DoctorSummary[];
  departments: DepartmentRecord[];
}) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [departmentId, setDepartmentId] = React.useState("all");
  const [selectedDoctor, setSelectedDoctor] =
    React.useState<DoctorSummary | null>(null);

  const filteredDoctors = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return doctors.filter((doc) => {
      if (departmentId !== "all" && doc.departmentId !== departmentId) {
        return false;
      }
      if (!q) return true;
      return (
        doc.name.toLowerCase().includes(q) ||
        doc.specialization.toLowerCase().includes(q) ||
        doc.departmentName.toLowerCase().includes(q)
      );
    });
  }, [doctors, departmentId, search]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Doctor Directory
        </h1>
        <p className="text-sm text-slate-500">
          Filter specialists by department and book an open consultation slot.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Search doctor name or specialization..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="w-full sm:w-64">
          <Select value={departmentId} onValueChange={setDepartmentId}>
            <SelectTrigger>
              <SelectValue placeholder="All Departments" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {departments.map((dept) => (
                <SelectItem key={dept.id} value={dept.id}>
                  {dept.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {filteredDoctors.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-white p-10 text-center text-sm text-slate-500">
          No doctors match your search or department filter.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredDoctors.map((doctor) => (
            <DoctorCard
              key={doctor.id}
              doctor={doctor}
              onBook={(doc) => setSelectedDoctor(doc)}
            />
          ))}
        </div>
      )}

      <BookingModal
        doctor={selectedDoctor}
        open={Boolean(selectedDoctor)}
        onOpenChange={(open) => {
          if (!open) setSelectedDoctor(null);
        }}
        onSuccess={() => router.push("/patient")}
      />
    </div>
  );
}
