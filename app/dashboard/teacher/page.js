"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export default function TeacherDashboard() {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState({
    classes: 0,
    students: 0,
    pendingTasks: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    // Placeholder data
    setStats({ classes: 4, students: 120, pendingTasks: 3 });
    setLoading(false);
  }, [user]);

  if (loading) return <div className="text-gold-200/60 p-6">Loading…</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-2 font-[family-name:var(--font-display)]">
        Welcome, {profile?.full_name || "Teacher"}!
      </h1>
      <p className="text-gold-200/60 text-sm mb-6">Your classes and tasks at a glance.</p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon="🏫" label="My Classes" value={stats.classes} />
        <StatCard icon="🎓" label="My Students" value={stats.students} />
        <StatCard icon="📝" label="Pending Tasks" value={stats.pendingTasks} />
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