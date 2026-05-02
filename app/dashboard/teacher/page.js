"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export default function TeacherDashboard() {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState({ sections: 0, students: 0, todayMarked: false });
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
      const { data: sections, error: secErr } = await supabase
        .from("sections")
        .select("id")
        .eq("class_teacher_id", user.id);
      if (secErr) throw secErr;

      const sectionIds = (sections || []).map((s) => s.id);
      let studentCount = 0;

      if (sectionIds.length > 0) {
        const { count, error: stuErr } = await supabase
          .from("student_enrollments")
          .select("*", { count: "exact", head: true })
          .in("section_id", sectionIds);
        if (stuErr) throw stuErr;
        studentCount = count || 0;
      }

      const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
      let todayMarked = false;
      if (sectionIds.length > 0) {
        const { count: attCount } = await supabase
          .from("attendance")
          .select("*", { count: "exact", head: true })
          .in("section_id", sectionIds)
          .eq("date", today);
        todayMarked = (attCount || 0) > 0;
      }

      setStats({ sections: sectionIds.length, students: studentCount, todayMarked });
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
        Welcome, {profile?.full_name || "Teacher"}!
      </h1>
      <p className="text-gold-200/60 text-sm mb-6">Your classes and tasks at a glance.</p>

      {error && (
        <div className="mb-4 bg-red-900/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">{error}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon="🏫" label="My Sections" value={stats.sections} />
        <StatCard icon="🎓" label="My Students" value={stats.students} />
        <StatCard
          icon={stats.todayMarked ? "✅" : "⚠️"}
          label="Today's Attendance"
          value={stats.todayMarked ? "Marked" : "Pending"}
          highlight={!stats.todayMarked}
        />
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, highlight = false }) {
  return (
    <div className={`bg-royal-900/30 border rounded-2xl p-5 hover:border-gold-500/30 transition ${highlight ? "border-yellow-500/40" : "border-white/10"}`}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-2xl">{icon}</span>
      </div>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-gold-200/60 text-sm mt-1">{label}</p>
    </div>
  );
}
