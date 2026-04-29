"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export default function AdminTeachers() {
  const { user } = useAuth();
  const [teachers, setTeachers] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [instLoading, setInstLoading] = useState(false);
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    password: "",
  });
  const [selectedInstitution, setSelectedInstitution] = useState(null);
  const [addError, setAddError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Remove confirmation
  const [removeTeacherId, setRemoveTeacherId] = useState(null);
  const [removeTeacherName, setRemoveTeacherName] = useState("");

  useEffect(() => {
    if (!user) return;
    fetchTeachers();
  }, [user]);

  useEffect(() => {
    if (showAdd) fetchInstitutions();
  }, [showAdd]);

  async function fetchTeachers() {
    const { data: profile } = await supabase
      .from("profiles")
      .select("primary_institution")
      .eq("id", user.id)
      .single();
    const instId = profile?.primary_institution;

    let query = supabase
      .from("profiles")
      .select("id, full_name, email, institution:primary_institution(name)")
      .eq("role", "teacher");

    if (instId) query = query.eq("primary_institution", instId);

    const { data } = await query.order("full_name");
    setTeachers(data || []);
    setLoading(false);
  }

  async function fetchInstitutions() {
    setInstLoading(true);
    const { data } = await supabase.from("institutions").select("*");
    setInstitutions(data || []);
    setInstLoading(false);
  }

  async function handleAddTeacher(e) {
    e.preventDefault();
    setAddError("");
    setSuccessMsg("");

    if (!selectedInstitution) {
      setAddError("Please select an institution.");
      return;
    }

    const trimmedEmail = formData.email.trim();

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setAddError("You are not logged in.");
      return;
    }

    const res = await fetch("/api/admin/create-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: trimmedEmail,
        password: formData.password,
        full_name: formData.full_name,
        role: "teacher",
        institution_id: selectedInstitution,
        adminToken: session.access_token,
      }),
    });

    const result = await res.json();

    if (!res.ok) {
      setAddError(result.error || "Failed to create teacher.");
    } else {
      setShowAdd(false);
      setFormData({ full_name: "", email: "", password: "" });
      setSelectedInstitution(null);
      setSuccessMsg("Teacher added successfully!");
      fetchTeachers();
    }
  }

  const handleRemoveConfirm = (teacherId, teacherName) => {
    setRemoveTeacherId(teacherId);
    setRemoveTeacherName(teacherName);
  };

  const handleRemove = async () => {
    if (!removeTeacherId) return;

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const res = await fetch("/api/admin/delete-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: removeTeacherId,
        adminToken: session.access_token,
      }),
    });

    if (res.ok) {
      setTeachers((prev) => prev.filter((t) => t.id !== removeTeacherId));
    }

    setRemoveTeacherId(null);
    setRemoveTeacherName("");
  };

  if (loading) return <div className="text-gold-200/60 p-6">Loading teachers…</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white font-[family-name:var(--font-display)]">Teachers</h1>
        <button
          onClick={() => setShowAdd(true)}
          className="bg-gold-500 text-royal-950 px-4 py-2 rounded-full text-sm font-semibold hover:bg-gold-400 transition"
        >
          Add Teacher
        </button>
      </div>

      {successMsg && (
        <div className="mb-4 bg-green-900/20 border border-green-500/50 rounded-xl p-3 text-green-300 text-sm">
          {successMsg}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-gold-400 text-xs uppercase">
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4">Institution</th>
              <th className="py-3 px-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {teachers.length === 0 && (
              <tr>
                <td colSpan={4} className="py-10 text-center text-gold-200/40">
                  No teachers found. Add the first one!
                </td>
              </tr>
            )}
            {teachers.map((t) => (
              <tr key={t.id} className="border-b border-white/5 hover:bg-white/5">
                <td className="py-3 px-4 text-white">{t.full_name || "—"}</td>
                <td className="py-3 px-4 text-gold-200/80">{t.email || "—"}</td>
                <td className="py-3 px-4 text-gold-200/80">{t.institution?.name || "—"}</td>
                <td className="py-3 px-4">
                  <button
                    onClick={() => handleRemoveConfirm(t.id, t.full_name)}
                    className="text-red-400 hover:text-red-300 text-xs"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showAdd && (
        <Modal onClose={() => setShowAdd(false)}>
          <form onSubmit={handleAddTeacher} className="space-y-4">
            <h2 className="text-xl font-bold text-gold-400 mb-4 font-[family-name:var(--font-display)]">
              Add New Teacher
            </h2>
            {addError && (
              <div className="bg-red-900/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">{addError}</div>
            )}
            <div>
              <label className="text-gold-200 text-sm">Full Name</label>
              <input type="text" value={formData.full_name} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1" required />
            </div>
            <div>
              <label className="text-gold-200 text-sm">Email</label>
              <input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1" required />
            </div>
            <div>
              <label className="text-gold-200 text-sm">Password</label>
              <input type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1" required minLength={6} />
            </div>
            {/* Institution cards */}
            <div>
              <label className="text-gold-200 text-sm mb-2 block">Institution</label>
              {instLoading && institutions.length === 0 ? (
                <p className="text-gold-200/60 text-sm">Loading institutions…</p>
              ) : institutions.length === 0 ? (
                <p className="text-red-400 text-sm">No institutions found.</p>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {institutions.map((inst) => {
                    const isSelected = selectedInstitution === inst.id;
                    return (
                      <button
                        type="button"
                        key={inst.id}
                        onClick={() => setSelectedInstitution(inst.id)}
                        className={`flex items-center gap-2 p-3 rounded-xl border-2 transition-all duration-200 ${
                          isSelected
                            ? "border-gold-500 bg-gold-500/10 shadow-[0_0_12px_rgba(212,175,55,0.25)]"
                            : "border-white/10 bg-royal-900/30 hover:border-gold-500/40"
                        }`}
                      >
                        <div className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center transition ${
                          isSelected ? "bg-gold-500 border-2 border-gold-500" : "border-2 border-white/20"
                        }`}>
                          {isSelected && (
                            <svg className="w-3 h-3 text-royal-950" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </div>
                        <span className="text-sm text-gold-200">{inst.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <button type="submit" className="w-full bg-gold-500 text-royal-950 py-3 rounded-full font-semibold hover:bg-gold-400 transition">
              Create Teacher Account
            </button>
          </form>
        </Modal>
      )}

      {/* Remove Confirmation Modal */}
      {removeTeacherId && (
        <Modal onClose={() => setRemoveTeacherId(null)}>
          <div className="space-y-4 text-center">
            <h2 className="text-xl font-bold text-red-400 mb-2">Remove Teacher</h2>
            <p className="text-gold-200/80">
              Are you sure you want to permanently remove <strong className="text-white">{removeTeacherName}</strong>? This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-center mt-4">
              <button
                onClick={() => setRemoveTeacherId(null)}
                className="border border-gold-500 text-gold-400 px-4 py-2 rounded-full"
              >
                Cancel
              </button>
              <button
                onClick={handleRemove}
                className="bg-red-600 text-white px-4 py-2 rounded-full"
              >
                Remove
              </button>
            </div>
          </div>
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