"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function DashboardFallback() {
  const router = useRouter();
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const redirectBasedOnRole = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      const { data: profile, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (error) {
        setErrorMsg("Could not load your profile. Please try logging in again.");
        return;
      }

      const role = profile?.role;
      const map = {
        director: "/dashboard/director",
        admin: "/dashboard/admin",
        principal: "/dashboard/principal",
        teacher: "/dashboard/teacher",
        student: "/dashboard/student",
      };

      if (map[role]) {
        router.push(map[role]);
      } else {
        setErrorMsg("Your account does not have a valid role. Contact the administrator.");
      }
    };

    redirectBasedOnRole();
  }, [router]);

  if (errorMsg) {
    return (
      <main className="min-h-screen bg-royal-950 flex flex-col items-center justify-center p-6 text-center">
        <p className="text-red-400 text-lg mb-4">{errorMsg}</p>
        <button
          onClick={() => router.push("/login")}
          className="bg-gold-500 text-royal-950 px-6 py-2 rounded-full font-semibold"
        >
          Back to Login
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-royal-950 flex items-center justify-center">
      <p className="text-gold-200/60">Redirecting to your dashboard…</p>
    </main>
  );
}