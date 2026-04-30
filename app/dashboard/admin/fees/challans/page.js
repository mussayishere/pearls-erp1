"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import CustomSelect from "@/components/CustomSelect";

export default function GenerateChallans() {
  const [institutions, setInstitutions] = useState([]);
  const [selectedInstitution, setSelectedInstitution] = useState("");
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));

  // New: due date field
  const defaultDueDate = new Date();
  defaultDueDate.setDate(defaultDueDate.getDate() + 15);
  const [dueDate, setDueDate] = useState(defaultDueDate.toISOString().split("T")[0]);

  const [amount, setAmount] = useState("");
  const [preview, setPreview] = useState(null);
  const [message, setMessage] = useState({ text: "", type: "" });
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    supabase.from("institutions").select("*").order("name").then(({ data }) => setInstitutions(data || []));
  }, []);

  useEffect(() => {
    if (!selectedInstitution) { setClasses([]); setSelectedClass(""); return; }
    supabase
      .from("classes")
      .select("id, name")
      .eq("institution_id", selectedInstitution)
      .order("name")
      .then(({ data }) => setClasses(data || []));
  }, [selectedInstitution]);

  useEffect(() => {
    setPreview(null);
    setMessage({ text: "", type: "" });
  }, [selectedInstitution, selectedClass, month, amount, dueDate]);

  async function handlePreview() {
    if (!selectedClass || !month || !amount) {
      setMessage({ text: "Fill all fields.", type: "error" });
      return;
    }

    setMessage({ text: "Calculating…", type: "" });
    setPreview(null);

    const { data: sectionsData } = await supabase
      .from("sections")
      .select("id")
      .eq("class_id", selectedClass);
    const sectionIds = (sectionsData || []).map((s) => s.id);
    if (!sectionIds.length) {
      setMessage({ text: "No sections found.", type: "error" });
      return;
    }

    const { data: enrolls } = await supabase
      .from("student_enrollments")
      .select("student_id, student:profiles(full_name)")
      .in("section_id", sectionIds);

    const studentMap = new Map();
    (enrolls || []).forEach((e) => {
      if (e.student_id && !studentMap.has(e.student_id))
        studentMap.set(e.student_id, { id: e.student_id, name: e.student?.full_name || "" });
    });
    const allStudents = Array.from(studentMap.values());

    if (!allStudents.length) {
      setMessage({ text: "No students enrolled.", type: "error" });
      return;
    }

    const { data: existing } = await supabase
      .from("fees")
      .select("student_id")
      .eq("month", month)
      .in("student_id", allStudents.map((s) => s.id));
    const existingSet = new Set((existing || []).map((f) => f.student_id));
    const toGen = allStudents.filter((s) => !existingSet.has(s.id));

    if (!toGen.length) {
      setMessage({ text: "All students already have a challan for this month.", type: "info" });
    } else {
      setPreview({
        count: toGen.length,
        totalAmount: parseFloat(amount) * toGen.length,
        students: toGen,
      });
      setMessage({ text: "", type: "" });
    }
  }

  async function handleGenerate() {
    if (!preview || !preview.count) return;
    setGenerating(true);

    const { data: classInfo } = await supabase
      .from("classes")
      .select("institution_id")
      .eq("id", selectedClass)
      .single();

    const rows = preview.students.map((s) => ({
      student_id: s.id,
      month,
      amount_due: parseFloat(amount),
      amount_paid: 0,
      status: "unpaid",
      due_date: dueDate,        // ✅ use the selected due date
      institution_id: classInfo?.institution_id || null,
    }));

    const { error } = await supabase.from("fees").insert(rows);
    if (error) setMessage({ text: "Error: " + error.message, type: "error" });
    else {
      setMessage({
        text: `Generated ${rows.length} challans for ${month}. Due: ${dueDate}`,
        type: "success",
      });
      setPreview(null);
    }
    setGenerating(false);
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6">Generate Challans</h1>

      <div className="flex flex-wrap gap-4 mb-6 items-end">
        <div className="w-48">
          <label className="text-gold-200 text-sm block mb-1">Institution</label>
          <CustomSelect
            value={selectedInstitution}
            onChange={(val) => { setSelectedInstitution(val); setSelectedClass(""); }}
            options={institutions.map((i) => ({ value: i.id, label: i.name }))}
            placeholder="Select"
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
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-2 text-gold-200" />
        </div>
        <div>
          <label className="text-gold-200 text-sm block mb-1">Amount (PKR)</label>
          <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-2 text-gold-200 w-28" />
        </div>
        <div>
          <label className="text-gold-200 text-sm block mb-1">Due Date</label>
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-2 text-gold-200" />
        </div>
        <button onClick={handlePreview} className="bg-gold-500 text-royal-950 px-4 py-2 rounded-full font-semibold self-end">Preview</button>
      </div>

      {message.text && (
        <div className={`mb-4 p-3 rounded-xl text-sm ${message.type === "error" ? "bg-red-900/20 border border-red-500/50 text-red-400" : message.type === "success" ? "bg-green-900/20 border border-green-500/50 text-green-400" : "bg-royal-900/20 border border-white/10 text-gold-200"}`}>
          {message.text}
        </div>
      )}

      {preview && (
        <div className="bg-royal-900/20 border border-white/10 rounded-2xl p-5">
          <p className="text-gold-200 mb-2">
            <strong>{preview.count}</strong> student(s) × PKR {amount} each
          </p>
          <p className="text-gold-200/80 text-sm mb-4">
            Total: <strong className="text-gold-400">PKR {preview.totalAmount.toLocaleString()}</strong> — Due: {dueDate}
          </p>
          <button onClick={handleGenerate} disabled={generating} className="bg-gold-500 text-royal-950 px-6 py-2 rounded-full font-semibold hover:bg-gold-400 transition">
            {generating ? "Generating…" : "Confirm & Generate"}
          </button>
        </div>
      )}
    </div>
  );
}