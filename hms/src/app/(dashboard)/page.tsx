import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireSession, ROLE_DASHBOARD_PATHS } from "@/lib/rbac";

async function RoleRedirector(): Promise<React.ReactNode> {
  const session = await requireSession();
  redirect(ROLE_DASHBOARD_PATHS[session.user.role]);
  return null;
}

export default function DashboardIndexPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-slate-500">
          Routing to your role workspace...
        </div>
      }
    >
      <RoleRedirector />
    </Suspense>
  );
}
