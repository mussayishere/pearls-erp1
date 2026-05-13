"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import CustomSelect from "@/components/CustomSelect";
import Modal from "@/components/Modal";

const CATEGORIES = ["salary","utilities","maintenance","supplies","fee_income","donation","grant","transport","exam_fees","other"];

export default function DirectorFinance() {
  const [entries, setEntries] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [typeFilter, setTypeFilter] = useState("");
  const [instFilter, setInstFilter] = useState("");
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 20;

  const [form, setForm] = useState({ institution_id:"", type:"income", category:"", amount:"", description:"", entry_date:new Date().toISOString().slice(0,10), reference:"" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: insts }, { data: fin, error: fe }] = await Promise.all([
        supabase.from("institutions").select("id,name"),
        supabase.from("finance_entries").select("*,institutions(name)").order("entry_date",{ascending:false}).limit(500),
      ]);
      if(fe) throw fe;
      setInstitutions(insts||[]);
      setEntries(fin||[]);
    } catch(e){ setError(e.message); }
    finally{ setLoading(false); }
  },[]);

  useEffect(()=>{ load(); },[load]);

  async function save() {
    if(!form.category||!form.amount||!form.entry_date){ setError("Category, amount and date are required."); return; }
    setSaving(true); setError(null);
    try {
      const { error:e } = await supabase.from("finance_entries").insert({
        institution_id: form.institution_id||null,
        type: form.type,
        category: form.category,
        amount: parseFloat(form.amount),
        description: form.description||null,
        entry_date: form.entry_date,
        reference: form.reference||null,
      });
      if(e) throw e;
      setShowForm(false);
      setForm({ institution_id:"", type:"income", category:"", amount:"", description:"", entry_date:new Date().toISOString().slice(0,10), reference:"" });
      load();
    } catch(e){ setError(e.message); }
    finally{ setSaving(false); }
  }

  const filtered = entries.filter(e=>{
    if(typeFilter && e.type!==typeFilter) return false;
    if(instFilter && e.institution_id!==instFilter) return false;
    return true;
  });

  const paginated = filtered.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length/PAGE_SIZE);

  const totalIncome  = filtered.filter(e=>e.type==="income").reduce((s,e)=>s+parseFloat(e.amount),0);
  const totalExpense = filtered.filter(e=>e.type==="expense").reduce((s,e)=>s+parseFloat(e.amount),0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Finance</h1>
          <p className="text-white/40 text-sm mt-1">All income and expense entries</p>
        </div>
        <button onClick={()=>setShowForm(true)} className="px-4 py-2.5 bg-gold-500/20 hover:bg-gold-500/30 border border-gold-500/30 text-gold-300 rounded-xl text-sm font-medium transition">
          + Add Entry
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label:"Total Income",  val:totalIncome,              color:"#10b981" },
          { label:"Total Expense", val:totalExpense,             color:"#ef4444" },
          { label:"Net Balance",   val:totalIncome-totalExpense, color:(totalIncome-totalExpense)>=0?"#10b981":"#ef4444" },
        ].map((c)=>(
          <div key={c.label} className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <p className="text-white/40 text-xs mb-1">{c.label}</p>
            <p className="text-xl font-bold font-mono" style={{color:c.color}}>PKR {c.val.toLocaleString(undefined,{minimumFractionDigits:0,maximumFractionDigits:0})}</p>
          </div>
        ))}
      </div>

      {showForm && (
        <Modal onClose={() => { setShowForm(false); setError(null); }} maxWidth="max-w-md">
          <div className="space-y-4">
            <h2 className="text-white font-semibold text-lg">Add Finance Entry</h2>
            {error && <p className="text-red-400 text-sm bg-red-500/10 rounded-lg p-3">{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-white/40 text-xs mb-1 block">Type *</label>
                <CustomSelect value={form.type} onChange={v=>setForm(f=>({...f,type:v}))} options={[{value:"income",label:"Income"},{value:"expense",label:"Expense"}]}/>
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Category *</label>
                <CustomSelect value={form.category} onChange={v=>setForm(f=>({...f,category:v}))} options={[{value:"",label:"Select…"},...CATEGORIES.map(c=>({value:c,label:c.replace(/_/g," ")}))]}/>
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Amount (PKR) *</label>
                <input type="number" value={form.amount} onChange={e=>setForm(f=>({...f,amount:e.target.value}))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none" placeholder="0.00"/>
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Date *</label>
                <input type="date" value={form.entry_date} onChange={e=>setForm(f=>({...f,entry_date:e.target.value}))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none"/>
              </div>
              <div className="col-span-2">
                <label className="text-white/40 text-xs mb-1 block">Institution</label>
                <CustomSelect value={form.institution_id} onChange={v=>setForm(f=>({...f,institution_id:v}))} options={[{value:"",label:"All Institutions"},...institutions.map(i=>({value:i.id,label:i.name}))]}/>
              </div>
              <div className="col-span-2">
                <label className="text-white/40 text-xs mb-1 block">Description</label>
                <input value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none" placeholder="Optional details"/>
              </div>
              <div className="col-span-2">
                <label className="text-white/40 text-xs mb-1 block">Reference / Voucher</label>
                <input value={form.reference} onChange={e=>setForm(f=>({...f,reference:e.target.value}))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none" placeholder="Optional"/>
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={save} disabled={saving} className="w-full py-2.5 rounded-xl bg-gold-500/20 border border-gold-500/30 text-gold-300 text-sm font-medium hover:bg-gold-500/30 transition disabled:opacity-50">
                {saving?"Saving…":"Save Entry"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Filters + Table */}
      <div className="flex flex-wrap gap-3">
        <div className="w-36">
          <CustomSelect value={typeFilter} onChange={v=>{ setTypeFilter(v); setPage(0); }} options={[{value:"",label:"All Types"},{value:"income",label:"Income"},{value:"expense",label:"Expense"}]}/>
        </div>
        <div className="w-52">
          <CustomSelect value={instFilter} onChange={v=>{ setInstFilter(v); setPage(0); }} options={[{value:"",label:"All Institutions"},...institutions.map(i=>({value:i.id,label:i.name}))]}/>
        </div>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10">
                {["Date","Type","Category","Institution","Amount","Description","Reference"].map(h=>(
                  <th key={h} className="text-left px-5 py-3 text-white/40 font-medium whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                [...Array(6)].map((_,i)=><tr key={i}><td colSpan={7} className="px-5 py-3"><div className="h-4 bg-white/5 rounded animate-pulse"/></td></tr>)
              ) : paginated.length===0 ? (
                <tr><td colSpan={7} className="px-5 py-10 text-center text-white/30">No entries yet</td></tr>
              ) : paginated.map((e)=>(
                <tr key={e.id} className="hover:bg-white/5 transition">
                  <td className="px-5 py-3 text-white/60 font-mono text-xs">{e.entry_date}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${e.type==="income"?"bg-green-500/20 text-green-400":"bg-red-500/20 text-red-400"}`}>{e.type}</span>
                  </td>
                  <td className="px-5 py-3 text-white/70 capitalize">{e.category?.replace(/_/g," ")||"—"}</td>
                  <td className="px-5 py-3 text-white/50 text-xs">{e.institutions?.name||"General"}</td>
                  <td className="px-5 py-3 font-mono font-semibold" style={{color:e.type==="income"?"#10b981":"#ef4444"}}>PKR {parseFloat(e.amount).toLocaleString()}</td>
                  <td className="px-5 py-3 text-white/50 max-w-[200px] truncate">{e.description||"—"}</td>
                  <td className="px-5 py-3 text-white/40 font-mono text-xs">{e.reference||"—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalPages>1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-white/5">
            <p className="text-white/40 text-xs">Page {page+1} of {totalPages} ({filtered.length} entries)</p>
            <div className="flex gap-2">
              <button disabled={page===0} onClick={()=>setPage(p=>p-1)} className="px-3 py-1.5 rounded-lg text-xs bg-white/5 text-white/60 hover:bg-white/10 disabled:opacity-30">Prev</button>
              <button disabled={page>=totalPages-1} onClick={()=>setPage(p=>p+1)} className="px-3 py-1.5 rounded-lg text-xs bg-white/5 text-white/60 hover:bg-white/10 disabled:opacity-30">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
