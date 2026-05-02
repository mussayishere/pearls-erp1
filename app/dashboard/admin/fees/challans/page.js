"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import CustomSelect from "@/components/CustomSelect";

export default function GenerateChallans() {
  const { profile } = useAuth();
  const [institutions, setInstitutions] = useState([]);
  const [selectedInstitution, setSelectedInstitution] = useState("");
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [description, setDescription] = useState("");

  const defaultDueDate = new Date();
  defaultDueDate.setDate(defaultDueDate.getDate() + 15);
  const [dueDate, setDueDate] = useState(defaultDueDate.toISOString().split("T")[0]);

  const [amount, setAmount] = useState("");
  const [preview, setPreview] = useState(null);
  const [message, setMessage] = useState({ text: "", type: "" });
  const [previewing, setPreviewing] = useState(false);
  const [generating, setGenerating] = useState(false);

  // Load institutions; if admin has a fixed institution, lock to it
  useEffect(() => {
    supabase
      .from("institutions")
      .select("id, name")
      .order("name")
      .then(({ data, error }) => {
        if (!error) {
          setInstitutions(data || []);
          if (profile?.primary_institution) {
            setSelectedInstitution(profile.primary_institution);
          }
        }
      });
  }, [profile]);

  useEffect(() => {
    if (!selectedInstitution) { setClasses([]); setSelectedClass(""); return; }
    supabase
      .from("classes")
      .select("id, name")
      .eq("institution_id", selectedInstitution)
      .order("name")
      .then(({ data, error }) => {
        if (!error) setClasses(data || []);
        setSelectedClass("");
      });
  }, [selectedInstitution]);

  useEffect(() => {
    setPreview(null);
    setMessage({ text: "", type: "" });
  }, [selectedInstitution, selectedClass, month, amount, dueDate, description]);

  async function handlePreview() {
    if (!selectedClass || !month || !amount) {
      setMessage({ text: "Please fill institution, class, month, and amount.", type: "error" });
      return;
    }
    if (parseFloat(amount) <= 0) {
      setMessage({ text: "Amount must be greater than 0.", type: "error" });
      return;
    }

    setPreviewing(true);
    setMessage({ text: "", type: "" });
    setPreview(null);

    try {
      const { data: sectionsData, error: secErr } = await supabase
        .from("sections")
        .select("id")
        .eq("class_id", selectedClass);
      if (secErr) throw secErr;

      const sectionIds = (sectionsData || []).map((s) => s.id);
      if (!sectionIds.length) {
        setMessage({ text: "No sections found for this class.", type: "error" });
        return;
      }

      const { data: enrolls, error: enrollErr } = await supabase
        .from("student_enrollments")
        .select("student_id, student:profiles(full_name)")
        .in("section_id", sectionIds);
      if (enrollErr) throw enrollErr;

      const studentMap = new Map();
      (enrolls || []).forEach((e) => {
        if (e.student_id && !studentMap.has(e.student_id))
          studentMap.set(e.student_id, { id: e.student_id, name: e.student?.full_name || "" });
      });
      const allStudents = Array.from(studentMap.values());

      if (!allStudents.length) {
        setMessage({ text: "No students enrolled in this class.", type: "error" });
        return;
      }

      const { data: existing, error: existErr } = await supabase
        .from("fees")
        .select("student_id")
        .eq("month", month)
        .in("student_id", allStudents.map((s) => s.id));
      if (existErr) throw existErr;

      const existingSet = new Set((existing || []).map((f) => f.student_id));
      const toGen = allStudents.filter((s) => !existingSet.has(s.id));

      if (!toGen.length) {
        setMessage({
          text: "All students already have a challan for this month.",
          type: "info",
        });
      } else {
        setPreview({
          count: toGen.length,
          totalAmount: parseFloat(amount) * toGen.length,
          students: toGen,
        });
      }
    } catch (err) {
      setMessage({ text: "Preview failed: " + err.message, type: "error" });
    } finally {
      setPreviewing(false);
    }
  }

  async function handleGenerate() {
    if (!preview?.count) return;
    setGenerating(true);

    try {
      const { data: classInfo, error: classErr } = await supabase
        .from("classes")
        .select("institution_id")
        .eq("id", selectedClass)
        .single();
      if (classErr) throw classErr;

      const rows = preview.students.map((s) => ({
        student_id: s.id,
        month,
        amount_due: parseFloat(amount),
        amount_paid: 0,
        status: "unpaid",
        due_date: dueDate,
        description: description || null,
        institution_id: classInfo?.institution_id || null,
      }));

      const { error } = await supabase.from("fees").insert(rows);
      if (error) throw error;

      setMessage({
        text: `Generated ${rows.length} challans for ${month}. Due: ${dueDate}`,
        type: "success",
      });
      setPreview(null);
      setAmount("");
      setDescription("");
    } catch (err) {
      setMessage({ text: "Generation failed: " + err.message, type: "error" });
    } finally {
      setGenerating(false);
    }
  }

  const isLocked = !!profile?.primary_institution;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6 font-[family-name:var(--font-display)]">
        Generate Challans
      </h1>

      <div className="flex flex-wrap gap-4 mb-6 items-end">
        <div className="w-48">
          <label className="text-gold-200 text-sm block mb-1">Institution</label>
          <CustomSelect
            value={selectedInstitution}
            onChange={(val) => { setSelectedInstitution(val); setSelectedClass(""); }}
            options={institutions.map((i) => ({ value: i.id, label: i.name }))}
            placeholder="Select"
            disabled={isLocked}
          />
        </div>
        <div className="w-48">
          <label className="text-gold-200 text-sm block mb-1">Class</label>
          <CustomSelect
            value={selectedClass}
            onChange={setSelectedClass}
            options={classes.map((c) => ({ value: c.id, label: c.name }))}
            placeholder="Select class"
            disabled={!selectedInstitution}
          />
        </div>
        <div>
          <label className="text-gold-200 text-sm block mb-1">Month</label>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-2 text-gold-200"
          />
        </div>
        <div>
          <label className="text-gold-200 text-sm block mb-1">Amount (PKR)</label>
          <input
            type="number"
            value={amount}
            min="0"
            onChange={(e) => setAmount(e.target.value)}
            className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-2 text-gold-200 w-28"
          />
        </div>
        <div>
          <label className="text-gold-200 text-sm block mb-1">Due Date</label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-2 text-gold-200"
          />
        </div>
        <div>
          <label className="text-gold-200 text-sm block mb-1">Description (optional)</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Monthly Fee"
            className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-2 text-gold-200 w-44"
          />
        </div>
        <button
          onClick={handlePreview}
          disabled={previewing}
          className="bg-gold-500 text-royal-950 px-4 py-2 rounded-full font-semibold self-end hover:bg-gold-400 transition disabled:opacity-50"
        >
          {previewing ? "Calculating…" : "Preview"}
        </button>
      </div>

      {message.text && (
        <div
          className={`mb-4 p-3 rounded-xl text-sm ${
            message.type === "error"
              ? "bg-red-900/20 border border-red-500/50 text-red-400"
              : message.type === "success"
              ? "bg-green-900/20 border border-green-500/50 text-green-400"
              : "bg-royal-900/20 border border-white/10 text-gold-200"
          }`}
        >
          {message.text}
        </div>
      )}

      {preview && (
        <div className="bg-royal-900/20 border border-white/10 rounded-2xl p-5">
          <p className="text-gold-200 mb-1">
            <strong>{preview.count}</strong> student(s) × PKR {Number(amount).toLocaleString()} each
          </p>
          <p className="text-gold-200/80 text-sm mb-1">
            Total: <strong className="text-gold-400">PKR {preview.totalAmount.toLocaleString()}</strong>
          </p>
          <p className="text-gold-200/60 text-sm mb-4">Due date: {dueDate}</p>

          <div className="max-h-40 overflow-y-auto mb-4 space-y-1">
            {preview.students.map((s) => (
              <div key={s.id} className="text-gold-200/70 text-sm">{s.name || s.id}</div>
            ))}
          </div>

          <button
            onClick={handleGenerate}
            disabled={generating}
            className="bg-gold-500 text-royal-950 px-6 py-2 rounded-full font-semibold hover:bg-gold-400 transition disabled:opacity-50"
          >
            {generating ? "Generating…" : "Confirm & Generate"}
          </button>
        </div>
      )}
    </div>
  );
}
