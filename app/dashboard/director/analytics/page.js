"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

export default function Analytics() {
  const [loading, setLoading] = useState(true);

  // All data defaults to at least one item with zero values
  const [revenueData, setRevenueData] = useState([
    { month: "No Data", revenue: 0, expense: 0 },
  ]);
  const [profitData, setProfitData] = useState([
    { month: "No Data", profit: 0 },
  ]);
  const [growthData, setGrowthData] = useState([
    { year: "No Data", students: 0 },
  ]);
  const [funnelData, setFunnelData] = useState([
    { stage: "New", count: 0 },
    { stage: "Reviewed", count: 0 },
    { stage: "Accepted", count: 0 },
    { stage: "Admitted", count: 0 },
  ]);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  async function fetchAnalytics() {
    try {
      // 1. Finance data
      const { data: finance } = await supabase
        .from("finance_entries")
        .select("created_at, type, amount");

      if (finance && finance.length > 0) {
        const monthlyMap = {};

        finance.forEach((entry) => {
          const month = entry.created_at?.substring(0, 7);
          if (!month) return;

          if (!monthlyMap[month]) {
            monthlyMap[month] = { month, revenue: 0, expense: 0 };
          }

          const amt = parseFloat(entry.amount) || 0;
          if (entry.type === "income") monthlyMap[month].revenue += amt;
          if (entry.type === "expense") monthlyMap[month].expense += amt;
        });

        const sortedMonths = Object.keys(monthlyMap).sort();
        if (sortedMonths.length > 0) {
          const revArray = sortedMonths.map((m) => ({
            month: m,
            revenue: Math.round(monthlyMap[m].revenue / 1000) || 0,
            expense: Math.round(monthlyMap[m].expense / 1000) || 0,
          }));
          const profArray = sortedMonths.map((m) => ({
            month: m,
            profit: Math.round((monthlyMap[m].revenue - monthlyMap[m].expense) / 1000) || 0,
          }));
          setRevenueData(revArray);
          setProfitData(profArray);
        }
      }

      // 2. Student growth
      const { data: students } = await supabase
        .from("profiles")
        .select("created_at")
        .eq("role", "student");

      if (students && students.length > 0) {
        const yearCounts = {};
        students.forEach((s) => {
          const year = new Date(s.created_at).getFullYear();
          if (!year) return;
          yearCounts[year] = (yearCounts[year] || 0) + 1;
        });

        const sortedYears = Object.keys(yearCounts).sort();
        if (sortedYears.length > 0) {
          const growth = sortedYears.map((y) => ({
            year: y,
            students: yearCounts[y],
          }));
          setGrowthData(growth);
        }
      }

      // 3. Application funnel
      const { data: apps } = await supabase
        .from("applications")
        .select("status");

      if (apps && apps.length > 0) {
        const statusCounts = { new: 0, under_review: 0, accepted: 0, admitted: 0 };
        apps.forEach((a) => {
          if (statusCounts.hasOwnProperty(a.status)) {
            statusCounts[a.status]++;
          }
        });

        setFunnelData([
          { stage: "New", count: statusCounts.new },
          { stage: "Reviewed", count: statusCounts.under_review },
          { stage: "Accepted", count: statusCounts.accepted },
          { stage: "Admitted", count: statusCounts.admitted },
        ]);
      }
    } catch (err) {
      console.error("Analytics fetch error:", err);
      // Stay with default zero data on error
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return <div className="text-gold-200/60 p-10">Loading analytics…</div>;
  }

  // Use max funnel count for bar width
  const maxFunnel = Math.max(...funnelData.map((f) => f.count), 1);

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6 font-[family-name:var(--font-display)]">
        Analytics
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue vs Expense */}
        <div className="bg-royal-900/30 border border-white/10 rounded-2xl p-5">
          <h3 className="text-gold-400 text-sm uppercase tracking-wider mb-4">
            Revenue vs Expense (PKR '000)
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
              <XAxis dataKey="month" stroke="#F4E4BC80" fontSize={12} />
              <YAxis stroke="#F4E4BC80" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0A1A4A",
                  border: "1px solid #D4AF3733",
                  borderRadius: "12px",
                }}
              />
              <Legend />
              <Line type="monotone" dataKey="revenue" stroke="#D4AF37" strokeWidth={2} name="Revenue" />
              <Line type="monotone" dataKey="expense" stroke="#E8743D" strokeWidth={2} name="Expense" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Profit Bar */}
        <div className="bg-royal-900/30 border border-white/10 rounded-2xl p-5">
          <h3 className="text-gold-400 text-sm uppercase tracking-wider mb-4">
            Monthly Profit / Loss (PKR '000)
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={profitData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
              <XAxis dataKey="month" stroke="#F4E4BC80" fontSize={12} />
              <YAxis stroke="#F4E4BC80" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0A1A4A",
                  border: "1px solid #D4AF3733",
                  borderRadius: "12px",
                }}
              />
              <Bar dataKey="profit" fill="#D4AF37" radius={[4, 4, 0, 0]} name="Profit" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Student Growth */}
        <div className="bg-royal-900/30 border border-white/10 rounded-2xl p-5">
          <h3 className="text-gold-400 text-sm uppercase tracking-wider mb-4">
            Student Growth (by year)
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={growthData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
              <XAxis dataKey="year" stroke="#F4E4BC80" fontSize={12} />
              <YAxis stroke="#F4E4BC80" fontSize={12} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0A1A4A",
                  border: "1px solid #D4AF3733",
                  borderRadius: "12px",
                }}
              />
              <Line
                type="monotone"
                dataKey="students"
                stroke="#3BB4E5"
                strokeWidth={2}
                dot={{ r: 5 }}
                name="Students"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Application Funnel */}
        <div className="bg-royal-900/30 border border-white/10 rounded-2xl p-5">
          <h3 className="text-gold-400 text-sm uppercase tracking-wider mb-4">
            Admission Funnel
          </h3>
          <div className="space-y-2">
            {funnelData.map((item) => (
              <div key={item.stage} className="flex items-center gap-3">
                <span className="text-gold-200/60 w-20 text-xs">{item.stage}</span>
                <div className="flex-1 h-5 bg-royal-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gold-500/70 rounded-full transition-all duration-500"
                    style={{ width: `${(item.count / maxFunnel) * 100}%` }}
                  />
                </div>
                <span className="text-white text-sm w-10 text-right">{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}