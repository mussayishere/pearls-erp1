"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import Link from "next/link";

export default function FeesOverview() {
  const { profile } = useAuth();
  const [kpis, setKpis] = useState({
    totalDue: 0,
    totalCollected: 0,
    totalOutstanding: 0,
    overdueCount: 0,
    unpaidCount: 0,
  });
  const [recentPayments, setRecentPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchData();
  }, [profile]);

  async function fetchData() {
    setLoading(true);
    setError("");
    try {
      // ───────── KPIs ─────────
      let feesQuery = supabase
        .from("fees")
        .select("amount_due, amount_paid, status, due_date, student_id");
      if (profile?.primary_institution) {
        feesQuery = feesQuery.eq("institution_id", profile.primary_institution);
      }
      const { data: fees, error: feesErr } = await feesQuery;
      if (feesErr) throw feesErr;

      let totalDue = 0,
        totalCollected = 0;
      const today = new Date().toISOString().split("T")[0];

      // Use Sets to count unique students
      const unpaidStudentIds = new Set();
      const overdueStudentIds = new Set();

      (fees || []).forEach((f) => {
        totalDue += Number(f.amount_due) || 0;
        totalCollected += Number(f.amount_paid) || 0;

        if (f.status !== "paid") {
          unpaidStudentIds.add(f.student_id);
          // Overdue means the due date has passed and status != 'paid'
          if (f.due_date && f.due_date < today) {
            overdueStudentIds.add(f.student_id);
          }
        }
      });

      // ───────── Recent Payments (no ambiguous joins) ─────────
      let paymentsQuery = supabase
        .from("fee_payments")
        .select("*")
        .order("receipt_date", { ascending: false })
        .limit(10);

      if (profile?.primary_institution) {
        const { data: studentIds } = await supabase
          .from("profiles")
          .select("id")
          .eq("role", "student")
          .eq("primary_institution", profile.primary_institution);
        const ids = (studentIds || []).map((s) => s.id);
        if (ids.length > 0) {
          paymentsQuery = paymentsQuery.in("student_id", ids);
        } else {
          paymentsQuery = paymentsQuery.limit(0);
        }
      }

      const { data: payments, error: payErr } = await paymentsQuery;
      if (payErr) throw payErr;

      // Enrich manually with student name and fee month
      const enriched = await Promise.all(
        (payments || []).map(async (p) => {
          let studentName = "";
          let feeMonth = "";
          if (p.student_id) {
            const { data: stud } = await supabase
              .from("profiles")
              .select("full_name")
              .eq("id", p.student_id)
              .single();
            studentName = stud?.full_name || "";
          }
          if (p.fee_id) {
            const { data: fee } = await supabase
              .from("fees")
              .select("month")
              .eq("id", p.fee_id)
              .single();
            feeMonth = fee?.month || "";
          }
          return { ...p, student_name: studentName, fee_month: feeMonth };
        })
      );

      setKpis({
        totalDue,
        totalCollected,
        totalOutstanding: totalDue - totalCollected,
        overdueCount: overdueStudentIds.size,
        unpaidCount: unpaidStudentIds.size,
      });
      setRecentPayments(enriched);
    } catch (err) {
      setError("Failed to load fee data: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <div className="text-gold-200/60 p-6">Loading fees overview…</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6 font-[family-name:var(--font-display)]">
        Fees Overview
      </h1>

      {error && (
        <div className="mb-4 bg-red-900/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <KpiCard
          label="Total Billed"
          value={`PKR ${kpis.totalDue.toLocaleString()}`}
          color="text-gold-400"
        />
        <KpiCard
          label="Collected"
          value={`PKR ${kpis.totalCollected.toLocaleString()}`}
          color="text-green-400"
        />
        <KpiCard
          label="Outstanding"
          value={`PKR ${kpis.totalOutstanding.toLocaleString()}`}
          color="text-red-400"
        />
        <KpiCard label="Unpaid Challans" value={kpis.unpaidCount} color="text-yellow-400" />
        <KpiCard label="Overdue" value={kpis.overdueCount} color="text-orange-400" />
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <QuickLink
          href="/dashboard/admin/fees/challans"
          icon="📄"
          label="Generate Challans"
          desc="Create fee challans by class"
        />
        <QuickLink
          href="/dashboard/admin/fees/payments"
          icon="💳"
          label="Payment History"
          desc="View & record payments"
        />
        <QuickLink
          href="/dashboard/admin/fees/dues"
          icon="⚠️"
          label="Outstanding Dues"
          desc="Students with unpaid fees"
        />
      </div>

      {/* Recent payments */}
      <div className="bg-royal-900/20 border border-white/10 rounded-2xl p-5">
        <h2 className="text-lg font-semibold text-gold-400 mb-4">Recent Payments</h2>
        {recentPayments.length === 0 ? (
          <p className="text-gold-200/40 text-sm">No payments recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-gold-400 text-xs uppercase">
                  <th className="py-2 px-3">Receipt #</th>
                  <th className="py-2 px-3">Student</th>
                  <th className="py-2 px-3">Month</th>
                  <th className="py-2 px-3">Amount</th>
                  <th className="py-2 px-3">Method</th>
                  <th className="py-2 px-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {recentPayments.map((p) => (
                  <tr key={p.id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="py-2 px-3 text-white font-mono text-xs">
                      {p.receipt_number}
                    </td>
                    <td className="py-2 px-3 text-white">{p.student_name || "—"}</td>
                    <td className="py-2 px-3 text-gold-200/80">{p.fee_month || "—"}</td>
                    <td className="py-2 px-3 text-gold-200/80">
                      PKR {Number(p.amount).toLocaleString()}
                    </td>
                    <td className="py-2 px-3 text-gold-200/80 capitalize">{p.method}</td>
                    <td className="py-2 px-3 text-gold-200/80 text-xs">
                      {new Date(p.receipt_date).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function KpiCard({ label, value, color }) {
  return (
    <div className="bg-royal-900/30 border border-white/10 rounded-2xl p-4">
      <p className="text-gold-200/60 text-xs mb-1">{label}</p>
      <p className={`text-lg font-bold ${color}`}>{value}</p>
    </div>
  );
}

function QuickLink({ href, icon, label, desc }) {
  return (
    <Link
      href={href}
      className="bg-royal-900/30 border border-white/10 rounded-2xl p-5 hover:border-gold-500/40 transition group"
    >
      <div className="text-2xl mb-2">{icon}</div>
      <p className="text-white font-semibold group-hover:text-gold-300 transition">{label}</p>
      <p className="text-gold-200/50 text-xs mt-1">{desc}</p>
    </Link>
  );
}