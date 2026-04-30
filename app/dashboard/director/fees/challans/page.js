"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import CustomSelect from "@/components/CustomSelect";

export default function GenerateChallans() {
  // ----- Dropdown data -----
  const [institutions, setInstitutions] = useState([]);
  const [selectedInstitution, setSelectedInstitution] = useState("");
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");

  // ----- Form -----
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));   // "2026-05"
  const [amount, setAmount] = useState("");
  const [preview, setPreview] = useState(null);     // { count, totalAmount, students }
  const [message, setMessage] = useState({ text: "", type: "" });   // success / error
  const [generating, setGenerating] = useState(false);

  // Fetch institutions
  useEffect(() => {
    supabase.from("institutions").select("*").order("name").then(({ data }) => setInstitutions(data || []));
  }, []);

  // Fetch classes when institution changes
  useEffect(() => {
    if (!selectedInstitution) {
      setClasses([]);
      setSelectedClass("");
      return;
    }
    supabase
      .from("classes")
      .select("id, name")
      .eq("institution_id", selectedInstitution)
      .order("name")
      .then(({ data }) => setClasses(data || []));
  }, [selectedInstitution]);

  // Clear previous preview on any filter change
  useEffect(() => {
    setPreview(null);
    setMessage({ text: "", type: "" });
  }, [selectedInstitution, selectedClass, month, amount]);

  // ----- Preview -----
  async function handlePreview() {
    if (!selectedClass || !month || !amount) {
      setMessage({ text: "Fill all fields: institution, class, month, amount.", type: "error" });
      return;
    }

    setMessage({ text: "Calculating preview…", type: "" });
    setPreview(null);

    // Get sections of this class
    const { data: sectionsData, error: sectionsErr } = await supabase
      .from("sections")
      .select("id")
      .eq("class_id", selectedClass);

    if (sectionsErr) {
      setMessage({ text: "Error fetching sections: " + sectionsErr.message, type: "error" });
      return;
    }
    const sectionIds = (sectionsData || []).map((s) => s.id);
    if (sectionIds.length === 0) {
      setMessage({ text: "This class has no sections. Create sections first.", type: "error" });
      return;
    }

    // Get students enrolled in those sections (unique)
    const { data: enrollments, error: enrollErr } = await supabase
      .from("student_enrollments")
      .select("student_id, student:profiles(full_name)")
      .in("section_id", sectionIds);

    if (enrollErr) {
      setMessage({ text: "Error fetching students: " + enrollErr.message, type: "error" });
      return;
    }

    // Unique student list
    const studentMap = new Map();
    (enrollments || []).forEach((e) => {
      if (e.student_id && !studentMap.has(e.student_id)) {
        studentMap.set(e.student_id, { id: e.student_id, name: e.student?.full_name || "Unknown" });
      }
    });
    const allStudents = Array.from(studentMap.values());

    if (allStudents.length === 0) {
      setMessage({ text: "No students enrolled in this class.", type: "error" });
      return;
    }

    // Check existing fee records for this month to avoid duplicates
    const { data: existingFees, error: feeErr } = await supabase
      .from("fees")
      .select("student_id")
      .eq("month", month)
      .in("student_id", allStudents.map((s) => s.id));

    if (feeErr) {
      setMessage({ text: "Error checking existing fees: " + feeErr.message, type: "error" });
      return;
    }

    const existingSet = new Set((existingFees || []).map((f) => f.student_id));
    const toGenerate = allStudents.filter((s) => !existingSet.has(s.id));

    if (toGenerate.length === 0) {
      setMessage({ text: "All students already have a challan for this month.", type: "info" });
    } else {
      setPreview({
        count: toGenerate.length,
        totalAmount: parseFloat(amount) * toGenerate.length,
        students: toGenerate,
      });
      setMessage({ text: "", type: "" });
    }
  }

  // ----- Generate -----
  async function handleGenerate() {
    if (!preview || preview.count === 0) return;
    setGenerating(true);
    setMessage({ text: "Generating…", type: "" });

    // Get institution ID from class
    const { data: classInfo } = await supabase
      .from("classes")
      .select("institution_id")
      .eq("id", selectedClass)
      .single();

    const institutionId = classInfo?.institution_id || null;

    const rows = preview.students.map((s) => ({
      student_id: s.id,
      month,
      amount_due: parseFloat(amount),
      amount_paid: 0,
      status: "unpaid",
      due_date: new Date().toISOString().split("T")[0],
      institution_id: institutionId,
    }));

    const { error } = await supabase.from("fees").insert(rows);

    if (error) {
      setMessage({ text: "Error: " + error.message, type: "error" });
    } else {
      setMessage({
        text: `Successfully generated ${rows.length} challans for ${month}.`,
        type: "success",
      });
      setPreview(null);   // clear preview
    }
    setGenerating(false);
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6">Generate Challans</h1>

      {/* ===== FILTERS ===== */}
      <div className="flex flex-wrap gap-4 mb-6 items-end">
        <div className="w-48">
          <label className="text-gold-200 text-sm block mb-1">Institution</label>
          <CustomSelect
            value={selectedInstitution}
            onChange={(val) => {
              setSelectedInstitution(val);
              setSelectedClass("");
            }}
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
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-2 text-gold-200"
          />
        </div>

        <div>
          <label className="text-gold-200 text-sm block mb-1">Monthly Fee (PKR)</label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-2 text-gold-200 w-32"
          />
        </div>

        <button
          onClick={handlePreview}
          className="bg-gold-500 text-royal-950 px-4 py-2 rounded-full font-semibold self-end hover:bg-gold-400 transition"
        >
          Preview
        </button>
      </div>

      {/* ===== MESSAGE ===== */}
      {message.text && (
        <div
          className={`mb-4 text-sm p-3 rounded-xl ${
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

      {/* ===== PREVIEW ===== */}
      {preview && (
        <div className="bg-royal-900/20 border border-white/10 rounded-2xl p-5">
          <p className="text-gold-200 mb-2">
            <strong>{preview.count}</strong> student(s) will receive a challan of{" "}
            <strong>PKR {amount}</strong> each.
          </p>
          <p className="text-gold-200/80 text-sm mb-4">
            Total: <strong className="text-gold-400">PKR {preview.totalAmount.toLocaleString()}</strong>
          </p>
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