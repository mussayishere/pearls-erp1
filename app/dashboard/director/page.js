"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function DirectorDashboard() {
  const [stats, setStats] = useState({
    students: 0,
    teachers: 0,
    revenue: 0,
    applications: 0,
  });
  const [institutionStats, setInstStats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      // Count total students
      const { count: studentCount } = await supabase
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "student");

      // Count teachers
      const { count: teacherCount } = await supabase
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "teacher");

      // Total revenue (sum of income - expense)
      const { data: finance } = await supabase.from("finance_entries").select("amount, type");
      let totalRev = 0;
      if (finance) {
        totalRev = finance.reduce((sum, entry) => {
          if (entry.type === "income" || entry.type === "profit") return sum + parseFloat(entry.amount);
          if (entry.type === "expense" || entry.type === "loss") return sum - parseFloat(entry.amount);
          return sum;
        }, 0);
      }

      // Pending applications
      const { count: appCount } = await supabase
        .from("applications")
        .select("*", { count: "exact", head: true })
        .eq("status", "new");

      setStats({
        students: studentCount || 0,
        teachers: teacherCount || 0,
        revenue: totalRev,
        applications: appCount || 0,
      });

      // Institution breakdown
      const { data: insts } = await supabase.from("institutions").select("id, name, slug");
      if (insts) {
        const promises = insts.map(async (inst) => {
          const { count: studs } = await supabase
            .from("profiles")
            .select("*", { count: "exact", head: true })
            .eq("role", "student")
            .eq("primary_institution", inst.id);
          const { count: teach } = await supabase
            .from("profiles")
            .select("*", { count: "exact", head: true })
            .eq("role", "teacher")
            .eq("primary_institution", inst.id);
          return { ...inst, students: studs || 0, teachers: teach || 0 };
        });
        setInstStats(await Promise.all(promises));
      }
      setLoading(false);
    }
    fetchData();
  }, []);

  if (loading) return <div className="text-gold-200/60">Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6 font-[family-name:var(--font-display)]">Overview</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon="🎓" label="Total Students" value={stats.students} />
        <StatCard icon="👩‍🏫" label="Teachers" value={stats.teachers} />
        <StatCard icon="💰" label="Net Revenue (PKR)" value={stats.revenue.toLocaleString()} />
        <StatCard icon="📝" label="New Applications" value={stats.applications} />
      </div>

      <h2 className="text-xl font-semibold text-white mb-4 font-[family-name:var(--font-display)]">Institution Breakdown</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {institutionStats.map((inst) => (
          <div key={inst.id} className="bg-royal-900/30 border border-white/10 rounded-2xl p-5 hover:border-gold-500/30 transition">
            <h3 className="text-white font-semibold">{inst.name}</h3>
            <div className="flex gap-4 text-sm text-gold-200/60 mt-2">
              <span>Students: <strong className="text-gold-400">{inst.students}</strong></span>
              <span>Teachers: <strong className="text-gold-400">{inst.teachers}</strong></span>
            </div>
          </div>
        ))}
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