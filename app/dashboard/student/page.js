"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export default function StudentDashboard() {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState({
    attendance: 0,
    feesDue: 0,
    upcomingExams: 0,
    unreadNotes: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    // Placeholder fetch – will be replaced with real data later
    setStats({ attendance: 92, feesDue: 15000, upcomingExams: 2, unreadNotes: 3 });
    setLoading(false);
  }, [user]);

  if (loading) return <div className="text-gold-200/60 p-6">Loading…</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-2 font-[family-name:var(--font-display)]">
        Welcome, {profile?.full_name || "Student"}!
      </h1>
      <p className="text-gold-200/60 text-sm mb-6">Here's your at‑a‑glance overview.</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="📅" label="Attendance %" value={`${stats.attendance}%`} />
        <StatCard icon="💰" label="Fees Due (PKR)" value={stats.feesDue.toLocaleString()} />
        <StatCard icon="📝" label="Upcoming Exams" value={stats.upcomingExams} />
        <StatCard icon="📚" label="New Notes" value={stats.unreadNotes} />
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