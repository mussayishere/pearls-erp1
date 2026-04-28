"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export default function AdminFees() {
  const { user } = useAuth();
  const [fees, setFees] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [formData, setFormData] = useState({
    student_id: "",
    month: new Date().toISOString().slice(0,7),
    amount_due: "",
    due_date: new Date().toISOString().slice(0,10),
  });
  const [addError, setAddError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    if (!user) return;
    fetchData();
  }, [user]);

  async function fetchData() {
    // Get admin's primary institution
    const { data: profile } = await supabase
      .from("profiles")
      .select("primary_institution")
      .eq("id", user.id)
      .single();
    const instId = profile?.primary_institution;

    // Fetch fees
    let feeQuery = supabase
      .from("fees")
      .select("*, student:profiles(full_name)");
    if (instId) feeQuery = feeQuery.eq("institution_id", instId);
    const { data: feeData } = await feeQuery.order("month", { ascending: false });
    setFees(feeData || []);

    // Fetch students list for the dropdown
    let studentQuery = supabase
      .from("profiles")
      .select("id, full_name")
      .eq("role", "student");
    if (instId) studentQuery = studentQuery.eq("primary_institution", instId);
    const { data: studentData } = await studentQuery.order("full_name");
    setStudents(studentData || []);

    setLoading(false);
  }

  async function handleAddFee(e) {
    e.preventDefault();
    setAddError("");
    if (!formData.student_id || !formData.amount_due) {
      setAddError("Select a student and enter an amount.");
      return;
    }
    // Determine institution_id from admin's profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("primary_institution")
      .eq("id", user.id)
      .single();

    const { error } = await supabase.from("fees").insert({
      student_id: formData.student_id,
      month: formData.month,
      amount_due: parseFloat(formData.amount_due),
      due_date: formData.due_date,
      institution_id: profile?.primary_institution || null,
    });

    if (error) {
      setAddError(error.message);
    } else {
      setShowAdd(false);
      setFormData({ student_id: "", month: new Date().toISOString().slice(0,7), amount_due: "", due_date: new Date().toISOString().slice(0,10) });
      setSuccessMsg("Fee record added.");
      fetchData();
    }
  }

  if (loading) return <div className="text-gold-200/60 p-6">Loading fees…</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white font-[family-name:var(--font-display)]">Fees</h1>
        <button onClick={() => setShowAdd(true)} className="bg-gold-500 text-royal-950 px-4 py-2 rounded-full text-sm font-semibold hover:bg-gold-400 transition">
          Add Fee
        </button>
      </div>
      {successMsg && <div className="mb-4 bg-green-900/20 border border-green-500/50 rounded-xl p-3 text-green-300 text-sm">{successMsg}</div>}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-gold-400 text-xs uppercase">
              <th className="py-3 px-4">Student</th>
              <th className="py-3 px-4">Month</th>
              <th className="py-3 px-4">Due</th>
              <th className="py-3 px-4">Paid</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody>
            {fees.map((f) => (
              <tr key={f.id} className="border-b border-white/5 hover:bg-white/5">
                <td className="py-3 px-4 text-white">{f.student?.full_name || "—"}</td>
                <td className="py-3 px-4 text-gold-200/80">{f.month}</td>
                <td className="py-3 px-4 text-gold-200/80">{f.amount_due}</td>
                <td className="py-3 px-4 text-gold-200/80">{f.amount_paid || 0}</td>
                <td className="py-3 px-4">
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    f.status === 'paid' ? 'bg-green-900/30 text-green-400' :
                    f.status === 'overdue' ? 'bg-red-900/30 text-red-400' :
                    'bg-gold-500/20 text-gold-400'
                  }`}>{f.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showAdd && (
        <Modal onClose={() => setShowAdd(false)}>
          <form onSubmit={handleAddFee} className="space-y-4">
            <h2 className="text-xl font-bold text-gold-400 mb-4">Add Fee</h2>
            {addError && <div className="bg-red-900/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">{addError}</div>}
            <div>
              <label className="text-gold-200 text-sm">Student</label>
              <select value={formData.student_id} onChange={(e) => setFormData({...formData, student_id: e.target.value})} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1" required>
                <option value="">Select student…</option>
                {students.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-gold-200 text-sm">Month</label>
              <input type="month" value={formData.month} onChange={(e) => setFormData({...formData, month: e.target.value})} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1" required />
            </div>
            <div>
              <label className="text-gold-200 text-sm">Amount Due</label>
              <input type="number" value={formData.amount_due} onChange={(e) => setFormData({...formData, amount_due: e.target.value})} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1" required />
            </div>
            <div>
              <label className="text-gold-200 text-sm">Due Date</label>
              <input type="date" value={formData.due_date} onChange={(e) => setFormData({...formData, due_date: e.target.value})} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1" required />
            </div>
            <button type="submit" className="w-full bg-gold-500 text-royal-950 py-3 rounded-full font-semibold hover:bg-gold-400">Save</button>
          </form>
        </Modal>
      )}
    </div>
  );
}

function Modal({ onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-royal-800 border border-gold-500/20 rounded-3xl p-8 max-w-md w-full mx-4" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex justify-end">
          <button onClick={onClose} className="text-gold-400 hover:text-gold-300">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}