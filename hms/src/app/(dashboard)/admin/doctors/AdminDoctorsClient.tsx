"use client";

import * as React from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { formatCurrency } from "@/lib/utils";
import type {
  DepartmentRecord,
  DoctorSummary,
} from "@/modules/appointments/types";

interface CandidateUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export function AdminDoctorsClient({
  initialDoctors,
  departments,
  allUsers,
}: {
  initialDoctors: DoctorSummary[];
  departments: DepartmentRecord[];
  allUsers: CandidateUser[];
}) {
  const { toast } = useToast();
  const [doctors, setDoctors] = React.useState(initialDoctors);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [editTarget, setEditTarget] = React.useState<DoctorSummary | null>(
    null
  );
  const [saving, setSaving] = React.useState(false);

  // Create form state
  const [userId, setUserId] = React.useState("");
  const [departmentId, setDepartmentId] = React.useState(
    departments[0]?.id ?? ""
  );
  const [specialization, setSpecialization] = React.useState("");
  const [consultationRoom, setConsultationRoom] = React.useState("");
  const [consultationFee, setConsultationFee] = React.useState("150");
  const [bio, setBio] = React.useState("");

  const assignedUserIds = new Set(doctors.map((d) => d.userId));
  const unassignedUsers = allUsers.filter((u) => !assignedUserIds.has(u.id));

  const refreshDoctors = React.useCallback(async () => {
    const res = await fetch("/api/doctors");
    if (res.ok) {
      const data = await res.json();
      setDoctors(data.doctors);
    }
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/doctors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          departmentId,
          specialization,
          consultationRoom,
          consultationFee: Number(consultationFee),
          bio: bio || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to create doctor profile");
      }

      toast({
        title: "Doctor profile created",
        description: "Assigned physician profile and default Mon–Fri hours.",
        variant: "success",
      });
      setCreateOpen(false);
      setUserId("");
      setSpecialization("");
      setConsultationRoom("");
      setBio("");
      await refreshDoctors();
    } catch (err: unknown) {
      toast({
        title: "Creation failed",
        description: err instanceof Error ? err.message : "Could not save",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/doctors/${editTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departmentId,
          specialization,
          consultationRoom,
          consultationFee: Number(consultationFee),
          bio: bio || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to update doctor profile");
      }

      toast({
        title: "Doctor profile updated",
        variant: "success",
      });
      setEditTarget(null);
      await refreshDoctors();
    } catch (err: unknown) {
      toast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Could not update",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(doc: DoctorSummary) {
    try {
      const res = await fetch(`/api/doctors/${doc.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to remove doctor profile");
      }
      toast({
        title: "Doctor profile removed",
        description: `${doc.name} was removed from the directory.`,
        variant: "success",
      });
      await refreshDoctors();
    } catch (err: unknown) {
      toast({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Could not delete",
        variant: "error",
      });
    }
  }

  function openEdit(doc: DoctorSummary) {
    setEditTarget(doc);
    setDepartmentId(doc.departmentId);
    setSpecialization(doc.specialization);
    setConsultationRoom(doc.consultationRoom);
    setConsultationFee(String(doc.consultationFee));
    setBio(doc.bio ?? "");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Doctor Profile Management
          </h1>
          <p className="text-sm text-slate-500">
            Assign user accounts to hospital departments, rooms, and
            consultation fees.
          </p>
        </div>
        <Button
          onClick={() => {
            setUserId(unassignedUsers[0]?.id ?? "");
            setDepartmentId(departments[0]?.id ?? "");
            setSpecialization("");
            setConsultationRoom("");
            setConsultationFee("150");
            setBio("");
            setCreateOpen(true);
          }}
          disabled={unassignedUsers.length === 0 || departments.length === 0}
        >
          <Plus className="h-4 w-4" />
          Assign Doctor Profile
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Active Physician Profiles ({doctors.length})</CardTitle>
          <CardDescription>
            {unassignedUsers.length === 0
              ? "All registered users already have profiles or no unassigned users exist."
              : `${unassignedUsers.length} unassigned user account(s) available for doctor assignment.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Physician</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Specialization</TableHead>
                <TableHead>Room</TableHead>
                <TableHead>Fee</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {doctors.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell>
                    <div className="font-medium text-slate-900">{doc.name}</div>
                    <div className="text-xs text-slate-500">{doc.email}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="info">{doc.departmentName}</Badge>
                  </TableCell>
                  <TableCell>{doc.specialization}</TableCell>
                  <TableCell>{doc.consultationRoom}</TableCell>
                  <TableCell>{formatCurrency(doc.consultationFee)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEdit(doc)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDelete(doc)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign New Doctor Profile</DialogTitle>
            <DialogDescription>
              Links an existing user account to a department and initializes
              default weekday clinic hours.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label>User Account</Label>
              <Select value={userId} onValueChange={setUserId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select user" />
                </SelectTrigger>
                <SelectContent>
                  {unassignedUsers.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.name} ({u.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Department</Label>
              <Select value={departmentId} onValueChange={setDepartmentId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="doc-spec">Specialization</Label>
                <Input
                  id="doc-spec"
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  placeholder="e.g., Interventional Cardiology"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="doc-room">Consultation Room</Label>
                <Input
                  id="doc-room"
                  value={consultationRoom}
                  onChange={(e) => setConsultationRoom(e.target.value)}
                  placeholder="e.g., Suite 205-B"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="doc-fee">Consultation Fee (USD)</Label>
              <Input
                id="doc-fee"
                type="number"
                min={0}
                value={consultationFee}
                onChange={(e) => setConsultationFee(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="doc-bio">Biography (optional)</Label>
              <Textarea
                id="doc-bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Clinical focus and credentials..."
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving || !userId}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Profile
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog
        open={Boolean(editTarget)}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit {editTarget?.name}</DialogTitle>
            <DialogDescription>
              Update department assignment, room, or consultation fee.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Select value={departmentId} onValueChange={setDepartmentId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="edit-spec">Specialization</Label>
                <Input
                  id="edit-spec"
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-room">Consultation Room</Label>
                <Input
                  id="edit-room"
                  value={consultationRoom}
                  onChange={(e) => setConsultationRoom(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-fee">Consultation Fee (USD)</Label>
              <Input
                id="edit-fee"
                type="number"
                min={0}
                value={consultationFee}
                onChange={(e) => setConsultationFee(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-bio">Biography</Label>
              <Textarea
                id="edit-bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
