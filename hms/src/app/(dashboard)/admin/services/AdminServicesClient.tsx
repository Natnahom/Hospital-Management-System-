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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/utils";
import type {
  DepartmentRecord,
  HospitalServiceRecord,
} from "@/modules/appointments/types";

export function AdminServicesClient({
  initialDepartments,
  initialServices,
}: {
  initialDepartments: DepartmentRecord[];
  initialServices: HospitalServiceRecord[];
}) {
  const { toast } = useToast();
  const [departments, setDepartments] = React.useState(initialDepartments);
  const [services, setServices] = React.useState(initialServices);
  const [saving, setSaving] = React.useState(false);

  // Department dialog state
  const [deptModalOpen, setDeptModalOpen] = React.useState(false);
  const [editingDept, setEditingDept] = React.useState<DepartmentRecord | null>(
    null
  );
  const [deptName, setDeptName] = React.useState("");
  const [deptDesc, setDeptDesc] = React.useState("");

  // Service dialog state
  const [svcModalOpen, setSvcModalOpen] = React.useState(false);
  const [editingSvc, setEditingSvc] =
    React.useState<HospitalServiceRecord | null>(null);
  const [svcDeptId, setSvcDeptId] = React.useState(
    initialDepartments[0]?.id ?? ""
  );
  const [svcName, setSvcName] = React.useState("");
  const [svcDesc, setSvcDesc] = React.useState("");
  const [svcDuration, setSvcDuration] = React.useState("30");
  const [svcFee, setSvcFee] = React.useState("120");
  const [svcActive, setSvcActive] = React.useState(true);

  const refresh = React.useCallback(async () => {
    const res = await fetch("/api/departments");
    if (res.ok) {
      const data = await res.json();
      setDepartments(data.departments);
      setServices(data.services);
    }
  }, []);

  function openNewDept() {
    setEditingDept(null);
    setDeptName("");
    setDeptDesc("");
    setDeptModalOpen(true);
  }

  function openEditDept(d: DepartmentRecord) {
    setEditingDept(d);
    setDeptName(d.name);
    setDeptDesc(d.description ?? "");
    setDeptModalOpen(true);
  }

  async function handleSaveDept(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/departments", {
        method: editingDept ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "department",
          ...(editingDept ? { id: editingDept.id } : {}),
          name: deptName,
          description: deptDesc || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to save department");

      toast({
        title: editingDept ? "Department updated" : "Department created",
        variant: "success",
      });
      setDeptModalOpen(false);
      await refresh();
    } catch (err: unknown) {
      toast({
        title: "Save failed",
        description: err instanceof Error ? err.message : "Could not save",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteDept(id: string) {
    try {
      const res = await fetch(
        `/api/departments?kind=department&id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Delete failed");
      toast({ title: "Department deleted", variant: "success" });
      await refresh();
    } catch (err: unknown) {
      toast({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Could not delete",
        variant: "error",
      });
    }
  }

  function openNewService() {
    setEditingSvc(null);
    setSvcDeptId(departments[0]?.id ?? "");
    setSvcName("");
    setSvcDesc("");
    setSvcDuration("30");
    setSvcFee("120");
    setSvcActive(true);
    setSvcModalOpen(true);
  }

  function openEditService(s: HospitalServiceRecord) {
    setEditingSvc(s);
    setSvcDeptId(s.departmentId);
    setSvcName(s.name);
    setSvcDesc(s.description ?? "");
    setSvcDuration(String(s.durationMinutes));
    setSvcFee(String(s.fee));
    setSvcActive(s.isActive);
    setSvcModalOpen(true);
  }

  async function handleSaveService(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/departments", {
        method: editingSvc ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "service",
          ...(editingSvc ? { id: editingSvc.id } : {}),
          departmentId: svcDeptId,
          name: svcName,
          description: svcDesc || null,
          durationMinutes: Number(svcDuration),
          fee: Number(svcFee),
          isActive: svcActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to save service");

      toast({
        title: editingSvc ? "Service updated" : "Service created",
        variant: "success",
      });
      setSvcModalOpen(false);
      await refresh();
    } catch (err: unknown) {
      toast({
        title: "Save failed",
        description: err instanceof Error ? err.message : "Could not save",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteService(id: string) {
    try {
      const res = await fetch(
        `/api/departments?kind=service&id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Delete failed");
      toast({ title: "Service deleted", variant: "success" });
      await refresh();
    } catch (err: unknown) {
      toast({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Could not delete",
        variant: "error",
      });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Departments & Hospital Services
        </h1>
        <p className="text-sm text-slate-500">
          Create and manage clinical departments and their billable service
          catalogs.
        </p>
      </div>

      <Tabs defaultValue="departments">
        <TabsList>
          <TabsTrigger value="departments">
            Departments ({departments.length})
          </TabsTrigger>
          <TabsTrigger value="services">
            Hospital Services ({services.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="departments">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle>Clinical Departments</CardTitle>
                <CardDescription>
                  Organize physicians and patient services by specialty.
                </CardDescription>
              </div>
              <Button onClick={openNewDept}>
                <Plus className="h-4 w-4" />
                Add Department
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Department</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Doctors</TableHead>
                    <TableHead>Services</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {departments.map((dept) => (
                    <TableRow key={dept.id}>
                      <TableCell className="font-semibold text-slate-900">
                        {dept.name}
                      </TableCell>
                      <TableCell className="max-w-sm text-xs text-slate-600">
                        {dept.description ?? "—"}
                      </TableCell>
                      <TableCell>{dept.doctorCount}</TableCell>
                      <TableCell>{dept.services.length}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditDept(dept)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteDept(dept.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="services">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle>Hospital Services</CardTitle>
                <CardDescription>
                  Diagnostic procedures, consultations, and standard fees.
                </CardDescription>
              </div>
              <Button
                onClick={openNewService}
                disabled={departments.length === 0}
              >
                <Plus className="h-4 w-4" />
                Add Service
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Service Name</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Fee</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {services.map((svc) => (
                    <TableRow key={svc.id}>
                      <TableCell>
                        <div className="font-semibold text-slate-900">
                          {svc.name}
                        </div>
                        {svc.description && (
                          <div className="text-xs text-slate-500">
                            {svc.description}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="info">{svc.departmentName}</Badge>
                      </TableCell>
                      <TableCell>{svc.durationMinutes} min</TableCell>
                      <TableCell>{formatCurrency(svc.fee)}</TableCell>
                      <TableCell>
                        <Badge variant={svc.isActive ? "success" : "muted"}>
                          {svc.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditService(svc)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteService(svc.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Department Dialog */}
      <Dialog open={deptModalOpen} onOpenChange={setDeptModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingDept ? "Edit Department" : "New Department"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveDept} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="dept-name">Department Name</Label>
              <Input
                id="dept-name"
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                placeholder="e.g., Dermatology"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dept-desc">Description</Label>
              <Textarea
                id="dept-desc"
                value={deptDesc}
                onChange={(e) => setDeptDesc(e.target.value)}
                placeholder="Clinical scope and services..."
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeptModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Department
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Service Dialog */}
      <Dialog open={svcModalOpen} onOpenChange={setSvcModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingSvc ? "Edit Hospital Service" : "New Hospital Service"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveService} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Select value={svcDeptId} onValueChange={setSvcDeptId}>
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
            <div className="space-y-1.5">
              <Label htmlFor="svc-name">Service Name</Label>
              <Input
                id="svc-name"
                value={svcName}
                onChange={(e) => setSvcName(e.target.value)}
                placeholder="e.g., Cardiac Stress Test"
                required
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="svc-duration">Duration (min)</Label>
                <Input
                  id="svc-duration"
                  type="number"
                  min={5}
                  max={240}
                  value={svcDuration}
                  onChange={(e) => setSvcDuration(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="svc-fee">Fee (USD)</Label>
                <Input
                  id="svc-fee"
                  type="number"
                  min={0}
                  value={svcFee}
                  onChange={(e) => setSvcFee(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="svc-desc">Description</Label>
              <Textarea
                id="svc-desc"
                value={svcDesc}
                onChange={(e) => setSvcDesc(e.target.value)}
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={svcActive}
                onChange={(e) => setSvcActive(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              Service is active and bookable
            </label>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSvcModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Service
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
