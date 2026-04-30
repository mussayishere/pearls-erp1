"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import Modal from "@/components/Modal";

export default function PaymentHistory() {
  const [payments, setPayments] = useState([]);
  const [fees, setFees] = useState([]);          // for selecting which challan to pay
  const [showRecord, setShowRecord] = useState(false);
  const [recordForm, setRecordForm] = useState({ fee_id: "", amount: "", method: "cash", reference: "" });
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchPayments();
    fetchUnpaidFees();
  }, []);

  async function fetchPayments() {
    const { data } = await supabase
      .from("fee_payments")
      .select("*, student:profiles(full_name), fee:fees(month), receiver:profiles!fee_payments_received_by_fkey(full_name)")
      .order("receipt_date", { ascending: false })
      .limit(50);
    setPayments(data || []);
  }

  async function fetchUnpaidFees() {
    const { data } = await supabase.from("fees").select("*, student:profiles(full_name)").or("status.eq.unpaid,status.eq.partial,status.eq.overdue");
    setFees(data || []);
  }

  async function handleRecordPayment() {
    if (!recordForm.fee_id || !recordForm.amount) { setMessage("Select a fee and enter amount."); return; }
    const { data: fee } = await supabase.from("fees").select("*").eq("id", recordForm.fee_id).single();
    const newPaid = (fee.amount_paid || 0) + parseFloat(recordForm.amount);
    const newStatus = newPaid >= fee.amount_due ? "paid" : "partial";

    const { error } = await supabase.from("fee_payments").insert({
      fee_id: recordForm.fee_id,
      student_id: fee.student_id,
      amount: parseFloat(recordForm.amount),
      method: recordForm.method,
      reference_number: recordForm.reference,
      receipt_number: `PEC-RCP-${Date.now()}`,
      received_by: (await supabase.auth.getUser()).data.user?.id,
    });

    if (!error) {
      await supabase.from("fees").update({ amount_paid: newPaid, status: newStatus, paid_at: new Date().toISOString() }).eq("id", recordForm.fee_id);
      setShowRecord(false);
      setRecordForm({ fee_id: "", amount: "", method: "cash", reference: "" });
      setMessage("Payment recorded!");
      fetchPayments(); fetchUnpaidFees();
    } else {
      setMessage("Error: " + error.message);
    }
  }

  function downloadReceipt(payment) {
    const csv = `Receipt No,${payment.receipt_number}\nStudent,${payment.student?.full_name}\nMonth,${payment.fee?.month}\nAmount,${payment.amount}\nMethod,${payment.method}\nDate,${new Date(payment.receipt_date).toLocaleString()}`;
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `receipt-${payment.receipt_number}.csv`; a.click(); URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white">Payment History</h1>
        <button onClick={() => setShowRecord(true)} className="bg-gold-500 text-royal-950 px-4 py-2 rounded-full text-sm font-semibold hover:bg-gold-400">Record Payment</button>
      </div>

      {message && <div className="mb-4 text-sm text-green-400">{message}</div>}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-white/10 text-gold-400 text-xs uppercase"><th>Receipt #</th><th>Student</th><th>Month</th><th>Amount</th><th>Method</th><th>Date</th><th>Actions</th></tr></thead>
          <tbody>
            {payments.map(p => (
              <tr key={p.id} className="border-b border-white/5 hover:bg-white/5">
                <td className="py-2 px-2 text-white font-mono text-xs">{p.receipt_number}</td>
                <td className="py-2 px-2 text-white">{p.student?.full_name}</td>
                <td className="py-2 px-2 text-gold-200/80">{p.fee?.month}</td>
                <td className="py-2 px-2 text-gold-200/80">{p.amount?.toLocaleString()}</td>
                <td className="py-2 px-2 text-gold-200/80">{p.method}</td>
                <td className="py-2 px-2 text-gold-200/80 text-xs">{new Date(p.receipt_date).toLocaleDateString()}</td>
                <td className="py-2 px-2"><button onClick={() => downloadReceipt(p)} className="text-blue-400 hover:text-blue-300 text-xs">Receipt</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showRecord && (
        <Modal onClose={() => setShowRecord(false)}>
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-gold-400">Record Payment</h2>
            <div>
              <label className="text-gold-200 text-sm">Fee / Challan</label>
              <select value={recordForm.fee_id} onChange={e => setRecordForm({...recordForm, fee_id: e.target.value})} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1">
                <option value="">Select fee</option>
                {fees.map(f => <option key={f.id} value={f.id}>{f.student?.full_name} — {f.month} (Due: {f.amount_due}, Paid: {f.amount_paid||0})</option>)}
              </select>
            </div>
            <div>
              <label className="text-gold-200 text-sm">Amount</label>
              <input type="number" value={recordForm.amount} onChange={e => setRecordForm({...recordForm, amount: e.target.value})} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1" />
            </div>
            <div>
              <label className="text-gold-200 text-sm">Method</label>
              <select value={recordForm.method} onChange={e => setRecordForm({...recordForm, method: e.target.value})} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1">
                <option value="cash">Cash</option>
                <option value="bank">Bank</option>
                <option value="easypaisa">Easypaisa</option>
                <option value="jazzcash">JazzCash</option>
                <option value="online">Online</option>
              </select>
            </div>
            <div>
              <label className="text-gold-200 text-sm">Reference #</label>
              <input type="text" value={recordForm.reference} onChange={e => setRecordForm({...recordForm, reference: e.target.value})} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1" />
            </div>
            <button onClick={handleRecordPayment} className="w-full bg-gold-500 text-royal-950 py-2 rounded-full font-semibold">Submit Payment</button>
          </div>
        </Modal>
      )}
    </div>
  );
}