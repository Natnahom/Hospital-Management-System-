import { Badge } from "@/components/ui/badge";
import type { AppointmentStatus } from "@/db/schema/appointments";

const STATUS_CONFIG: Record<
  AppointmentStatus,
  {
    label: string;
    variant: "warning" | "info" | "danger" | "success" | "muted";
  }
> = {
  PENDING: { label: "Pending", variant: "warning" },
  CONFIRMED: { label: "Confirmed", variant: "info" },
  REJECTED: { label: "Rejected", variant: "danger" },
  COMPLETED: { label: "Completed", variant: "success" },
  CANCELLED: { label: "Cancelled", variant: "muted" },
  NO_SHOW: { label: "No Show", variant: "danger" },
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const config = STATUS_CONFIG[status] ?? {
    label: status,
    variant: "muted" as const,
  };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
