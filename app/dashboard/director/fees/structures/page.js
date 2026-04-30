"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import CustomSelect from "@/components/CustomSelect";
import Modal from "@/components/Modal";

export default function FeeStructures() {
  const [structures, setStructures] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [classes, setClasses] = useState([]);
  const [feeHeads, setFeeHeads] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ institution_id: "", class_id: "", academic_year: "2026-2027" });
  const [items, setItems] = useState([{ fee_head_id: "", amount: "", frequency: "monthly" }]);

  useEffect(() => {
    fetchStructures();
    fetchInstitutions();
    fetchFeeHeads();
  }, []);

  async function fetchStructures() {
    const { data } = await supabase.from("fee_structures").select("*, institution:institutions(name), class:classes(name)");
    setStructures(data || []);
  }
  async function fetchInstitutions() {
    const { data } = await supabase.from("institutions").select("*");
    setInstitutions(data || []);
  }
  async function fetchFeeHeads() {
    const { data } = await supabase.from("fee_heads").select("*").eq("is_active", true);
    setFeeHeads(data || []);
  }

  useEffect(() => {
    if (!form.institution_id) { setClasses([]); return; }
    supabase.from("classes").select("id, name").eq("institution_id", form.institution_id).then(({ data }) => setClasses(data || []));
  }, [form.institution_id]);

  function addItem() {
    setItems([...items, { fee_head_id: "", amount: "", frequency: "monthly" }]);
  }

  async function handleSave() {
    // Insert structure
    const { data: struct } = await supabase.from("fee_structures").insert({
      institution_id: form.institution_id,
      class_id: form.class_id,
      academic_year: form.academic_year,
    }).select().single();

    if (!struct) return;

    const itemRows = items.map(i => ({
      structure_id: struct.id,
      fee_head_id: i.fee_head_id,
      frequency: i.frequency,
      amount: parseFloat(i.amount),
    })).filter(i => i.fee_head_id && i.amount);

    await supabase.from("fee_structure_items").insert(itemRows);
    setShowAdd(false);
    setForm({ institution_id: "", class_id: "", academic_year: "2026-2027" });
    setItems([{ fee_head_id: "", amount: "", frequency: "monthly" }]);
    fetchStructures();
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white">Fee Structures</h1>
        <button onClick={() => setShowAdd(true)} className="bg-gold-500 text-royal-950 px-4 py-2 rounded-full text-sm font-semibold hover:bg-gold-400">Add Structure</button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-white/10 text-gold-400 text-xs uppercase"><th>Institution</th><th>Class</th><th>Year</th><th>Items</th></tr></thead>
          <tbody>
            {structures.map(s => (
              <tr key={s.id} className="border-b border-white/5 hover:bg-white/5">
                <td className="py-2 px-3 text-white">{s.institution?.name}</td>
                <td className="py-2 px-3 text-white">{s.class?.name}</td>
                <td className="py-2 px-3 text-gold-200">{s.academic_year}</td>
                <td className="py-2 px-3 text-gold-200/80">—</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showAdd && (
        <Modal onClose={() => setShowAdd(false)}>
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-gold-400">New Fee Structure</h2>
            <div>
              <label className="text-gold-200 text-sm">Institution</label>
              <CustomSelect value={form.institution_id} onChange={(val) => setForm({...form, institution_id: val})} options={institutions.map(i => ({ value: i.id, label: i.name }))} placeholder="Select institution" />
            </div>
            <div>
              <label className="text-gold-200 text-sm">Class</label>
              <CustomSelect value={form.class_id} onChange={(val) => setForm({...form, class_id: val})} options={classes.map(c => ({ value: c.id, label: c.name }))} placeholder="Select class" disabled={!form.institution_id} />
            </div>
            <div>
              <label className="text-gold-200 text-sm">Academic Year</label>
              <input type="text" value={form.academic_year} onChange={e => setForm({...form, academic_year: e.target.value})} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1" />
            </div>
            <div className="space-y-2">
              <label className="text-gold-200 text-sm">Fee Line Items</label>
              {items.map((item, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <CustomSelect value={item.fee_head_id} onChange={(val) => { const copy = [...items]; copy[idx].fee_head_id = val; setItems(copy); }} options={feeHeads.map(h => ({ value: h.id, label: h.name }))} placeholder="Fee head" />
                  <input type="number" placeholder="Amount" value={item.amount} onChange={e => { const copy = [...items]; copy[idx].amount = e.target.value; setItems(copy); }} className="w-24 bg-royal-900/50 border border-white/10 rounded-lg px-3 py-2 text-gold-200 text-sm" />
                  <select value={item.frequency} onChange={e => { const copy = [...items]; copy[idx].frequency = e.target.value; setItems(copy); }} className="bg-royal-900/50 border border-white/10 rounded-lg px-3 py-2 text-gold-200 text-sm">
                    <option value="monthly">Monthly</option>
                    <option value="one-time">One-time</option>
                    <option value="annual">Annual</option>
                  </select>
                </div>
              ))}
              <button type="button" onClick={addItem} className="text-gold-400 text-sm underline">+ Add Line</button>
            </div>
            <button onClick={handleSave} className="w-full bg-gold-500 text-royal-950 py-2 rounded-full font-semibold">Save Structure</button>
          </div>
        </Modal>
      )}
    </div>
  );
}