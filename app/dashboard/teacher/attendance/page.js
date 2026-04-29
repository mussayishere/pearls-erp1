"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export default function TeacherAttendance() {
  const { user } = useAuth();

  // ----- Section -----
  const [sections, setSections] = useState([]);
  const [selectedSection, setSelectedSection] = useState("");

  // ----- Accordion -----
  const [activeTab, setActiveTab] = useState("today");

  // ----- Today -----
  const [today] = useState(() => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" }));
  const [todayStudents, setTodayStudents] = useState([]);
  const [todayAttendance, setTodayAttendance] = useState({});
  const [todaySubmitted, setTodaySubmitted] = useState(false);
  const [loadingToday, setLoadingToday] = useState(false);
  const [saving, setSaving] = useState(false);

  // ----- Previous -----
  const [availableDates, setAvailableDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [prevStudents, setPrevStudents] = useState([]);
  const [prevAttendance, setPrevAttendance] = useState({});
  const [prevEditable, setPrevEditable] = useState(false);
  const [modifyMode, setModifyMode] = useState(false);
  const [loadingPrev, setLoadingPrev] = useState(false);

  const statusOptions = [
    { value: "present", label: "P" },
    { value: "absent", label: "A" },
    { value: "late", label: "L" },
    { value: "leave", label: "Lv" },
  ];

  // ----- Fetch teacher's assigned sections -----
  useEffect(() => {
    if (!user) return;
    const fetchSections = async () => {
      const { data } = await supabase
        .from("sections")
        .select("id, name, class:classes(name, institution:institutions(name))")
        .eq("class_teacher_id", user.id);
      setSections(data || []);
      if (data && data.length === 1) setSelectedSection(data[0].id);
    };
    fetchSections();
  }, [user]);

  // ---- Load today's students & existing attendance ----
  useEffect(() => {
    if (!selectedSection) { setTodayStudents([]); setTodayAttendance({}); setTodaySubmitted(false); return; }
    setLoadingToday(true);
    (async () => {
      const { data: enrolls } = await supabase.from("student_enrollments").select("student:profiles(id, full_name)").eq("section_id", selectedSection);
      const studentList = (enrolls || []).map(e => e.student).filter(Boolean);
      setTodayStudents(studentList);

      if (studentList.length > 0) {
        const ids = studentList.map(s => s.id);
        const { data: records } = await supabase.from("attendance").select("student_id, status").in("student_id", ids).eq("date", today);
        if (records && records.length > 0) {
          setTodaySubmitted(true);
          const map = {};
          records.forEach(r => (map[r.student_id] = r.status));
          studentList.forEach(s => { if (!map[s.id]) map[s.id] = "present"; });
          setTodayAttendance(map);
        } else {
          setTodaySubmitted(false);
          const map = {};
          studentList.forEach(s => (map[s.id] = "present"));
          setTodayAttendance(map);
        }
      }
      setLoadingToday(false);
    })();
  }, [selectedSection, today]);

  // ---- Previous: fetch all dates for this section ----
  useEffect(() => {
    if (!selectedSection) return;
    const fetchDates = async () => {
      const { data } = await supabase.from("attendance").select("date").eq("section_id", selectedSection).order("date", { ascending: false });
      if (data) setAvailableDates([...new Set(data.map(d => d.date))]);
    };
    fetchDates();
  }, [selectedSection]);

  // ---- Handle click on a previous date ----
  const handleDateClick = async (date) => {
    setSelectedDate(date);
    setModifyMode(false);
    setLoadingPrev(true);
    const { data: enrolls } = await supabase.from("student_enrollments").select("student:profiles(id, full_name)").eq("section_id", selectedSection);
    const studentList = (enrolls || []).map(e => e.student).filter(Boolean);
    setPrevStudents(studentList);

    const { data: records } = await supabase.from("attendance").select("student_id, status, marked_at, created_at").eq("section_id", selectedSection).eq("date", date);
    if (records && records.length > 0) {
      const map = {};
      let maxMarked = new Date(0);
      records.forEach(r => {
        map[r.student_id] = r.status;
        const time = r.marked_at ? new Date(r.marked_at) : new Date(r.created_at);
        if (!isNaN(time) && time > maxMarked) maxMarked = time;
      });
      if (maxMarked.getTime() === 0) maxMarked = new Date(date + "T00:00:00");

      studentList.forEach(s => { if (!map[s.id]) map[s.id] = "present"; });
      setPrevAttendance(map);

      const hoursDiff = (Date.now() - maxMarked.getTime()) / (1000 * 60 * 60);
      setPrevEditable(hoursDiff < 28);
    } else {
      setPrevAttendance({});
      setPrevEditable(false);
    }
    setLoadingPrev(false);
  };

  // ========== TODAY actions ==========
  const handleStatusChangeToday = (id, val) => { if (todaySubmitted) return; setTodayAttendance(prev => ({ ...prev, [id]: val })); };

  const saveTodayAttendance = async () => {
    setSaving(true);
    const rows = Object.entries(todayAttendance).map(([id, status]) => ({
      student_id: id, section_id: selectedSection, date: today, status, marked_by: user.id, marked_at: new Date().toISOString()
    }));
    const { error } = await supabase.from("attendance").upsert(rows, { onConflict: "student_id,date" });
    if (!error) setTodaySubmitted(true);
    setSaving(false);
  };

  // ========== PREVIOUS actions ==========
  const handleStatusChangePrev = (id, val) => {
    if (!modifyMode && prevEditable) setModifyMode(true);
    if (!modifyMode && !prevEditable) return;
    setPrevAttendance(prev => ({ ...prev, [id]: val }));
  };

  const savePrevAttendance = async () => {
    const rows = Object.entries(prevAttendance).map(([id, status]) => ({
      student_id: id, section_id: selectedSection, date: selectedDate, status, marked_by: user.id, marked_at: new Date().toISOString()
    }));
    await supabase.from("attendance").upsert(rows, { onConflict: "student_id,date" });
    setModifyMode(false);
    handleDateClick(selectedDate);
  };

  const section = sections.find(s => s.id === selectedSection);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white font-[family-name:var(--font-display)]">Attendance</h1>
        {section && <div className="text-sm text-gold-200/60">{section.class?.name} - {section.name} &nbsp;|&nbsp; {section.class?.institution?.name}</div>}
      </div>

      {sections.length > 1 && (
        <div className="mb-6 w-64">
          <label className="text-gold-200 text-sm block mb-1">Your Section</label>
          <select value={selectedSection} onChange={e => setSelectedSection(e.target.value)} className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-2 text-gold-200 w-full">
            {sections.map(s => <option key={s.id} value={s.id}>{s.name} ({s.class?.name})</option>)}
          </select>
        </div>
      )}

      {/* ===== ACCORDION HEADERS ===== */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <button onClick={() => setActiveTab("today")}
          className={`p-4 rounded-2xl text-lg font-semibold font-[family-name:var(--font-display)] transition border ${
            activeTab === "today" ? "bg-gold-500/10 border-gold-500 text-gold-400" : "bg-royal-900/30 border-white/10 text-gold-200/60 hover:border-gold-500/40"
          }`}>Today's Attendance</button>
        <button onClick={() => setActiveTab("prev")}
          className={`p-4 rounded-2xl text-lg font-semibold font-[family-name:var(--font-display)] transition border ${
            activeTab === "prev" ? "bg-gold-500/10 border-gold-500 text-gold-400" : "bg-royal-900/30 border-white/10 text-gold-200/60 hover:border-gold-500/40"
          }`}>Previous Records</button>
      </div>

      {/* ===== TODAY ===== */}
      {activeTab === "today" && (
        <div className="bg-royal-900/20 border border-white/10 rounded-2xl p-5">
          <h2 className="text-lg font-semibold text-gold-400 mb-4">Today's Attendance</h2>
          <div className="mb-4">
            <label className="text-gold-200 text-sm">Date</label>
            <input type="text" value={today} disabled className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1 cursor-not-allowed opacity-70" />
          </div>
          {loadingToday ? <p className="text-gold-200/60">Loading…</p> : todaySubmitted ? (
            <>
              <div className="bg-green-900/10 border border-green-500/30 rounded-xl p-4 mb-4 text-green-400 text-sm">Today's attendance has been recorded. View or edit in Previous Records.</div>
              <table className="w-full text-left text-sm">
                <thead><tr className="border-b border-white/10 text-gold-400 text-xs uppercase"><th className="py-2 px-3">Student</th><th className="py-2 px-3">Status</th></tr></thead>
                <tbody>{todayStudents.map(s => (<tr key={s.id}><td className="py-2 px-3 text-white">{s.full_name}</td><td className="py-2 px-3 text-gold-200">{todayAttendance[s.id] || "present"}</td></tr>))}</tbody>
              </table>
            </>
          ) : (
            <>
              <table className="w-full text-left text-sm mb-4">
                <thead><tr className="border-b border-white/10 text-gold-400 text-xs uppercase"><th className="py-2 px-3">Student</th><th className="py-2 px-3">Status</th></tr></thead>
                <tbody>{todayStudents.map(s => (
                  <tr key={s.id} className="border-b border-white/5">
                    <td className="py-2 px-3 text-white">{s.full_name}</td>
                    <td className="py-2 px-3"><div className="flex gap-1">{statusOptions.map(opt => (
                      <button key={opt.value} onClick={() => handleStatusChangeToday(s.id, opt.value)} className={`px-3 py-1 rounded-full text-xs font-medium transition ${todayAttendance[s.id] === opt.value ? "bg-gold-500 text-royal-950" : "bg-royal-800 text-gold-200/60 hover:bg-royal-700"}`}>{opt.label}</button>
                    ))}</div></td>
                  </tr>
                ))}</tbody>
              </table>
              <button onClick={saveTodayAttendance} disabled={saving} className="bg-gold-500 text-royal-950 px-6 py-2 rounded-full font-semibold hover:bg-gold-400 transition">{saving ? "Saving…" : "Submit Attendance"}</button>
            </>
          )}
        </div>
      )}

      {/* ===== PREVIOUS ===== */}
      {activeTab === "prev" && (
        <div className="bg-royal-900/20 border border-white/10 rounded-2xl p-5">
          <h2 className="text-lg font-semibold text-gold-400 mb-4">Previous Records</h2>
          {availableDates.length === 0 ? <p className="text-gold-200/60">No previous records.</p> : (
            <>
              <div className="flex flex-wrap gap-2 mb-4">
                {availableDates.map(d => (
                  <button key={d} onClick={() => handleDateClick(d)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition border ${selectedDate === d ? "bg-gold-500/20 border-gold-500 text-gold-400" : "bg-royal-800 border-white/10 text-gold-200 hover:border-gold-500/40"}`}>{d}</button>
                ))}
              </div>
              {selectedDate && (
                loadingPrev ? <p className="text-gold-200/60">Loading…</p> : (
                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="text-white text-sm font-semibold">{selectedDate}</h3>
                      {prevEditable && !modifyMode && <button onClick={() => setModifyMode(true)} className="text-xs bg-gold-500/20 border border-gold-500/50 text-gold-400 px-3 py-1 rounded-full hover:bg-gold-500/30">Modify</button>}
                      {modifyMode && <button onClick={savePrevAttendance} className="text-xs bg-gold-500 text-royal-950 px-3 py-1 rounded-full hover:bg-gold-400">Save Changes</button>}
                    </div>
                    <table className="w-full text-left text-sm">
                      <thead><tr className="border-b border-white/10 text-gold-400 text-xs uppercase"><th className="py-2 px-3">Student</th><th className="py-2 px-3">Status</th></tr></thead>
                      <tbody>{prevStudents.map(s => (
                        <tr key={s.id} className="border-b border-white/5">
                          <td className="py-2 px-3 text-white">{s.full_name}</td>
                          <td className="py-2 px-3">
                            {modifyMode ? <div className="flex gap-1">{statusOptions.map(opt => (
                              <button key={opt.value} onClick={() => handleStatusChangePrev(s.id, opt.value)} className={`px-3 py-1 rounded-full text-xs font-medium transition ${prevAttendance[s.id] === opt.value ? "bg-gold-500 text-royal-950" : "bg-royal-800 text-gold-200/60 hover:bg-royal-700"}`}>{opt.label}</button>
                            ))}</div> : <span className="text-gold-200">{prevAttendance[s.id] || "present"}</span>}
                          </td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                )
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}