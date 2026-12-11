import { Suspense } from "react";
import { requireSession } from "@/lib/rbac";
import { DashboardShell } from "@/modules/appointments/components/DashboardShell";

async function AuthenticatedLayoutShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();

  return (
    <DashboardShell user={session.user} isMocked={session.isMocked}>
      {children}
    </DashboardShell>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-slate-500">
          Loading CareGrid HMS workspace...
        </div>
      }
    >
      <AuthenticatedLayoutShell>{children}</AuthenticatedLayoutShell>
    </Suspense>
  );
}
