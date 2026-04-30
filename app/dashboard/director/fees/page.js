"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function FeeDashboard() {
  const [kpis, setKpis] = useState({
    todayCollection: 0,
    todayCount: 0,
    monthCollection: 0,
    totalOutstanding: 0,
    overdueStudents: 0,
  });
  const [monthlyTrend, setMonthlyTrend] = useState([]);

  useEffect(() => {
    const fetchKpis = async () => {
      const today = new Date().toISOString().split("T")[0];

      const { data: todayPay } = await supabase
        .from("fee_payments")
        .select("amount")
        .gte("receipt_date", today + "T00:00:00")
        .lte("receipt_date", today + "T23:59:59")
        .eq("is_void", false);
      const todayTotal = todayPay?.reduce((s, p) => s + Number(p.amount), 0) || 0;
      const todayCount = todayPay?.length || 0;

      const firstDay = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0];
      const { data: monthPay } = await supabase
        .from("fee_payments")
        .select("amount")
        .gte("receipt_date", firstDay)
        .eq("is_void", false);
      const monthTotal = monthPay?.reduce((s, p) => s + Number(p.amount), 0) || 0;

      const { data: fees } = await supabase.from("fees").select("amount_due, amount_paid");
      const outstanding = fees?.reduce((s, f) => s + (Number(f.amount_due) - Number(f.amount_paid || 0)), 0) || 0;

      const { count: overdue } = await supabase
        .from("fees")
        .select("*", { count: "exact", head: true })
        .eq("status", "overdue");

      setKpis({
        todayCollection: todayTotal,
        todayCount,
        monthCollection: monthTotal,
        totalOutstanding: outstanding,
        overdueStudents: overdue || 0,
      });
    };

    const fetchTrend = async () => {
      const { data: allPay } = await supabase
        .from("fee_payments")
        .select("amount, receipt_date")
        .eq("is_void", false)
        .order("receipt_date");

      if (!allPay) return;
      const monthlyMap = {};
      allPay.forEach((p) => {
        const month = p.receipt_date?.substring(0, 7);
        if (month) monthlyMap[month] = (monthlyMap[month] || 0) + Number(p.amount);
      });
      const months = Object.keys(monthlyMap).sort().slice(-12);
      setMonthlyTrend(months.map((m) => ({ month: m, collection: monthlyMap[m] })));
    };

    fetchKpis();
    fetchTrend();
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6">Fee Management Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <KpiCard label="Today's Collection" value={`PKR ${kpis.todayCollection.toLocaleString()}`} sub={`${kpis.todayCount} txn`} color="text-green-400" />
        <KpiCard label="This Month" value={`PKR ${kpis.monthCollection.toLocaleString()}`} color="text-gold-400" />
        <KpiCard label="Outstanding" value={`PKR ${kpis.totalOutstanding.toLocaleString()}`} color="text-red-400" />
        <KpiCard label="Overdue Students" value={kpis.overdueStudents} color="text-orange-400" />
        <KpiCard label="Net Revenue" value={`PKR ${(kpis.monthCollection - kpis.totalOutstanding).toLocaleString()}`} color="text-blue-400" />
      </div>

      <div className="bg-royal-900/30 border border-white/10 rounded-2xl p-5">
        <h2 className="text-lg font-semibold text-gold-400 mb-4">Monthly Collection</h2>
        {monthlyTrend.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={monthlyTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
              <XAxis dataKey="month" stroke="#F4E4BC80" fontSize={12} />
              <YAxis stroke="#F4E4BC80" fontSize={12} />
              <Tooltip />
              <Bar dataKey="collection" fill="#D4AF37" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : <p className="text-gold-200/60">No data yet.</p>}
      </div>
    </div>
  );
}

function KpiCard({ label, value, sub, color }) {
  return (
    <div className="bg-royal-900/30 border border-white/10 rounded-2xl p-5">
      <p className="text-gold-200/60 text-sm">{label}</p>
      <p className={`text-xl font-bold ${color}`}>{value}</p>
      {sub && <p className="text-xs text-gold-200/50 mt-1">{sub}</p>}
    </div>
  );
}