"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

const STATUS_STYLES = {
  paid: "bg-green-900/30 text-green-400 border-green-500/30",
  partial: "bg-yellow-900/30 text-yellow-400 border-yellow-500/30",
  unpaid: "bg-red-900/30 text-red-400 border-red-500/30",
  overdue: "bg-orange-900/30 text-orange-400 border-orange-500/30",
};

export default function StudentFees() {
  const { user } = useAuth();
  const [fees, setFees] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("challans");

  useEffect(() => {
    if (!user) return;
    fetchData();
  }, [user]);

  async function fetchData() {
    setLoading(true);
    setError("");
    try {
      const [feesResult, paymentsResult] = await Promise.all([
        supabase
          .from("fees")
          .select("id, month, amount_due, amount_paid, status, due_date, description")
          .eq("student_id", user.id)
          .order("due_date", { ascending: false }),
        supabase
          .from("fee_payments")
          .select("id, receipt_number, amount, method, receipt_date, fee:fees(month)")
          .eq("student_id", user.id)
          .order("receipt_date", { ascending: false }),
      ]);

      if (feesResult.error) throw feesResult.error;
      if (paymentsResult.error) throw paymentsResult.error;

      setFees(feesResult.data || []);
      setPayments(paymentsResult.data || []);
    } catch (err) {
      setError("Could not load fee data: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  const totalDue = fees.reduce((s, f) => s + (Number(f.amount_due) || 0), 0);
  const totalPaid = fees.reduce((s, f) => s + (Number(f.amount_paid) || 0), 0);
  const outstanding = totalDue - totalPaid;

  const getStatus = (f) => {
    const today = new Date().toISOString().split("T")[0];
    if (f.status === "paid") return "paid";
    if (f.due_date && f.due_date < today) return "overdue";
    return f.status || "unpaid";
  };

  if (loading) return <div className="text-gold-200/60 p-6">Loading fees…</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6 font-[family-name:var(--font-display)]">My Fees</h1>

      {error && (
        <div className="mb-4 bg-red-900/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">{error}</div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <SummaryCard label="Total Billed" value={`PKR ${totalDue.toLocaleString()}`} color="text-gold-400" />
        <SummaryCard label="Total Paid" value={`PKR ${totalPaid.toLocaleString()}`} color="text-green-400" />
        <SummaryCard
          label="Outstanding"
          value={outstanding > 0 ? `PKR ${outstanding.toLocaleString()}` : "Nil"}
          color={outstanding > 0 ? "text-red-400" : "text-green-400"}
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-5">
        {["challans", "payments"].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm capitalize transition ${
              activeTab === tab
                ? "bg-gold-500/20 text-gold-300 border border-gold-500/40"
                : "text-gold-200/50 hover:text-gold-300 hover:bg-white/5"
            }`}
          >
            {tab === "challans" ? "Fee Challans" : "Payment History"}
          </button>
        ))}
      </div>

      {activeTab === "challans" && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-gold-400 text-xs uppercase">
                <th className="py-3 px-4">Month</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Amount Due</th>
                <th className="py-3 px-4">Paid</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {fees.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-gold-200/40">No fee records found.</td>
                </tr>
              ) : (
                fees.map((f) => {
                  const status = getStatus(f);
                  return (
                    <tr key={f.id} className="border-b border-white/5 hover:bg-white/5">
                      <td className="py-3 px-4 text-white">{f.month || "—"}</td>
                      <td className="py-3 px-4 text-gold-200/80">{f.description || "—"}</td>
                      <td className="py-3 px-4 text-gold-200/80 text-xs">
                        {f.due_date ? new Date(f.due_date).toLocaleDateString() : "—"}
                      </td>
                      <td className="py-3 px-4 text-gold-200/80">
                        PKR {Number(f.amount_due || 0).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-gold-200/80">
                        PKR {Number(f.amount_paid || 0).toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs border capitalize ${
                            STATUS_STYLES[status] || STATUS_STYLES.unpaid
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "payments" && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-gold-400 text-xs uppercase">
                <th className="py-3 px-4">Receipt #</th>
                <th className="py-3 px-4">Month</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4">Date</th>
              </tr>
            </thead>
            <tbody>
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-gold-200/40">No payment records found.</td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="py-3 px-4 text-white font-mono text-xs">{p.receipt_number || "—"}</td>
                    <td className="py-3 px-4 text-gold-200/80">{p.fee?.month || "—"}</td>
                    <td className="py-3 px-4 text-green-400 font-medium">
                      PKR {Number(p.amount || 0).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-gold-200/80 capitalize">{p.method || "—"}</td>
                    <td className="py-3 px-4 text-gold-200/80 text-xs">
                      {p.receipt_date ? new Date(p.receipt_date).toLocaleDateString() : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value, color }) {
  return (
    <div className="bg-royal-900/30 border border-white/10 rounded-2xl p-4">
      <p className="text-gold-200/60 text-xs mb-1">{label}</p>
      <p className={`text-lg font-bold ${color}`}>{value}</p>
    </div>
  );
}
