"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Link from "next/link";

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      // Only redirect if the user is exactly on /dashboard (fallback)
      if (pathname === "/dashboard") {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();

        const roleMap = {
          director: "/dashboard/director",
          admin: "/dashboard/admin",
          principal: "/dashboard/principal",
          teacher: "/dashboard/teacher",
          student: "/dashboard/student",
        };

        if (profile?.role && roleMap[profile.role]) {
          router.replace(roleMap[profile.role]);
        } else {
          // No valid role – show the fallback page
          setAuthorized(true);
        }
      } else {
        // Sub‑path (like /dashboard/admin) – just authorize
        setAuthorized(true);
      }
    };

    checkUser();
  }, [pathname, router]);

  if (!authorized) {
    return (
      <main className="min-h-screen bg-royal-950 flex items-center justify-center">
        <p className="text-gold-200/60">Loading…</p>
      </main>
    );
  }

  // Fixed cross for all dashboards
  return (
    <>
      <Link
        href="/"
        className="fixed top-4 right-4 z-50 text-gold-400 hover:text-gold-300 transition p-2 rounded-full hover:bg-white/5"
        aria-label="Go back to homepage"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </Link>
      {children}
    </>
  );
}