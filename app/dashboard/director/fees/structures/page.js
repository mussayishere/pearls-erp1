"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import Modal from "@/components/Modal";
import CustomSelect from "@/components/CustomSelect";
import { useToast } from "@/contexts/ToastContext";

export default function FeeStructures() {
  const toast = useToast();
  const [structures, setStructures] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [instFilter, setInstFilter] = useState("");
  const [form, setForm] = useState({ name: "", institution_id: "", frequency: "monthly", amount: "", academic_year: new Date().getFullYear() + "-" + (new Date().getFullYear() + 1), description: "" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: insts }, { data: structs, error }] = await Promise.all([
        supabase.from("institutions").select("id,name").eq("is_active", true),
        supabase.from("fee_structures").select("*,institutions(name)").order("created_at", { ascending: false }),
      ]);
      if (error) throw error;
      setInstitutions(insts || []);
      setStructures(structs || []);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function save() {
    if (!form.name || !form.amount) { toast.error("Name and amount are required."); return; }
    setSaving(true);
    try {
      const { error } = await supabase.from("fee_structures").insert({
        name: form.name,
        institution_id: form.institution_id || null,
        frequency: form.frequency,
        amount: parseFloat(form.amount),
        academic_year: form.academic_year,
        description: form.description || null,
      });
      if (error) throw error;
      toast.success("Fee structure created.");
      setShowModal(false);
      setForm({ name: "", institution_id: "", frequency: "monthly", amount: "", academic_year: new Date().getFullYear() + "-" + (new Date().getFullYear() + 1), description: "" });
      load();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(id) {
    if (!confirm("Delete this fee structure?")) return;
    const { error } = await supabase.from("fee_structures").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Deleted."); load(); }
  }

  const filtered = structures.filter(s => !instFilter || s.institution_id === instFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Fee Structures</h1>
          <p className="text-white/40 text-sm mt-1">Define fee heads and amounts per institution</p>
        </div>
        <button onClick={() => setShowModal(true)} className="px-4 py-2.5 bg-gold-500/20 hover:bg-gold-500/30 border border-gold-500/30 text-gold-300 rounded-xl text-sm font-medium transition">
          + New Structure
        </button>
      </div>

      <div className="w-52">
        <CustomSelect
          value={instFilter}
          onChange={setInstFilter}
          options={[{ value: "", label: "All Institutions" }, ...institutions.map(i => ({ value: i.id, label: i.name }))]}
        />
      </div>

      {showModal && (
        <Modal onClose={() => setShowModal(false)}>
          <h2 className="text-white font-semibold text-lg mb-4">New Fee Structure</h2>
          <div className="space-y-3">
            <div>
              <label className="text-white/40 text-xs mb-1 block">Name *</label>
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none" placeholder="e.g. Monthly Tuition Fee" />
            </div>
            <div>
              <label className="text-white/40 text-xs mb-1 block">Institution</label>
              <CustomSelect value={form.institution_id} onChange={v => setForm(f => ({ ...f, institution_id: v }))} options={[{ value: "", label: "All Institutions" }, ...institutions.map(i => ({ value: i.id, label: i.name }))]} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-white/40 text-xs mb-1 block">Frequency</label>
                <CustomSelect value={form.frequency} onChange={v => setForm(f => ({ ...f, frequency: v }))} options={[{ value: "monthly", label: "Monthly" }, { value: "quarterly", label: "Quarterly" }, { value: "annual", label: "Annual" }, { value: "one_time", label: "One-time" }]} />
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Amount (PKR) *</label>
                <input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none" placeholder="0" />
              </div>
            </div>
            <div>
              <label className="text-white/40 text-xs mb-1 block">Academic Year</label>
              <input value={form.academic_year} onChange={e => setForm(f => ({ ...f, academic_year: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none" placeholder="2025-2026" />
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl border border-white/10 text-white/60 text-sm hover:bg-white/5 transition">Cancel</button>
              <button onClick={save} disabled={saving} className="flex-1 py-2.5 rounded-xl bg-gold-500/20 border border-gold-500/30 text-gold-300 text-sm font-medium transition disabled:opacity-50">
                {saving ? "Saving…" : "Create"}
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
                {["Name", "Institution", "Frequency", "Amount", "Year", ""].map(h => (
                  <th key={h} className="text-left px-5 py-3 text-white/40 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? [...Array(5)].map((_, i) => (
                <tr key={i}><td colSpan={6} className="px-5 py-3"><div className="h-4 bg-white/5 rounded animate-pulse" /></td></tr>
              )) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-white/30">No fee structures yet. Create one above.</td></tr>
              ) : filtered.map(s => (
                <tr key={s.id} className="hover:bg-white/5 transition">
                  <td className="px-5 py-3 text-white font-medium">{s.name}</td>
                  <td className="px-5 py-3 text-white/60">{s.institutions?.name || "All"}</td>
                  <td className="px-5 py-3 text-white/60 capitalize">{s.frequency?.replace(/_/g, " ")}</td>
                  <td className="px-5 py-3 font-mono font-semibold text-gold-300">PKR {parseFloat(s.amount).toLocaleString()}</td>
                  <td className="px-5 py-3 text-white/50">{s.academic_year}</td>
                  <td className="px-5 py-3">
                    <button onClick={() => remove(s.id)} className="text-red-400/60 hover:text-red-400 text-xs transition">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
