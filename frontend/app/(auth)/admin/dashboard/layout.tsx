import type { ReactNode } from "react";
import Dashboard from "@/components/admin/Dashboard";

export const instant = false;

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <Dashboard>{children}</Dashboard>;
}