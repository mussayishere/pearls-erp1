"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export default function AdminOverview() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    students: 0,
    teachers: 0,
    revenue: 0,
    applications: 0,
  });
  const [institutionName, setInstitutionName] = useState("");
  const [loading, setLoading] = useState(true);
  const [instId, setInstId] = useState(null);

  // Refresh counts based on institution ID
  const refreshCounts = useCallback(async (institutionId) => {
    // Students
    let studentQuery = supabase
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("role", "student");
    if (institutionId) studentQuery = studentQuery.eq("primary_institution", institutionId);
    const { count: students } = await studentQuery;

    // Teachers
    let teacherQuery = supabase
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("role", "teacher");
    if (institutionId) teacherQuery = teacherQuery.eq("primary_institution", institutionId);
    const { count: teachers } = await teacherQuery;

    // Revenue
let financeQuery = supabase.from("finance_entries").select("amount, type");
if (institutionId) {
  financeQuery = financeQuery.eq("institution_id", institutionId);
}
const { data: finance } = await financeQuery;
let revenue = 0;
if (finance) {
  revenue = finance.reduce((sum, entry) => {
    if (entry.type === "income") return sum + parseFloat(entry.amount);
    if (entry.type === "expense") return sum - parseFloat(entry.amount);
    return sum;
  }, 0);
}

    // Applications (new)
    let appQuery = supabase
      .from("applications")
      .select("*", { count: "exact", head: true })
      .eq("status", "new");
    const { count: applications } = await appQuery;

    setStats({
      students: students || 0,
      teachers: teachers || 0,
      revenue,
      applications: applications || 0,
    });
  }, []);

  useEffect(() => {
    if (!user) return;

    let cancelled = false;
    let channel;

    const init = async () => {
      // 1. Get admin's primary institution
      const { data: profile } = await supabase
        .from("profiles")
        .select("primary_institution")
        .eq("id", user.id)
        .single();

      const institutionId = profile?.primary_institution || null;
      if (cancelled) return;
      setInstId(institutionId);

      // 2. Institution name
      if (institutionId) {
        const { data: inst } = await supabase
          .from("institutions")
          .select("name")
          .eq("id", institutionId)
          .single();
        if (!cancelled) setInstitutionName(inst?.name || "Your Institution");
      } else {
        if (!cancelled) setInstitutionName("All Institutions");
      }

      // 3. Fetch initial counts
      await refreshCounts(institutionId);

      // 4. Set up realtime listeners with a unique channel name
      const channelName = `admin-overview-${user.id}`;
      channel = supabase
        .channel(channelName)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "profiles",
            filter: institutionId
              ? `primary_institution=eq.${institutionId}`
              : undefined,
          },
          () => refreshCounts(institutionId)
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "finance_entries",
            filter: institutionId
              ? `institution_id=eq.${institutionId}`
              : undefined,
          },
          () => refreshCounts(institutionId)
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "applications" },
          () => refreshCounts(institutionId)
        )
        .subscribe();

      if (!cancelled) setLoading(false);
    };

    init();

    return () => {
      cancelled = true;
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [user, refreshCounts]);

  if (loading) return <div className="text-gold-200/60 p-6">Loading…</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-2 font-[family-name:var(--font-display)]">
        Admin Overview
      </h1>
      <p className="text-gold-200/60 text-sm mb-6">{institutionName}</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
  <StatCard icon="🎓" label="Students" value={stats.students} />
  <StatCard icon="👩‍🏫" label="Teachers" value={stats.teachers} />
  <StatCard icon="📝" label="New Applications" value={stats.applications} />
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