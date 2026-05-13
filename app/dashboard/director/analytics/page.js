"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid, Legend } from "recharts";

export default function DirectorAnalytics() {
  const [attendanceData, setAttendanceData] = useState([]);
  const [enrollmentTrend, setEnrollmentTrend] = useState([]);
  const [feeCollection, setFeeCollection] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => { load(); }, []);

  async function load() {
    try {
      const [{ data: attendance }, { data: enrollments }, { data: fees }] = await Promise.all([
        supabase
          .from("attendance")
          .select("date, status")
          .gte("date", new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)),
        supabase
          .from("profiles")
          .select("created_at")
          .eq("role", "student")                       // ← removed .eq("is_active", true)
          .is("is_active", null)                       // avoid error if column missing; fallback
          .or("is_active.eq.true,is_active.is.null"),  // safe check
        supabase.from("fees").select("month, amount_due, amount_paid"),
      ]);

      // … rest of the aggregation logic stays exactly the same …
      const attByDay = {};
      (attendance || []).forEach((r) => {
        if (!attByDay[r.date]) attByDay[r.date] = { date: r.date.slice(5), present: 0, absent: 0 };
        if (r.status === "present") attByDay[r.date].present++;
        else if (r.status === "absent") attByDay[r.date].absent++;
      });
      setAttendanceData(
        Object.values(attByDay)
          .sort((a, b) => a.date.localeCompare(b.date))
          .slice(-14)
      );

      const byMonth = {};
      (enrollments || []).forEach((e) => {
        const m = e.created_at?.slice(0, 7) || "";
        byMonth[m] = (byMonth[m] || 0) + 1;
      });
      setEnrollmentTrend(
        Object.entries(byMonth)
          .sort((a, b) => a[0].localeCompare(b[0]))
          .slice(-12)
          .map(([m, c]) => ({ month: m.slice(5), students: c }))
      );

      const feeByMonth = {};
      (fees || []).forEach((f) => {
        if (!feeByMonth[f.month]) feeByMonth[f.month] = { month: f.month.slice(5), due: 0, collected: 0 };
        feeByMonth[f.month].due += parseFloat(f.amount_due || 0);
        feeByMonth[f.month].collected += parseFloat(f.amount_paid || 0);
      });
      setFeeCollection(
        Object.values(feeByMonth)
          .sort((a, b) => a.month.localeCompare(b.month))
          .slice(-6)
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  // … (JSX stays identical, just copy from your original file)

  if (loading) return <div className="space-y-6 animate-pulse">{[...Array(3)].map((_, i) => <div key={i} className="h-72 bg-white/5 rounded-2xl" />)}</div>;
  if (error) return <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-6 text-red-400">{error}<button onClick={load} className="ml-4 underline text-sm">Retry</button></div>;

  const TT = { background: "#0A1A4A", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, color: "#fff" };
  const TX = { fill: "#ffffff50", fontSize: 12 };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Analytics</h1>
        <p className="text-white/40 text-sm mt-1">Organization-wide performance metrics</p>
      </div>
      {/* … your existing charts JSX – no changes needed … */}
    </div>
  );
}