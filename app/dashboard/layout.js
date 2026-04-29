"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase";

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
          setAuthorized(true); // fallback page will show
        }
      } else {
        setAuthorized(true); // sub‑path – just pass through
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

  // NO fixed cross here – each role layout adds its own cross in the topbar
  return <>{children}</>;
}