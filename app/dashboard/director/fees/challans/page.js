"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import CustomSelect from "@/components/CustomSelect";
import Modal from "@/components/Modal";
import { useToast } from "@/contexts/ToastContext";

const STATUS_COLORS = { unpaid: "bg-red-500/20 text-red-400", paid: "bg-green-500/20 text-green-400", partial: "bg-yellow-500/20 text-yellow-400", cancelled: "bg-white/10 text-white/40" };
const PAGE_SIZE = 20;

export default function DirectorChallans() {
  const toast = useToast();
  const [challans, setChallans] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [students, setStudents] = useState([]);
  const [feeStructures, setFeeStructures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [instFilter, setInstFilter] = useState("");
  const [page, setPage] = useState(0);
  const [form, setForm] = useState({ student_id: "", fee_structure_id: "", institution_id: "", due_date: "", amount: "", month: "" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: insts }, { data: chal }, { data: studs }, { data: structs }] = await Promise.all([
        supabase.from("institutions").select("id,name").eq("is_active", true),
        supabase.from("fee_challans").select("*,profiles(full_name),institutions(name),fee_structures(name)").order("created_at", { ascending: false }).limit(500),
        supabase.from("profiles").select("id,full_name,primary_institution").eq("role", "student").eq("is_active", true).order("full_name"),
        supabase.from("fee_structures").select("id,name,amount"),
      ]);
      setInstitutions(insts || []);
      setChallans(chal || []);
      setStudents(studs || []);
      setFeeStructures(structs || []);
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function generate() {
    if (!form.student_id || !form.due_date || !form.amount) { toast.error("Student, due date and amount required."); return; }
    setSaving(true);
    try {
      const { error } = await supabase.from("fee_challans").insert({
        student_id: form.student_id,
        fee_structure_id: form.fee_structure_id || null,
        institution_id: form.institution_id || null,
        due_date: form.due_date,
        amount: parseFloat(form.amount),
        month: form.month || null,
        status: "unpaid",
      });
      if (error) throw error;
      toast.success("Challan generated.");
      setShowModal(false);
      setForm({ student_id: "", fee_structure_id: "", institution_id: "", due_date: "", amount: "", month: "" });
      load();
    } catch (e) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  const filtered = challans.filter(c => {
    if (statusFilter && c.status !== statusFilter) return false;
    if (instFilter && c.institution_id !== instFilter) return false;
    return true;
  });
  const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Fee Challans</h1>
          <p className="text-white/40 text-sm mt-1">{filtered.length} challans</p>
        </div>
        <button onClick={() => setShowModal(true)} className="px-4 py-2.5 bg-gold-500/20 hover:bg-gold-500/30 border border-gold-500/30 text-gold-300 rounded-xl text-sm font-medium transition">
          + Generate Challan
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="w-40">
          <CustomSelect value={statusFilter} onChange={v => { setStatusFilter(v); setPage(0); }} options={[{ value: "", label: "All Status" }, { value: "unpaid", label: "Unpaid" }, { value: "paid", label: "Paid" }, { value: "partial", label: "Partial" }, { value: "cancelled", label: "Cancelled" }]} />
        </div>
        <div className="w-52">
          <CustomSelect value={instFilter} onChange={v => { setInstFilter(v); setPage(0); }} options={[{ value: "", label: "All Institutions" }, ...institutions.map(i => ({ value: i.id, label: i.name }))]} />
        </div>
      </div>

      {showModal && (
        <Modal onClose={() => setShowModal(false)}>
          <h2 className="text-white font-semibold text-lg mb-4">Generate Challan</h2>
          <div className="space-y-3">
            <div>
              <label className="text-white/40 text-xs mb-1 block">Student *</label>
              <CustomSelect value={form.student_id} onChange={v => setForm(f => ({ ...f, student_id: v }))} options={[{ value: "", label: "Select student…" }, ...students.map(s => ({ value: s.id, label: s.full_name }))]} />
            </div>
            <div>
              <label className="text-white/40 text-xs mb-1 block">Fee Structure</label>
              <CustomSelect value={form.fee_structure_id} onChange={v => {
                const s = feeStructures.find(f => f.id === v);
                setForm(f => ({ ...f, fee_structure_id: v, amount: s ? String(s.amount) : f.amount }));
              }} options={[{ value: "", label: "Custom" }, ...feeStructures.map(s => ({ value: s.id, label: `${s.name} — PKR ${s.amount}` }))]} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-white/40 text-xs mb-1 block">Amount (PKR) *</label>
                <input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none" />
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Due Date *</label>
                <input type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none" />
              </div>
            </div>
            <div>
              <label className="text-white/40 text-xs mb-1 block">Month (optional)</label>
              <input type="month" value={form.month} onChange={e => setForm(f => ({ ...f, month: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none" />
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl border border-white/10 text-white/60 text-sm transition">Cancel</button>
              <button onClick={generate} disabled={saving} className="flex-1 py-2.5 rounded-xl bg-gold-500/20 border border-gold-500/30 text-gold-300 text-sm font-medium transition disabled:opacity-50">
                {saving ? "Generating…" : "Generate"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10">
                {["Student", "Institution", "Amount", "Due Date", "Month", "Status"].map(h => (
                  <th key={h} className="text-left px-5 py-3 text-white/40 font-medium whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? [...Array(6)].map((_, i) => (
                <tr key={i}><td colSpan={6} className="px-5 py-3"><div className="h-4 bg-white/5 rounded animate-pulse" /></td></tr>
              )) : paginated.length === 0 ? (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-white/30">No challans found</td></tr>
              ) : paginated.map(c => (
                <tr key={c.id} className="hover:bg-white/5 transition">
                  <td className="px-5 py-3 text-white font-medium">{c.profiles?.full_name || "—"}</td>
                  <td className="px-5 py-3 text-white/50">{c.institutions?.name || "—"}</td>
                  <td className="px-5 py-3 font-mono font-semibold text-gold-300">PKR {parseFloat(c.amount).toLocaleString()}</td>
                  <td className="px-5 py-3 text-white/60 font-mono text-xs">{c.due_date}</td>
                  <td className="px-5 py-3 text-white/50">{c.month || "—"}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_COLORS[c.status] || STATUS_COLORS.unpaid}`}>{c.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-white/5">
            <p className="text-white/40 text-xs">Page {page + 1} of {totalPages}</p>
            <div className="flex gap-2">
              <button disabled={page === 0} onClick={() => setPage(p => p - 1)} className="px-3 py-1.5 rounded-lg text-xs bg-white/5 text-white/60 hover:bg-white/10 disabled:opacity-30 transition">Prev</button>
              <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)} className="px-3 py-1.5 rounded-lg text-xs bg-white/5 text-white/60 hover:bg-white/10 disabled:opacity-30 transition">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
