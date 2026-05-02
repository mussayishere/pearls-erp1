"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import Modal from "@/components/Modal";

export default function PaymentHistory() {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [unpaidStudents, setUnpaidStudents] = useState([]);   // <-- now student‑level
  const [loading, setLoading] = useState(true);
  const [showRecord, setShowRecord] = useState(false);
  const [recordForm, setRecordForm] = useState({
    student_id: "",          // <-- we now select a student, not a specific fee
    amount: "",
    method: "cash",
    reference: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  // -------------------------------------------------------------
  //  FETCH PAYMENTS (no ambiguous join)
  // -------------------------------------------------------------
  const fetchPayments = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("fee_payments")
      .select("*")
      .order("receipt_date", { ascending: false })
      .limit(100);

    if (error) {
      setMessage({ text: "Error loading payments: " + error.message, type: "error" });
      setPayments([]);
      setLoading(false);
      return;
    }

    const enriched = await Promise.all(
      (data || []).map(async (p) => {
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

    setPayments(enriched);
    setLoading(false);
  }, []);

  // -------------------------------------------------------------
  //  FETCH UNPAID STUDENTS (aggregated by student)
  // -------------------------------------------------------------
  const fetchUnpaidFees = useCallback(async () => {
    // 1. Get all unpaid/partial/overdue fees
    const { data: fees, error } = await supabase
      .from("fees")
      .select("student_id, amount_due, amount_paid, month, due_date")
      .or("status.eq.unpaid,status.eq.partial,status.eq.overdue")
      .order("due_date");   // oldest first → when paying we pick the first one

    if (error || !fees) return;

    // 2. Group by student_id
    const grouped = {};
    fees.forEach((f) => {
      if (!grouped[f.student_id]) {
        grouped[f.student_id] = {
          student_id: f.student_id,
          total_due: 0,
          total_paid: 0,
          oldest_fee_id: f.id,       // first in ordered list = oldest
          months: [],
        };
      }
      grouped[f.student_id].total_due += Number(f.amount_due);
      grouped[f.student_id].total_paid += Number(f.amount_paid || 0);
      grouped[f.student_id].months.push(f.month);
    });

    // 3. Fetch student names
    const ids = Object.keys(grouped);
    const nameMap = {};
    if (ids.length > 0) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", ids);
      (profiles || []).forEach((p) => {
        nameMap[p.id] = p.full_name;
      });
    }

    // 4. Build final list with names and the oldest fee ID
    const enriched = Object.values(grouped).map((row) => ({
      ...row,
      student_name: nameMap[row.student_id] || "Unknown",
      fee_id: row.oldest_fee_id,          // will be used when submitting
    }));

    setUnpaidStudents(enriched);
  }, []);

  useEffect(() => {
    fetchPayments();
    fetchUnpaidFees();
  }, [fetchPayments, fetchUnpaidFees]);

  // -------------------------------------------------------------
  //  RECORD PAYMENT (apply to oldest unpaid fee of the student)
  // -------------------------------------------------------------
async function handleRecordPayment() {
  setMessage({ text: "", type: "" });

  if (!recordForm.student_id || !recordForm.amount) {
    setMessage({ text: "Select a student and enter amount.", type: "error" });
    return;
  }

  const amountPaid = parseFloat(recordForm.amount);
  if (isNaN(amountPaid) || amountPaid <= 0) {
    setMessage({ text: "Enter a valid amount.", type: "error" });
    return;
  }

  setSubmitting(true);

  // Dynamically find the OLDEST unpaid fee for this student right now
  const { data: oldestFee, error: feeErr } = await supabase
    .from("fees")
    .select("*")
    .eq("student_id", recordForm.student_id)
    .or("status.eq.unpaid,status.eq.partial,status.eq.overdue")
    .order("due_date", { ascending: true })   // oldest first
    .limit(1)
    .single();

  if (feeErr || !oldestFee) {
    setMessage({ text: "No unpaid fee found for this student.", type: "error" });
    setSubmitting(false);
    return;
  }

  const newPaid = (Number(oldestFee.amount_paid) || 0) + amountPaid;
  const newStatus = newPaid >= oldestFee.amount_due ? "paid" : "partial";
  const receiptNumber = `REC-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

  const { error: payErr } = await supabase.from("fee_payments").insert({
    fee_id: oldestFee.id,                    // <-- always the oldest unpaid fee
    student_id: oldestFee.student_id,
    amount: amountPaid,
    method: recordForm.method,
    reference_number: recordForm.reference || null,
    receipt_number: receiptNumber,
    receipt_date: new Date().toISOString(),
    received_by: user?.id || null,
    received_by_email: user?.email || null,
  });

  if (payErr) {
    setMessage({ text: "Error recording payment: " + payErr.message, type: "error" });
    setSubmitting(false);
    return;
  }

  const { error: updateErr } = await supabase
    .from("fees")
    .update({ amount_paid: newPaid, status: newStatus, paid_at: new Date().toISOString() })
    .eq("id", oldestFee.id);

  setMessage({
    text: updateErr
      ? "Payment saved, but fee status update failed."
      : "Payment recorded successfully!",
    type: updateErr ? "error" : "success",
  });

  setShowRecord(false);
  setRecordForm({ student_id: "", amount: "", method: "cash", reference: "" });
  setSubmitting(false);
  fetchPayments();
  fetchUnpaidFees();
}

  function downloadReceipt(p) {
    const lines = [
      `Receipt No: ${p.receipt_number}`,
      `Student: ${p.student_name}`,
      `Month: ${p.fee_month}`,
      `Amount: PKR ${Number(p.amount).toLocaleString()}`,
      `Method: ${p.method}`,
      `Date: ${p.receipt_date ? new Date(p.receipt_date).toLocaleString() : ""}`,
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `receipt-${p.receipt_number}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white font-[family-name:var(--font-display)]">
          Payment History
        </h1>
        <button
          onClick={() => setShowRecord(true)}
          className="bg-gold-500 text-royal-950 px-4 py-2 rounded-full text-sm font-semibold hover:bg-gold-400 transition"
        >
          Record Payment
        </button>
      </div>

      {message.text && (
        <div
          className={`mb-4 p-3 rounded-xl text-sm ${
            message.type === "error"
              ? "bg-red-900/20 border border-red-500/50 text-red-400"
              : "bg-green-900/20 border border-green-500/50 text-green-400"
          }`}
        >
          {message.text}
        </div>
      )}

      {loading ? (
        <p className="text-gold-200/60 text-sm p-4">Loading payments…</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-gold-400 text-xs uppercase">
                <th className="py-3 px-2">Receipt #</th>
                <th className="py-3 px-2">Student</th>
                <th className="py-3 px-2">Month</th>
                <th className="py-3 px-2">Amount</th>
                <th className="py-3 px-2">Method</th>
                <th className="py-3 px-2">Date</th>
                <th className="py-3 px-2"></th>
              </tr>
            </thead>
            <tbody>
              {payments.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-gold-200/40">
                    No payments recorded yet.
                  </td>
                </tr>
              )}
              {payments.map((p) => (
                <tr key={p.id} className="border-b border-white/5 hover:bg-white/5">
                  <td className="py-2 px-2 text-white font-mono text-xs">{p.receipt_number}</td>
                  <td className="py-2 px-2 text-white">{p.student_name || "—"}</td>
                  <td className="py-2 px-2 text-gold-200/80">{p.fee_month || "—"}</td>
                  <td className="py-2 px-2 text-gold-200/80">PKR {Number(p.amount).toLocaleString()}</td>
                  <td className="py-2 px-2 text-gold-200/80 capitalize">{p.method}</td>
                  <td className="py-2 px-2 text-gold-200/80 text-xs">
                    {p.receipt_date ? new Date(p.receipt_date).toLocaleDateString() : "—"}
                  </td>
                  <td className="py-2 px-2">
                    <button
                      onClick={() => downloadReceipt(p)}
                      className="text-blue-400 hover:text-blue-300 text-xs"
                    >
                      Receipt
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showRecord && (
        <Modal onClose={() => setShowRecord(false)}>
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-gold-400">Record Payment</h2>

            <div>
              <label className="text-gold-200 text-sm">Student</label>
              <select
                value={recordForm.student_id}
                onChange={(e) => setRecordForm({ ...recordForm, student_id: e.target.value })}
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
              >
                <option value="">Select student</option>
                {unpaidStudents.map((s) => (
                  <option key={s.student_id} value={s.student_id}>
                    {s.student_name} — Total Due: PKR {s.total_due.toLocaleString()} | Paid:{" "}
                    {s.total_paid.toLocaleString()}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-gold-200 text-sm">Amount (PKR)</label>
              <input
                type="number"
                value={recordForm.amount}
                onChange={(e) => setRecordForm({ ...recordForm, amount: e.target.value })}
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
              />
            </div>

            <div>
              <label className="text-gold-200 text-sm">Method</label>
              <select
                value={recordForm.method}
                onChange={(e) => setRecordForm({ ...recordForm, method: e.target.value })}
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
              >
                <option value="cash">Cash</option>
                <option value="bank">Bank Transfer</option>
                <option value="easypaisa">Easypaisa</option>
                <option value="jazzcash">JazzCash</option>
                <option value="online">Online</option>
                <option value="cheque">Cheque</option>
              </select>
            </div>

            <div>
              <label className="text-gold-200 text-sm">Reference # (optional)</label>
              <input
                type="text"
                value={recordForm.reference}
                onChange={(e) => setRecordForm({ ...recordForm, reference: e.target.value })}
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
              />
            </div>

            <button
              onClick={handleRecordPayment}
              disabled={submitting}
              className="w-full bg-gold-500 text-royal-950 py-2 rounded-full font-semibold hover:bg-gold-400 transition disabled:opacity-50"
            >
              {submitting ? "Saving…" : "Submit Payment"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}