import type { ReactNode } from "react";
import DashboardQueryProvider from "@/components/Dashboard/DashboardQueryProvider";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <DashboardQueryProvider>{children}</DashboardQueryProvider>;
}
