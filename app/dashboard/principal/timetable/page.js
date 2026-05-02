"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import CustomSelect from "@/components/CustomSelect";
import Modal from "@/components/Modal";

const daysFull = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

const dayShort = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function PrincipalTimetable() {
  const { profile } = useAuth();

  // ---- Institution auto‑detect ----
  const [assignedInsts, setAssignedInsts] = useState([]);
  const [instsReady, setInstsReady] = useState(false);
  const hasFetchedRef = useRef(false);

  // ---- Shared filters ----
  const [filterInstitution, setFilterInstitution] = useState("");

  // ---- Active tab ----
  const [activeTab, setActiveTab] = useState("class");

  // ---- Class timetable states ----
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [filterClass, setFilterClass] = useState("");
  const [filterSection, setFilterSection] = useState("");
  const [classTimetable, setClassTimetable] = useState([]);
  const [loadingClass, setLoadingClass] = useState(false);

  // ---- Teacher timetable states ----
  const [teachers, setTeachers] = useState([]);
  const [selectedTeacher, setSelectedTeacher] = useState("");
  const [teacherTimetable, setTeacherTimetable] = useState([]);
  const [loadingTeacher, setLoadingTeacher] = useState(false);

  // ---- Subjects & teacher list ----
  const [subjects, setSubjects] = useState([]);
  const [teacherList, setTeacherList] = useState([]);

  // ---- Add/Edit modal ----
  const [showForm, setShowForm] = useState(false);
  const [formTab, setFormTab] = useState("class");
  const [editingId, setEditingId] = useState(null);
  const [editingSectionId, setEditingSectionId] = useState("");
  const [form, setForm] = useState({
    section_id: "",
    day_of_week: 1,
    period_no: 1,
    start_time: "08:00",
    end_time: "08:45",
    subject_id: "",
    teacher_id: "",
  });
  const [message, setMessage] = useState({ text: "", type: "" });

  // ---- Teacher add form – class selector & sections ----
  const [teacherAddClass, setTeacherAddClass] = useState("");
  const [teacherSections, setTeacherSections] = useState([]);

  // ====================================================
  //  INSTITUTION AUTO‑DETECT (only once after profile)
  // ====================================================
  useEffect(() => {
    if (!profile || profile.role === undefined) return;
    if (hasFetchedRef.current) return;
    hasFetchedRef.current = true;

    const fetchAssigned = async () => {
      let instIds = [];
      const { data: userInsts } = await supabase
        .from("user_institutions")
        .select("institution_id")
        .eq("user_id", profile.id);
      instIds = (userInsts || []).map((u) => u.institution_id);

      if (instIds.length === 0 && profile.primary_institution) {
        instIds = [profile.primary_institution];
      }

      if (instIds.length === 0) {
        setAssignedInsts([]);
        setFilterInstitution("");
        setInstsReady(true);
        return;
      }

      const { data: instData } = await supabase
        .from("institutions")
        .select("id, name")
        .in("id", instIds)
        .order("name");

      const list = instData || [];
      setAssignedInsts(list);
      if (list.length === 1) setFilterInstitution(list[0].id);
      else setFilterInstitution("");
      setInstsReady(true);
    };

    fetchAssigned();
  }, [profile]);

  // ---- Classes, subjects, teachers (when institution changes) ----
  useEffect(() => {
    if (!filterInstitution) {
      setClasses([]);
      setSections([]);
      setSubjects([]);
      setTeacherList([]);
      setTeachers([]);
      return;
    }
    supabase
      .from("classes")
      .select("id, name")
      .eq("institution_id", filterInstitution)
      .order("name")
      .then(({ data }) => setClasses(data || []));
    supabase.from("subjects").select("*").then(({ data }) => setSubjects(data || []));
    supabase
      .from("profiles")
      .select("id, full_name")
      .eq("role", "teacher")
      .eq("primary_institution", filterInstitution)
      .then(({ data }) => {
        setTeacherList(data || []);
        setTeachers(data || []);
      });
  }, [filterInstitution]);

  // ---- Sections (when class changes) ----
  useEffect(() => {
    if (!filterClass) {
      setSections([]);
      setFilterSection("");
      return;
    }
    supabase
      .from("sections")
      .select("id, name")
      .eq("class_id", filterClass)
      .order("name")
      .then(({ data }) => setSections(data || []));
  }, [filterClass]);

  // ---- Sections for teacher add form ----
  useEffect(() => {
    if (!teacherAddClass) {
      setTeacherSections([]);
      return;
    }
    supabase
      .from("sections")
      .select("id, name")
      .eq("class_id", teacherAddClass)
      .order("name")
      .then(({ data }) => setTeacherSections(data || []));
  }, [teacherAddClass]);

  // ---- Class timetable (when section + tab changes) ----
  useEffect(() => {
    if (activeTab !== "class" || !filterSection) {
      setClassTimetable([]);
      return;
    }
    setLoadingClass(true);
    supabase
      .from("timetable")
      .select("*, subject:subjects(name), teacher:profiles(full_name)")
      .eq("section_id", filterSection)
      .order("day_of_week")
      .order("period_no")
      .then(({ data }) => {
        setClassTimetable(data || []);
        setLoadingClass(false);
      });
  }, [filterSection, activeTab]);

  // ---- Teacher timetable (when teacher + tab changes) ----
  useEffect(() => {
    if (activeTab !== "teacher" || !selectedTeacher || !filterInstitution) {
      setTeacherTimetable([]);
      return;
    }
    setLoadingTeacher(true);
    supabase
      .from("sections")
      .select("id")
      .eq("class.institution_id", filterInstitution)
      .then(({ data: secData }) => {
        const secIds = (secData || []).map((s) => s.id);
        if (!secIds.length) {
          setTeacherTimetable([]);
          setLoadingTeacher(false);
          return;
        }
        supabase
          .from("timetable")
          .select(
            "*, subject:subjects(name), teacher:profiles(full_name), section:sections(name, class:classes(name))"
          )
          .eq("teacher_id", selectedTeacher)
          .in("section_id", secIds)
          .order("day_of_week")
          .order("period_no")
          .then(({ data }) => {
            setTeacherTimetable(data || []);
            setLoadingTeacher(false);
          });
      });
  }, [selectedTeacher, filterInstitution, activeTab]);

  // ====================  GRID BUILDER  ====================
  const buildGrid = (data) => {
    const maxPeriods = 8;
    return Array.from({ length: maxPeriods }, (_, period) =>
      dayShort.map((_, dayIdx) => {
        const day = dayIdx + 1;
        const entries = data.filter(
          (t) => t.day_of_week === day && t.period_no === period + 1
        );
        return entries.length > 0 ? entries : null;
      })
    );
  };

  const classGrid = buildGrid(classTimetable);
  const teacherGrid = buildGrid(teacherTimetable);

  // ====================  CRUD HELPERS  ====================
  function openClassAddForm() {
    setFormTab("class");
    setEditingId(null);
    setEditingSectionId("");
    setForm({
      section_id: filterSection || "",
      day_of_week: 1,
      period_no: 1,
      start_time: "08:00",
      end_time: "08:45",
      subject_id: "",
      teacher_id: "",
    });
    // reset teacher add helpers
    setTeacherAddClass("");
    setTeacherSections([]);
    setShowForm(true);
  }

  function openTeacherAddForm() {
    setFormTab("teacher");
    setEditingId(null);
    setEditingSectionId("");
    setForm({
      section_id: "",
      day_of_week: 1,
      period_no: 1,
      start_time: "08:00",
      end_time: "08:45",
      subject_id: "",
      teacher_id: selectedTeacher || "",
    });
    setTeacherAddClass("");
    setTeacherSections([]);
    setShowForm(true);
  }

  function openEditFormFromEntry(entry, tab = "class") {
    setFormTab(tab);
    setEditingId(entry.id);
    setEditingSectionId(entry.section_id || "");
    setForm({
      section_id: entry.section_id || "",
      day_of_week: entry.day_of_week,
      period_no: entry.period_no,
      start_time: entry.start_time?.slice(0, 5) || "08:00",
      end_time: entry.end_time?.slice(0, 5) || "08:45",
      subject_id: entry.subject_id || "",
      teacher_id: entry.teacher_id || "",
    });
    setTeacherAddClass("");
    setTeacherSections([]);
    setShowForm(true);
  }

  async function refreshTimetable() {
    if (activeTab === "class" && filterSection) {
      const { data } = await supabase
        .from("timetable")
        .select("*, subject:subjects(name), teacher:profiles(full_name)")
        .eq("section_id", filterSection)
        .order("day_of_week")
        .order("period_no");
      setClassTimetable(data || []);
    } else if (activeTab === "teacher" && selectedTeacher && filterInstitution) {
      const { data: secData } = await supabase
        .from("sections")
        .select("id")
        .eq("class.institution_id", filterInstitution);
      const secIds = (secData || []).map((s) => s.id);
      if (secIds.length > 0) {
        const { data } = await supabase
          .from("timetable")
          .select(
            "*, subject:subjects(name), teacher:profiles(full_name), section:sections(name, class:classes(name))"
          )
          .eq("teacher_id", selectedTeacher)
          .in("section_id", secIds)
          .order("day_of_week")
          .order("period_no");
        setTeacherTimetable(data || []);
      }
    }
  }

  async function handleSave() {
    const payload = {
      day_of_week: form.day_of_week,
      period_no: form.period_no,
      start_time: form.start_time,
      end_time: form.end_time,
      subject_id: form.subject_id || null,
      teacher_id: form.teacher_id || null,
    };

    let error;
    if (editingId) {
      ({ error } = await supabase
        .from("timetable")
        .update({
          ...payload,
          section_id: form.section_id || editingSectionId,
        })
        .eq("id", editingId));
    } else {
      if (!form.section_id) {
        setMessage({ text: "Please select a section.", type: "error" });
        return;
      }
      ({ error } = await supabase
        .from("timetable")
        .insert({ ...payload, section_id: form.section_id }));
    }

    if (error) {
      setMessage({ text: "Error: " + error.message, type: "error" });
      return;
    }

    setShowForm(false);
    setMessage({ text: editingId ? "Updated!" : "Added!", type: "success" });
    await refreshTimetable();
  }

  async function handleDelete(entryId) {
    if (!confirm("Delete this period?")) return;
    await supabase.from("timetable").delete().eq("id", entryId);
    setMessage({ text: "Deleted.", type: "success" });
    if (activeTab === "class")
      setClassTimetable((prev) => prev.filter((t) => t.id !== entryId));
    else setTeacherTimetable((prev) => prev.filter((t) => t.id !== entryId));
  }

  // ====================  RENDER  ====================
  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6 font-[family-name:var(--font-display)]">
        Timetable Management
      </h1>

      {message.text && (
        <div
          className={`mb-4 p-3 rounded-xl text-sm ${
            message.type === "error"
              ? "bg-red-900/20 text-red-400"
              : "bg-green-900/20 text-green-400"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* ---- Institution + Tab Switcher ---- */}
      <div className="flex flex-wrap gap-3 mb-6 items-end">
        {assignedInsts.length === 1 ? (
          <div className="w-48">
            <label className="text-gold-200 text-sm block mb-1">Institution</label>
            <input
              type="text"
              value={assignedInsts[0]?.name || ""}
              disabled
              className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 cursor-not-allowed opacity-70"
            />
          </div>
        ) : assignedInsts.length > 1 ? (
          <div className="w-48">
            <CustomSelect
              value={filterInstitution}
              onChange={(v) => {
                setFilterInstitution(v);
                setFilterClass("");
                setFilterSection("");
                setSelectedTeacher("");
              }}
              options={assignedInsts.map((i) => ({ value: i.id, label: i.name }))}
              placeholder="Select Institution"
            />
          </div>
        ) : (
          <p className="text-gold-200/60 text-sm self-end">
            {instsReady ? "No institution assigned." : "Loading…"}
          </p>
        )}

        <button
          onClick={() => setActiveTab("class")}
          className={`px-4 py-2 rounded-full text-sm font-semibold transition border ${
            activeTab === "class"
              ? "bg-gold-500/10 border-gold-500 text-gold-400"
              : "bg-royal-800 border-white/10 text-gold-200 hover:border-gold-500/40"
          }`}
        >
          Class Timetable
        </button>
        <button
          onClick={() => setActiveTab("teacher")}
          className={`px-4 py-2 rounded-full text-sm font-semibold transition border ${
            activeTab === "teacher"
              ? "bg-gold-500/10 border-gold-500 text-gold-400"
              : "bg-royal-800 border-white/10 text-gold-200 hover:border-gold-500/40"
          }`}
        >
          Teacher Timetable
        </button>
      </div>

      {/* ==================== CLASS TAB ==================== */}
      {activeTab === "class" && (
        <div>
          <div className="flex flex-wrap gap-3 mb-6 items-end">
            <div className="w-48">
              <CustomSelect
                value={filterClass}
                onChange={(v) => {
                  setFilterClass(v);
                  setFilterSection("");
                }}
                options={classes.map((c) => ({ value: c.id, label: c.name }))}
                placeholder="Class"
                disabled={!filterInstitution}
              />
            </div>
            <div className="w-48">
              <CustomSelect
                value={filterSection}
                onChange={setFilterSection}
                options={sections.map((s) => ({ value: s.id, label: s.name }))}
                placeholder="Section"
                disabled={!filterClass}
              />
            </div>
            {filterSection && (
              <button
                onClick={openClassAddForm}
                className="bg-gold-500 text-royal-950 px-4 py-2 rounded-full text-sm font-semibold hover:bg-gold-400 transition"
              >
                Add Period
              </button>
            )}
          </div>

          {loadingClass ? (
            <p className="text-gold-200/60">Loading…</p>
          ) : !filterSection ? (
            <p className="text-gold-200/60">Select a section to view/edit its timetable.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border border-white/10 rounded-2xl overflow-hidden">
                <thead>
                  <tr className="bg-royal-900/30">
                    <th className="py-3 px-4 text-gold-400 text-xs uppercase">Period</th>
                    {dayShort.map((d) => (
                      <th key={d} className="py-3 px-4 text-gold-400 text-xs uppercase">
                        {d}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {classGrid.map((row, i) => (
                    <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                      <td className="py-3 px-4 text-white font-mono text-sm">{i + 1}</td>
                      {row.map((cell, j) => (
                        <td
                          key={j}
                          className="py-2 px-3 border-l border-white/5 min-w-[150px]"
                        >
                          {cell ? (
                            <div className="space-y-1 relative group">
                              <div className="text-white text-xs font-medium">
                                {cell[0]?.subject?.name || "—"}
                              </div>
                              <div className="text-gold-200/60 text-xs">
                                {cell[0]?.start_time?.slice(0, 5)} -{" "}
                                {cell[0]?.end_time?.slice(0, 5)}
                              </div>
                              <div className="text-gold-200/60 text-xs">
                                {cell[0]?.teacher?.full_name || ""}
                              </div>
                              <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 flex gap-1 transition">
                                <button
                                  onClick={() => openEditFormFromEntry(cell[0], "class")}
                                  className="text-blue-400 text-xs hover:text-blue-300"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDelete(cell[0].id)}
                                  className="text-red-400 text-xs hover:text-red-300"
                                >
                                  Del
                                </button>
                              </div>
                            </div>
                          ) : (
                            <span className="text-gold-200/20 text-xs">—</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================== TEACHER TAB ==================== */}
      {activeTab === "teacher" && (
        <div>
          <div className="flex flex-wrap gap-3 mb-6 items-end">
            <div className="w-64">
              <CustomSelect
                value={selectedTeacher}
                onChange={setSelectedTeacher}
                options={teachers.map((t) => ({ value: t.id, label: t.full_name }))}
                placeholder="Select a teacher"
                disabled={!filterInstitution}
              />
            </div>
            {selectedTeacher && (
              <button
                onClick={openTeacherAddForm}
                className="bg-gold-500 text-royal-950 px-4 py-2 rounded-full text-sm font-semibold hover:bg-gold-400 transition"
              >
                Add Period
              </button>
            )}
          </div>

          {loadingTeacher ? (
            <p className="text-gold-200/60">Loading…</p>
          ) : !selectedTeacher ? (
            <p className="text-gold-200/60">Select a teacher to view their personal timetable.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border border-white/10 rounded-2xl overflow-hidden">
                <thead>
                  <tr className="bg-royal-900/30">
                    <th className="py-3 px-4 text-gold-400 text-xs uppercase">Period</th>
                    {dayShort.map((d) => (
                      <th key={d} className="py-3 px-4 text-gold-400 text-xs uppercase">
                        {d}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {teacherGrid.map((row, i) => (
                    <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                      <td className="py-3 px-4 text-white font-mono text-sm">{i + 1}</td>
                      {row.map((cell, j) => (
                        <td
                          key={j}
                          className="py-2 px-3 border-l border-white/5 min-w-[180px]"
                        >
                          {cell && cell.length > 0 ? (
                            <div className="space-y-2">
                              {cell.map((entry) => (
                                <div
                                  key={entry.id}
                                  className="relative group bg-royal-800/20 p-1 rounded"
                                >
                                  <div className="text-white text-xs font-medium">
                                    {entry.subject?.name || "—"}
                                  </div>
                                  <div className="text-gold-200/50 text-xs">
                                    {entry.start_time?.slice(0, 5)} -{" "}
                                    {entry.end_time?.slice(0, 5)}
                                  </div>
                                  <div className="text-gold-200/50 text-xs">
                                    Sec: {entry.section?.name} ({entry.section?.class?.name})
                                  </div>
                                  <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 flex gap-1 transition">
                                    <button
                                      onClick={() => openEditFormFromEntry(entry, "teacher")}
                                      className="text-blue-400 text-xs hover:text-blue-300"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      onClick={() => handleDelete(entry.id)}
                                      className="text-red-400 text-xs hover:text-red-300"
                                    >
                                      Del
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-gold-200/20 text-xs">—</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================== ADD / EDIT MODAL ==================== */}
      {showForm && (
        <Modal onClose={() => setShowForm(false)}>
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-gold-400">
              {editingId ? "Edit Period" : "Add Period"}
              {formTab === "class" ? " (Class)" : " (Teacher)"}
            </h2>

            {/* ---- TEACHER TAB FORM ---- */}
            {formTab === "teacher" && (
              <>
                {/* Class selector */}
                <div>
                  <label className="text-gold-200 text-sm">Class</label>
                  <select
                    value={teacherAddClass}
                    onChange={(e) => {
                      setTeacherAddClass(e.target.value);
                      setForm({ ...form, section_id: "" }); // reset section when class changes
                    }}
                    className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
                  >
                    <option value="">Select class</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                {/* Section selector (filtered by chosen class) */}
                <div>
                  <label className="text-gold-200 text-sm">Section</label>
                  <select
                    value={form.section_id}
                    onChange={(e) => setForm({ ...form, section_id: e.target.value })}
                    disabled={!teacherAddClass}
                    className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <option value="">Select section</option>
                    {teacherSections.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {/* ---- CLASS TAB FORM ---- */}
            {formTab === "class" && (
              <div>
                <label className="text-gold-200 text-sm">Section</label>
                <input
                  type="text"
                  value={sections.find((s) => s.id === form.section_id)?.name || "—"}
                  disabled
                  className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1 cursor-not-allowed opacity-70"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-gold-200 text-sm">Day</label>
                <select
                  value={form.day_of_week}
                  onChange={(e) =>
                    setForm({ ...form, day_of_week: parseInt(e.target.value) })
                  }
                  className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
                >
                  {daysFull.map((d) => (
                    <option key={d.value} value={d.value}>{d.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-gold-200 text-sm">Period #</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={form.period_no}
                  onChange={(e) =>
                    setForm({ ...form, period_no: parseInt(e.target.value) || 1 })
                  }
                  className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
                />
              </div>
              <div>
                <label className="text-gold-200 text-sm">Start Time</label>
                <input
                  type="time"
                  value={form.start_time}
                  onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                  className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
                />
              </div>
              <div>
                <label className="text-gold-200 text-sm">End Time</label>
                <input
                  type="time"
                  value={form.end_time}
                  onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                  className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
                />
              </div>
              <div>
                <label className="text-gold-200 text-sm">Subject</label>
                <select
                  value={form.subject_id}
                  onChange={(e) => setForm({ ...form, subject_id: e.target.value })}
                  className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
                >
                  <option value="">Select</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              {/* ---- TEACHER SELECTOR (visible for class tab) ---- */}
              {formTab === "class" && (
                <div>
                  <label className="text-gold-200 text-sm">Teacher</label>
                  <select
                    value={form.teacher_id}
                    onChange={(e) => setForm({ ...form, teacher_id: e.target.value })}
                    className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
                  >
                    <option value="">Select</option>
                    {teacherList.map((t) => (
                      <option key={t.id} value={t.id}>{t.full_name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* ---- TEACHER PRE‑FILLED (for teacher tab) ---- */}
              {formTab === "teacher" && (
                <div>
                  <label className="text-gold-200 text-sm">Teacher</label>
                  <input
                    type="text"
                    value={teacherList.find((t) => t.id === form.teacher_id)?.full_name || "—"}
                    disabled
                    className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1 cursor-not-allowed opacity-70"
                  />
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={handleSave}
                className="flex-1 bg-gold-500 text-royal-950 py-2 rounded-full font-semibold"
              >
                {editingId ? "Update" : "Save"}
              </button>
              <button
                onClick={() => setShowForm(false)}
                className="flex-1 border border-gold-500/40 text-gold-400 py-2 rounded-full"
              >
                Cancel
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}