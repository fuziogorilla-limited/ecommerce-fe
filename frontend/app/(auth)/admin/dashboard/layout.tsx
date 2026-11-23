import { Suspense } from "react";
import Dashboard from "@/components/admin/Dashboard";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Dashboard>{children}</Dashboard>
    </Suspense>
  );
}