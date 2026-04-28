"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export default function AdminFinance() {
  const { user } = useAuth();
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [addError, setAddError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const today = new Date().toISOString().split("T")[0];

  const [institutions, setInstitutions] = useState([]);
  const [selectedInstitution, setSelectedInstitution] = useState("");

  const [newEntry, setNewEntry] = useState({
    type: "income",
    category: "",
    amount: "",
    description: "",
  });

  useEffect(() => {
    if (!user) return;
    const fetchInstitutions = async () => {
      const { data } = await supabase.from("institutions").select("*");
      setInstitutions(data || []);
    };
    fetchInstitutions();
  }, [user]);

  async function handleAddEntry(e) {
    e.preventDefault();
    setAddError("");
    setSaving(true);

    if (!newEntry.amount || isNaN(parseFloat(newEntry.amount))) {
      setAddError("Please enter a valid amount.");
      setSaving(false);
      return;
    }

    const { error } = await supabase.from("finance_entries").insert({
      institution_id: selectedInstitution || null,
      type: newEntry.type,
      category: newEntry.category,
      description: newEntry.description,
      amount: parseFloat(newEntry.amount),
      entry_date: today,
      created_by: user.id,
    });

    if (error) {
      setAddError(error.message);
      setSaving(false);
    } else {
      setShowAdd(false);
      setNewEntry({ type: "income", category: "", amount: "", description: "" });
      setSelectedInstitution("");
      setSuccessMsg("Finance entry saved successfully!");
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white font-[family-name:var(--font-display)]">
          Finance
        </h1>
        <button
          onClick={() => setShowAdd(true)}
          className="bg-gold-500 text-royal-950 px-4 py-2 rounded-full text-sm font-semibold hover:bg-gold-400 transition"
        >
          Add Entry
        </button>
      </div>

      {successMsg && (
        <div className="bg-green-900/20 border border-green-500/50 rounded-xl p-4 text-green-300 text-sm mb-6">
          {successMsg}
        </div>
      )}

      {/* Add Entry Modal */}
      {showAdd && (
        <Modal onClose={() => setShowAdd(false)}>
          <form onSubmit={handleAddEntry} className="space-y-4">
            <h2 className="text-xl font-bold text-gold-400 mb-4 font-[family-name:var(--font-display)]">
              New Finance Entry
            </h2>

            {addError && (
              <div className="bg-red-900/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">
                {addError}
              </div>
            )}

            <div>
              <label className="text-gold-200 text-sm">Type</label>
              <select
                value={newEntry.type}
                onChange={(e) => setNewEntry({ ...newEntry, type: e.target.value })}
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
              >
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>

            <div>
              <label className="text-gold-200 text-sm">Institution</label>
              <select
                value={selectedInstitution}
                onChange={(e) => setSelectedInstitution(e.target.value)}
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
                required
              >
                <option value="">All Institutions</option>
                {institutions.map((inst) => (
                  <option key={inst.id} value={inst.id}>{inst.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-gold-200 text-sm">Category</label>
              <input
                type="text"
                value={newEntry.category}
                onChange={(e) => setNewEntry({ ...newEntry, category: e.target.value })}
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
                placeholder="e.g. Tuition, Supplies"
              />
            </div>

            <div>
              <label className="text-gold-200 text-sm">Description</label>
              <input
                type="text"
                value={newEntry.description}
                onChange={(e) => setNewEntry({ ...newEntry, description: e.target.value })}
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
                placeholder="What is this entry for?"
              />
            </div>

            <div>
              <label className="text-gold-200 text-sm">Amount (PKR)</label>
              <input
                type="number"
                value={newEntry.amount}
                onChange={(e) => setNewEntry({ ...newEntry, amount: e.target.value })}
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
                placeholder="0"
                required
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-gold-500 text-royal-950 py-3 rounded-full font-semibold hover:bg-gold-400 transition disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save Entry"}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}

function Modal({ onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="bg-royal-800 border border-gold-500/20 rounded-3xl p-8 max-w-md w-full mx-4"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex justify-end">
          <button onClick={onClose} className="text-gold-400 hover:text-gold-300">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}