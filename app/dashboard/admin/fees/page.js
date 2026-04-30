"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import Modal from "@/components/Modal";

export default function PaymentHistory() {
  const [payments, setPayments] = useState([]);
  const [unpaidFees, setUnpaidFees] = useState([]);
  const [showRecord, setShowRecord] = useState(false);
  const [recordForm, setRecordForm] = useState({
    fee_id: "",
    amount: "",
    method: "cash",
    reference: "",
  });
  const [message, setMessage] = useState({ text: "", type: "" });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchPayments();
    fetchUnpaidFees();
  }, []);

  async function fetchPayments() {
    setLoading(true);
    const { data, error } = await supabase
      .from("fee_payments")
      .select("*, student:profiles(full_name), fee:fees(month)")
      .order("receipt_date", { ascending: false })
      .limit(100);

    if (error) {
      setMessage({ text: "Could not load payments: " + error.message, type: "error" });
    } else {
      setPayments(data || []);
    }
    setLoading(false);
  }

  async function fetchUnpaidFees() {
    const { data, error } = await supabase
      .from("fees")
      .select("*, student:profiles(full_name)")
      .or("status.eq.unpaid,status.eq.partial,status.eq.overdue")
      .order("month");

    if (error) {
      console.error("Failed to fetch fees:", error);
    } else {
      setUnpaidFees(data || []);
    }
  }

  async function handleRecordPayment() {
    setMessage({ text: "", type: "" });

    if (!recordForm.fee_id || !recordForm.amount) {
      setMessage({ text: "Select a fee and enter an amount.", type: "error" });
      return;
    }

    const amountPaid = parseFloat(recordForm.amount);
    if (isNaN(amountPaid) || amountPaid <= 0) {
      setMessage({ text: "Enter a valid amount.", type: "error" });
      return;
    }

    // Get the fee row to compute new status
    const { data: fee, error: feeErr } = await supabase
      .from("fees")
      .select("*")
      .eq("id", recordForm.fee_id)
      .single();

    if (feeErr || !fee) {
      setMessage({ text: "Fee record not found.", type: "error" });
      return;
    }

    const newPaid = (fee.amount_paid || 0) + amountPaid;
    const newStatus = newPaid >= fee.amount_due ? "paid" : "partial";

    // Get current user info for the receiver
    const { data: { user } } = await supabase.auth.getUser();

    // Generate unique receipt number
    const receiptNumber = `REC-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    // Insert payment record (includes email to avoid join issues)
    const { error: payErr } = await supabase.from("fee_payments").insert({
      fee_id: recordForm.fee_id,
      student_id: fee.student_id,
      amount: amountPaid,
      method: recordForm.method,
      reference_number: recordForm.reference || null,
      receipt_number: receiptNumber,
      received_by: user?.id,
      received_by_email: user?.email,   // store email directly
    });

    if (payErr) {
      setMessage({ text: "Error recording payment: " + payErr.message, type: "error" });
      return;
    }

    // Update the fee record
    const { error: updateErr } = await supabase
      .from("fees")
      .update({
        amount_paid: newPaid,
        status: newStatus,
        paid_at: new Date().toISOString(),
      })
      .eq("id", recordForm.fee_id);

    if (updateErr) {
      setMessage({ text: "Payment saved, but fee update failed: " + updateErr.message, type: "error" });
    } else {
      setMessage({ text: "Payment recorded successfully!", type: "success" });
    }

    setShowRecord(false);
    setRecordForm({ fee_id: "", amount: "", method: "cash", reference: "" });
    fetchPayments();
    fetchUnpaidFees();
  }

  function downloadReceipt(payment) {
    const lines = [
      `Receipt No: ${payment.receipt_number}`,
      `Student: ${payment.student?.full_name || ""}`,
      `Month: ${payment.fee?.month || ""}`,
      `Amount: PKR ${payment.amount?.toLocaleString()}`,
      `Method: ${payment.method}`,
      `Date: ${new Date(payment.receipt_date).toLocaleString()}`,
      `Received by: ${payment.received_by_email || ""}`,
    ];
    const csv = lines.join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `receipt-${payment.receipt_number}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white">Payment History</h1>
        <button
          onClick={() => setShowRecord(true)}
          className="bg-gold-500 text-royal-950 px-4 py-2 rounded-full text-sm font-semibold hover:bg-gold-400"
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
        <p className="text-gold-200/60">Loading payments…</p>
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
                <th className="py-3 px-2">Actions</th>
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
                  <td className="py-2 px-2 text-white">{p.student?.full_name}</td>
                  <td className="py-2 px-2 text-gold-200/80">{p.fee?.month}</td>
                  <td className="py-2 px-2 text-gold-200/80">PKR {p.amount?.toLocaleString()}</td>
                  <td className="py-2 px-2 text-gold-200/80">{p.method}</td>
                  <td className="py-2 px-2 text-gold-200/80 text-xs">
                    {new Date(p.receipt_date).toLocaleDateString()}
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

      {/* Record Payment Modal */}
      {showRecord && (
        <Modal onClose={() => setShowRecord(false)}>
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-gold-400">Record Payment</h2>

            <div>
              <label className="text-gold-200 text-sm">Fee / Challan</label>
              <select
                value={recordForm.fee_id}
                onChange={(e) => setRecordForm({ ...recordForm, fee_id: e.target.value })}
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
              >
                <option value="">Select fee</option>
                {unpaidFees.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.student?.full_name} — {f.month} (Due: {f.amount_due?.toLocaleString()}, Paid:{" "}
                    {f.amount_paid?.toLocaleString() || 0})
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
                <option value="bank">Bank</option>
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
              className="w-full bg-gold-500 text-royal-950 py-2 rounded-full font-semibold"
            >
              Submit Payment
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}