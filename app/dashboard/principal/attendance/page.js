"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

/* ========== Portal‑based Custom Select ========== */
function CustomSelect({ value, onChange, options, disabled = false, placeholder = "Select…" }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });
  const ref = useRef(null);

  const selectedLabel = options.find((o) => o.value === value)?.label || placeholder;

  const updateCoords = () => {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect();
      setCoords({
        top: rect.bottom + window.scrollY,
        left: rect.left + window.scrollX,
        width: rect.width,
      });
    }
  };

  const handleToggle = () => { if (disabled) return; if (!open) { updateCoords(); setOpen(true); } else setOpen(false); };

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target) && !document.getElementById("custom-dropdown-list")?.contains(e.target))
        setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = () => updateCoords();
    window.addEventListener("scroll", handler, true);
    window.addEventListener("resize", handler);
    return () => {
      window.removeEventListener("scroll", handler, true);
      window.removeEventListener("resize", handler);
    };
  }, [open]);

  return (
    <>
      <button ref={ref} type="button" disabled={disabled} onClick={handleToggle}
        className={`bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-left flex items-center justify-between w-full transition ${
          disabled ? "cursor-not-allowed opacity-60" : "hover:border-gold-500/50"
        }`}>
        <span className={`text-sm truncate ${value ? "text-gold-200" : "text-gold-200/40"}`}>{selectedLabel}</span>
        <svg className={`w-4 h-4 text-gold-400 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
      </button>
      {open && createPortal(
        <div id="custom-dropdown-list" className="fixed z-[9999] rounded-xl border border-white/10 bg-royal-800/90 backdrop-blur-2xl shadow-2xl overflow-hidden" style={{ top: coords.top + 4, left: coords.left, width: coords.width }}>
          {options.map(opt => (<div key={opt.value} onMouseDown={e => { e.preventDefault(); e.stopPropagation(); onChange(opt.value); setOpen(false); }} className="px-4 py-3 text-gold-200 hover:bg-white/5 cursor-pointer transition text-sm">{opt.label}</div>))}
        </div>, document.body)}
    </>
  );
}

export default function PrincipalAttendance() {
  const { user, profile } = useAuth();

  // ----- Institution handling -----
  const [institutions, setInstitutions] = useState([]);
  const [selectedInstitution, setSelectedInstitution] = useState("");

  // Admin‑style filters
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [sections, setSections] = useState([]);
  const [selectedSection, setSelectedSection] = useState("");

  // ----- Academic year -----
  const [academicYear, setAcademicYear] = useState("");
  const [monthsData, setMonthsData] = useState([]);
  const [expandedMonths, setExpandedMonths] = useState({});
  const [calendarLoading, setCalendarLoading] = useState(false);

  // ----- Date detail (read‑only) -----
  const [selectedDate, setSelectedDate] = useState(null);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loadingDetail, setLoadingDetail] = useState(false);

  const today = new Date().toISOString().split("T")[0];

  // ---- Fetch principal's assigned institutions ----
  useEffect(() => {
    if (!user) return;
    const fetchInsts = async () => {
      const { data: userInsts } = await supabase.from("user_institutions").select("institution_id").eq("user_id", user.id);
      const ids = userInsts?.map((u) => u.institution_id) || [];
      if (ids.length === 0 && profile?.primary_institution) {
        ids.push(profile.primary_institution);
      }
      if (ids.length === 0) return;

      const { data: insts } = await supabase.from("institutions").select("id, name").in("id", ids);
      setInstitutions(insts || []);

      if (insts && insts.length === 1) {
        setSelectedInstitution(insts[0].id);
      }
    };
    fetchInsts();
  }, [user, profile]);

  // ---- Academic year calculation ----
  useEffect(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const startYear = month >= 4 ? year : year - 1;
    setAcademicYear(`${startYear}-${startYear + 1}`);
  }, []);

  // ---- Fetch classes when institution changes ----
  useEffect(() => {
    if (!selectedInstitution) { setClasses([]); setSelectedClass(""); setSections([]); setSelectedSection(""); return; }
    supabase.from("classes").select("id, name").eq("institution_id", selectedInstitution).order("name").then(({ data }) => setClasses(data || []));
  }, [selectedInstitution]);

  // ---- Fetch sections when class changes ----
  useEffect(() => {
    if (!selectedClass) { setSections([]); setSelectedSection(""); return; }
    supabase.from("sections").select("id, name").eq("class_id", selectedClass).order("name").then(({ data }) => setSections(data || []));
  }, [selectedClass]);

  // ---- Build calendar when section/year set ----
  useEffect(() => {
    if (!selectedSection || !academicYear) { setMonthsData([]); return; }

    const [startStr, endStr] = academicYear.split("-");
    const startYear = parseInt(startStr, 10);
    const endYear = parseInt(endStr, 10);
    const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

    const months = [];
    let y = startYear, m = 4;
    while (true) {
      const lastDay = new Date(y, m, 0).getDate();
      const dates = [];
      for (let d = 1; d <= lastDay; d++) {
        if (new Date(y, m - 1, d).getDay() !== 0) {
          dates.push({ date: `${y}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`, missing: true });
        }
      }
      if (dates.length > 0) months.push({ monthKey: `${y}-${String(m).padStart(2,"0")}`, monthName: `${monthNames[m-1]} ${y}`, dates });

      m += 1;
      if (m > 12) { m = 1; y += 1; }
      if (y === endYear && m > 3) break;
    }

    const fetchAndUpdate = async () => {
      setCalendarLoading(true);
      const firstDate = `${startYear}-04-01`;
      const lastDate = `${endYear}-03-31`;
      const { data: existing } = await supabase.from("attendance").select("date").eq("section_id", selectedSection).gte("date", firstDate).lte("date", lastDate);
      const existingSet = new Set((existing || []).map(e => e.date));
      const updated = months.map(mo => ({ ...mo, dates: mo.dates.map(d => ({ ...d, missing: !existingSet.has(d.date) })) }));
      setMonthsData(updated);
      setCalendarLoading(false);
      setExpandedMonths({ [today.substring(0,7)]: true });
    };
    fetchAndUpdate();
  }, [selectedSection, academicYear]);

  // ---- Date click (read‑only) ----
  const handleDateClick = async (date) => {
    setSelectedDate(date);
    setLoadingDetail(true);
    const { data: enrolls } = await supabase.from("student_enrollments").select("student:profiles(id, full_name)").eq("section_id", selectedSection);
    const studentList = (enrolls || []).map(e => e.student).filter(Boolean);
    setStudents(studentList);

    const { data: records } = await supabase.from("attendance").select("student_id, status").eq("section_id", selectedSection).eq("date", date);
    const map = {};
    if (records) records.forEach(r => { map[r.student_id] = r.status; });
    setAttendance(map);
    setLoadingDetail(false);
  };

  const toggleMonth = (monthKey) => setExpandedMonths(prev => ({ ...prev, [monthKey]: !prev[monthKey] }));

  const statusColors = {
    present: "text-green-400 bg-green-500/10",
    absent: "text-red-400 bg-red-500/10",
    late: "text-yellow-400 bg-yellow-500/10",
    leave: "text-blue-400 bg-blue-500/10",
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6 font-[family-name:var(--font-display)]">Attendance Overview</h1>

      {/* ===== FILTERS ===== */}
      <div className="flex flex-wrap gap-3 mb-6 items-end">
        {/* Institution */}
        <div className="w-48">
          <label className="text-gold-200 text-sm block mb-1">Institution</label>
          {institutions.length === 1 ? (
            <input
              type="text"
              value={institutions[0]?.name || ""}
              disabled
              className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 cursor-not-allowed opacity-70"
            />
          ) : (
            <CustomSelect
              value={selectedInstitution}
              onChange={(val) => { setSelectedInstitution(val); setSelectedClass(""); setSelectedSection(""); }}
              options={institutions.map(i => ({ value: i.id, label: i.name }))}
              placeholder="Select institution"
            />
          )}
        </div>

        {/* Class */}
        <div className="w-48">
          <label className="text-gold-200 text-sm block mb-1">Class</label>
          <CustomSelect
            value={selectedClass}
            onChange={(val) => { setSelectedClass(val); setSelectedSection(""); }}
            options={classes.map(c => ({ value: c.id, label: c.name }))}
            placeholder="Select class"
            disabled={!selectedInstitution}
          />
        </div>

        {/* Section */}
        <div className="w-48">
          <label className="text-gold-200 text-sm block mb-1">Section</label>
          <CustomSelect
            value={selectedSection}
            onChange={(val) => setSelectedSection(val)}
            options={sections.map(s => ({ value: s.id, label: s.name }))}
            placeholder="Select section"
            disabled={!selectedClass}
          />
        </div>

        <button onClick={() => { setSelectedInstitution(institutions.length === 1 ? institutions[0]?.id : ""); setSelectedClass(""); setSelectedSection(""); }}
          className="border border-gold-500/40 text-gold-400 px-4 py-2 rounded-full text-sm hover:bg-gold-500/10 transition"
        >Reset Filters</button>
      </div>

      {/* ===== ACADEMIC YEAR HEADER (read‑only, no CSV) ===== */}
      {selectedSection && academicYear && (
        <div className="mb-4">
          <span className="text-gold-400 font-semibold text-lg font-[family-name:var(--font-display)]">Academic Year: {academicYear}</span>
        </div>
      )}

      {/* ===== CALENDAR MONTHS ===== */}
      {selectedSection && (
        <div className="bg-royal-900/20 border border-white/10 rounded-2xl p-5 mb-6">
          <h2 className="text-lg font-semibold text-gold-400 mb-4">Attendance Dates</h2>
          {calendarLoading ? <p className="text-gold-200/60">Loading…</p> : monthsData.length === 0 ? <p className="text-gold-200/60">No school days.</p> : monthsData.map(month => (
            <div key={month.monthKey} className="mb-3">
              <button onClick={() => toggleMonth(month.monthKey)} className="flex items-center gap-2 text-gold-300 font-semibold text-sm hover:text-gold-200 transition w-full text-left">
                <svg className={`w-4 h-4 transition-transform ${expandedMonths[month.monthKey] ? "rotate-90" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                {month.monthName}
                <span className="text-gold-200/60 text-xs ml-2">({month.dates.filter(d => !d.missing).length}/{month.dates.length} marked)</span>
              </button>
              {expandedMonths[month.monthKey] && (
                <div className="flex flex-wrap gap-2 ml-6 mt-2">
                  {month.dates.map(d => {
                    const isToday = d.date === today;
                    const isFuture = d.date > today;
                    return (
                      <button key={d.date} disabled={isFuture} onClick={() => !isFuture && handleDateClick(d.date)}
                        className={`relative px-3 py-1.5 rounded-lg text-sm font-medium transition border ${
                          isFuture ? "bg-royal-900/30 border-white/5 text-gold-200/20 cursor-not-allowed"
                          : selectedDate === d.date ? "bg-gold-500/20 border-gold-500 text-gold-400"
                          : d.missing ? "bg-red-900/20 border-red-500/50 text-red-400 hover:bg-red-900/30"
                          : "bg-royal-800 border-white/10 text-gold-200 hover:border-gold-500/40"
                        } ${isToday ? "ring-2 ring-gold-400/50" : ""}`}
                      >{parseInt(d.date.split("-")[2], 10)}</button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ===== DATE DETAIL (READ‑ONLY) ===== */}
      {selectedDate && (
        <div className="bg-royal-900/20 border border-white/10 rounded-2xl p-5">
          <h3 className="text-white text-lg font-semibold mb-4">{selectedDate} – Attendance</h3>
          {loadingDetail ? <p className="text-gold-200/60">Loading…</p> : students.length > 0 ? (
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-white/10 text-gold-400 text-xs uppercase"><th className="py-2 px-3">Student</th><th className="py-2 px-3">Status</th></tr></thead>
              <tbody>
                {students.map(s => (
                  <tr key={s.id} className="border-b border-white/5">
                    <td className="py-2 px-3 text-white">{s.full_name}</td>
                    <td className="py-2 px-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[attendance[s.id]] || "text-gray-400 bg-royal-800"}`}>
                        {attendance[s.id] || "Unmarked"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="text-gold-200/60">No students enrolled in this section.</p>}
        </div>
      )}
    </div>
  );
}