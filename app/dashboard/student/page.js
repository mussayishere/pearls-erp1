"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export default function StudentDashboard() {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState({ attendancePct: 0, feesDue: 0, totalDue: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    fetchStats();
  }, [user]);

  async function fetchStats() {
    setLoading(true);
    setError("");
    try {
      const currentMonth = new Date().toISOString().slice(0, 7);
      const startDate = `${currentMonth}-01`;
      const lastDay = new Date(
        new Date(currentMonth).getFullYear(),
        new Date(currentMonth).getMonth() + 1,
        0
      )
        .toISOString()
        .split("T")[0];

      const { data: attendance, error: attErr } = await supabase
        .from("attendance")
        .select("status")
        .eq("student_id", user.id)
        .gte("date", startDate)
        .lte("date", lastDay);
      if (attErr) throw attErr;

      const total = (attendance || []).length;
      const present = (attendance || []).filter((a) => a.status === "present" || a.status === "late").length;
      const attendancePct = total > 0 ? Math.round((present / total) * 100) : 0;

      const { data: fees, error: feeErr } = await supabase
        .from("fees")
        .select("amount_due, amount_paid")
        .eq("student_id", user.id)
        .neq("status", "paid");
      if (feeErr) throw feeErr;

      let feesDue = 0;
      (fees || []).forEach((f) => {
        feesDue += (Number(f.amount_due) || 0) - (Number(f.amount_paid) || 0);
      });

      setStats({ attendancePct, feesDue, monthRecords: total });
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
        Welcome, {profile?.full_name || "Student"}!
      </h1>
      <p className="text-gold-200/60 text-sm mb-6">Here's your at‑a‑glance overview.</p>

      {error && (
        <div className="mb-4 bg-red-900/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">{error}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard
          icon="📅"
          label="Attendance This Month"
          value={`${stats.attendancePct}%`}
          color={stats.attendancePct >= 75 ? "text-green-400" : "text-red-400"}
        />
        <StatCard
          icon="💰"
          label="Outstanding Fees (PKR)"
          value={stats.feesDue > 0 ? stats.feesDue.toLocaleString() : "ZERO"}
          color={stats.feesDue > 0 ? "text-red-400" : "text-green-400"}
        />
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color = "text-white" }) {
  return (
    <div className="bg-royal-900/30 border border-white/10 rounded-2xl p-5 hover:border-gold-500/30 transition">
      <div className="flex items-center justify-between mb-3">
        <span className="text-2xl">{icon}</span>
      </div>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
      <p className="text-gold-200/60 text-sm mt-1">{label}</p>
    </div>
  );
}
