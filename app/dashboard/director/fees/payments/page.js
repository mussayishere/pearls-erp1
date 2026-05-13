"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import CustomSelect from "@/components/CustomSelect";
import Modal from "@/components/Modal";
import { useToast } from "@/contexts/ToastContext";

const PAGE_SIZE = 25;
const METHODS = ["cash", "bank_transfer", "cheque", "online"];

export default function DirectorPayments() {
  const toast = useToast();
  const [payments, setPayments] = useState([]);
  const [challans, setChallans] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [instFilter, setInstFilter] = useState("");
  const [page, setPage] = useState(0);
  const [form, setForm] = useState({ challan_id: "", amount: "", payment_date: new Date().toISOString().slice(0, 10), method: "cash", reference: "", remarks: "" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: insts }, { data: pmts }, { data: chal }] = await Promise.all([
        supabase.from("institutions").select("id,name").eq("is_active", true),
        supabase.from("fee_payments").select("*,fee_challans(amount,profiles(full_name),institutions(name))").order("payment_date", { ascending: false }).limit(500),
        supabase.from("fee_challans").select("id,amount,profiles(full_name)").eq("status", "unpaid").order("due_date"),
      ]);
      setInstitutions(insts || []);
      setPayments(pmts || []);
      setChallans(chal || []);
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function record() {
    if (!form.challan_id || !form.amount) { toast.error("Challan and amount required."); return; }
    setSaving(true);
    try {
      const { error: pmtErr } = await supabase.from("fee_payments").insert({
        challan_id: form.challan_id,
        amount: parseFloat(form.amount),
        payment_date: form.payment_date,
        method: form.method,
        reference: form.reference || null,
        remarks: form.remarks || null,
      });
      if (pmtErr) throw pmtErr;

      const challan = challans.find(c => c.id === form.challan_id);
      if (challan && parseFloat(form.amount) >= parseFloat(challan.amount)) {
        await supabase.from("fee_challans").update({ status: "paid" }).eq("id", form.challan_id);
      } else {
        await supabase.from("fee_challans").update({ status: "partial" }).eq("id", form.challan_id);
      }

      toast.success("Payment recorded.");
      setShowModal(false);
      setForm({ challan_id: "", amount: "", payment_date: new Date().toISOString().slice(0, 10), method: "cash", reference: "", remarks: "" });
      load();
    } catch (e) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  const filtered = payments.filter(p => {
    if (instFilter && p.fee_challans?.institutions?.id !== instFilter) return false;
    return true;
  });
  const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const totalCollected = filtered.reduce((s, p) => s + parseFloat(p.amount || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Payment History</h1>
          <p className="text-white/40 text-sm mt-1">PKR {totalCollected.toLocaleString()} collected · {filtered.length} transactions</p>
        </div>
        <button onClick={() => setShowModal(true)} className="px-4 py-2.5 bg-gold-500/20 hover:bg-gold-500/30 border border-gold-500/30 text-gold-300 rounded-xl text-sm font-medium transition">
          + Record Payment
        </button>
      </div>

      <div className="w-52">
        <CustomSelect value={instFilter} onChange={v => { setInstFilter(v); setPage(0); }} options={[{ value: "", label: "All Institutions" }, ...institutions.map(i => ({ value: i.id, label: i.name }))]} />
      </div>

      {showModal && (
        <Modal onClose={() => setShowModal(false)}>
          <h2 className="text-white font-semibold text-lg mb-4">Record Payment</h2>
          <div className="space-y-3">
            <div>
              <label className="text-white/40 text-xs mb-1 block">Challan *</label>
              <CustomSelect value={form.challan_id} onChange={v => {
                const c = challans.find(x => x.id === v);
                setForm(f => ({ ...f, challan_id: v, amount: c ? String(c.amount) : f.amount }));
              }} options={[{ value: "", label: "Select challan…" }, ...challans.map(c => ({ value: c.id, label: `${c.profiles?.full_name} — PKR ${c.amount}` }))]} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-white/40 text-xs mb-1 block">Amount (PKR) *</label>
                <input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none" />
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Date</label>
                <input type="date" value={form.payment_date} onChange={e => setForm(f => ({ ...f, payment_date: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none" />
              </div>
            </div>
            <div>
              <label className="text-white/40 text-xs mb-1 block">Method</label>
              <CustomSelect value={form.method} onChange={v => setForm(f => ({ ...f, method: v }))} options={METHODS.map(m => ({ value: m, label: m.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase()) }))} />
            </div>
            <div>
              <label className="text-white/40 text-xs mb-1 block">Reference</label>
              <input value={form.reference} onChange={e => setForm(f => ({ ...f, reference: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none" placeholder="Cheque/transaction no." />
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl border border-white/10 text-white/60 text-sm transition">Cancel</button>
              <button onClick={record} disabled={saving} className="flex-1 py-2.5 rounded-xl bg-gold-500/20 border border-gold-500/30 text-gold-300 text-sm font-medium transition disabled:opacity-50">
                {saving ? "Saving…" : "Record"}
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
                {["Student", "Institution", "Amount", "Date", "Method", "Reference"].map(h => (
                  <th key={h} className="text-left px-5 py-3 text-white/40 font-medium whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? [...Array(6)].map((_, i) => (
                <tr key={i}><td colSpan={6} className="px-5 py-3"><div className="h-4 bg-white/5 rounded animate-pulse" /></td></tr>
              )) : paginated.length === 0 ? (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-white/30">No payments recorded yet</td></tr>
              ) : paginated.map(p => (
                <tr key={p.id} className="hover:bg-white/5 transition">
                  <td className="px-5 py-3 text-white font-medium">{p.fee_challans?.profiles?.full_name || "—"}</td>
                  <td className="px-5 py-3 text-white/50 text-xs">{p.fee_challans?.institutions?.name || "—"}</td>
                  <td className="px-5 py-3 font-mono font-semibold text-green-400">PKR {parseFloat(p.amount).toLocaleString()}</td>
                  <td className="px-5 py-3 text-white/60 font-mono text-xs">{p.payment_date}</td>
                  <td className="px-5 py-3 text-white/60 capitalize">{p.method?.replace(/_/g, " ")}</td>
                  <td className="px-5 py-3 text-white/40 font-mono text-xs">{p.reference || "—"}</td>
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
