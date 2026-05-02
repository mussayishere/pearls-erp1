"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export default function PrincipalDashboard() {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState({ students: 0, teachers: 0, applications: 0, attendancePct: 0 });
  const [institutionName, setInstitutionName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user || !profile) return;
    fetchStats();
  }, [user, profile]);

  async function fetchStats() {
    setLoading(true);
    setError("");
    try {
      const instId = profile?.primary_institution;

      if (instId) {
        const { data: inst } = await supabase
          .from("institutions")
          .select("name")
          .eq("id", instId)
          .single();
        setInstitutionName(inst?.name || "");
      }

      const [studRes, teachRes, appRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("*", { count: "exact", head: true })
          .eq("role", "student")
          .eq("primary_institution", instId),
        supabase
          .from("profiles")
          .select("*", { count: "exact", head: true })
          .eq("role", "teacher")
          .eq("primary_institution", instId),
        supabase
          .from("applications")
          .select("*", { count: "exact", head: true })
          .eq("status", "new"),
      ]);

      if (studRes.error) throw studRes.error;
      if (teachRes.error) throw teachRes.error;

      // Today's attendance percentage across all sections in this institution
      const today = new Date().toISOString().split("T")[0];
      const { count: presentCount } = await supabase
        .from("attendance")
        .select("*", { count: "exact", head: true })
        .eq("date", today)
        .eq("status", "present");
      const { count: totalCount } = await supabase
        .from("attendance")
        .select("*", { count: "exact", head: true })
        .eq("date", today);
      const attendancePct = totalCount > 0 ? Math.round(((presentCount || 0) / totalCount) * 100) : 0;

      setStats({
        students: studRes.count || 0,
        teachers: teachRes.count || 0,
        applications: appRes.count || 0,
        attendancePct,
      });
    } catch (err) {
      setError("Could not load dashboard data.");
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <div className="text-gold-200/60 p-6">Loading…</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-2 font-[family-name:var(--font-display)]">
        Principal Overview
      </h1>
      <p className="text-gold-200/60 text-sm mb-6">{institutionName}</p>

      {error && (
        <div className="mb-4 bg-red-900/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">{error}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="🎓" label="Students" value={stats.students} />
        <StatCard icon="👩‍🏫" label="Teachers" value={stats.teachers} />
        <StatCard icon="📝" label="Pending Applications" value={stats.applications} />
        <StatCard icon="📅" label="Today's Attendance" value={`${stats.attendancePct}%`} />
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }) {
  return (
    <div className="bg-royal-900/30 border border-white/10 rounded-2xl p-5 hover:border-gold-500/30 transition">
      <div className="flex items-center justify-between mb-3">
        <span className="text-2xl">{icon}</span>
      </div>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-gold-200/60 text-sm mt-1">{label}</p>
    </div>
  );
}
