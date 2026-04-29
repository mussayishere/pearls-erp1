"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export default function PrincipalDashboard() {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState({
    students: 0,
    teachers: 0,
    applications: 0,
    attendance: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    // Placeholder – dynamic version coming soon
    setStats({ students: 350, teachers: 28, applications: 12, attendance: 88 });
    setLoading(false);
  }, [user]);

  if (loading) return <div className="text-gold-200/60 p-6">Loading…</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-2 font-[family-name:var(--font-display)]">
        Principal Overview
      </h1>
      <p className="text-gold-200/60 text-sm mb-6">{profile?.primary_institution || "Your Institution"}</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="🎓" label="Students" value={stats.students} />
        <StatCard icon="👩‍🏫" label="Teachers" value={stats.teachers} />
        <StatCard icon="📝" label="Pending Applications" value={stats.applications} />
        <StatCard icon="📅" label="Attendance %" value={`${stats.attendance}%`} />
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