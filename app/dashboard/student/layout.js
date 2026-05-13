"use client";
import DashboardLayout from "@/components/DashboardLayout";
export default function StudentLayout({ children }) {
  return <DashboardLayout role="student">{children}</DashboardLayout>;
}
