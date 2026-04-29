"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

/* ========== Portal-based Custom Select ========== */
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

  const handleToggle = () => {
    if (disabled) return;
    if (!open) {
      updateCoords();
      setOpen(true);
    } else setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (
        ref.current &&
        !ref.current.contains(e.target) &&
        !document.getElementById("custom-dropdown-list")?.contains(e.target)
      ) {
        setOpen(false);
      }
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
      <button
        ref={ref}
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        className={`bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-left flex items-center justify-between w-full transition ${
          disabled ? "cursor-not-allowed opacity-60" : "hover:border-gold-500/50"
        }`}
      >
        <span className={`text-sm truncate ${value ? "text-gold-200" : "text-gold-200/40"}`}>
          {selectedLabel}
        </span>
        <svg
          className={`w-4 h-4 text-gold-400 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open &&
        createPortal(
          <div
            id="custom-dropdown-list"
            className="fixed z-[9999] rounded-xl border border-white/10 bg-royal-800/90 backdrop-blur-2xl shadow-2xl overflow-hidden max-h-72 overflow-y-auto"
            style={{ top: coords.top + 4, left: coords.left, width: coords.width }}
          >
            {options.length === 0 ? (
              <div className="px-4 py-3 text-gold-200/40 text-sm">No options</div>
            ) : (
              options.map((opt) => (
                <div
                  key={opt.value}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className="px-4 py-3 text-gold-200 hover:bg-white/5 cursor-pointer transition text-sm"
                >
                  {opt.label}
                </div>
              ))
            )}
          </div>,
          document.body
        )}
    </>
  );
}

/* ========== Helper: format date as YYYY-MM-DD without timezone shift ========== */
const formatDate = (year, month, day) => {
  const m = String(month).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
};

/* ========== Today's date string in local timezone ========== */
const getTodayString = () => {
  const t = new Date();
  return formatDate(t.getFullYear(), t.getMonth() + 1, t.getDate());
};

export default function AdminAttendance() {
  const { user } = useAuth();

  // ---- Filters ----
  const [institutions, setInstitutions] = useState([]);
  const [selectedInstitution, setSelectedInstitution] = useState("");
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [sections, setSections] = useState([]);
  const [selectedSection, setSelectedSection] = useState("");

  const [loadingClasses, setLoadingClasses] = useState(false);
  const [loadingSections, setLoadingSections] = useState(false);

  // ---- Academic year (auto, single) ----
  const [academicYear, setAcademicYear] = useState("");

  // ---- Calendar data ----
  const [monthsData, setMonthsData] = useState([]);
  const [expandedMonths, setExpandedMonths] = useState({});
  const [calendarLoading, setCalendarLoading] = useState(false);

  // ---- Date detail ----
  const [selectedDate, setSelectedDate] = useState(null);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  const today = getTodayString();

  const statusOptions = [
    { value: "present", label: "P", color: "bg-green-500" },
    { value: "absent", label: "A", color: "bg-red-500" },
    { value: "late", label: "L", color: "bg-yellow-500" },
    { value: "leave", label: "Lv", color: "bg-blue-500" },
  ];

  /* ===== Auto-clear save message after 3 seconds ===== */
  useEffect(() => {
    if (!message.text) return;
    const timer = setTimeout(() => setMessage({ text: "", type: "" }), 3000);
    return () => clearTimeout(timer);
  }, [message]);

  /* ===== Compute academic year (April – March) ===== */
  useEffect(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const startYear = month >= 4 ? year : year - 1;
    setAcademicYear(`${startYear}-${startYear + 1}`);
  }, []);

  /* ===== Fetch institutions on mount ===== */
  useEffect(() => {
    supabase
      .from("institutions")
      .select("*")
      .order("name")
      .then(({ data }) => setInstitutions(data || []));
  }, []);

  /* ===== Fetch classes when institution changes ===== */
  useEffect(() => {
    if (!selectedInstitution) {
      setClasses([]);
      setSelectedClass("");
      setSections([]);
      setSelectedSection("");
      return;
    }
    setLoadingClasses(true);
    supabase
      .from("classes")
      .select("id, name")
      .eq("institution_id", selectedInstitution)
      .order("name")
      .then(({ data }) => {
        setClasses(data || []);
        setLoadingClasses(false);
      });
  }, [selectedInstitution]);

  /* ===== Fetch sections when class changes ===== */
  useEffect(() => {
    if (!selectedClass) {
      setSections([]);
      setSelectedSection("");
      return;
    }
    setLoadingSections(true);
    supabase
      .from("sections")
      .select("id, name")
      .eq("class_id", selectedClass)
      .order("name")
      .then(({ data }) => {
        setSections(data || []);
        setLoadingSections(false);
      });
  }, [selectedClass]);

  /* ===== Reset detail when section changes ===== */
  useEffect(() => {
    setSelectedDate(null);
    setStudents([]);
    setAttendance({});
    setMessage({ text: "", type: "" });
  }, [selectedSection]);

  /* ===== Build calendar (April → March) when section/year set ===== */
  useEffect(() => {
    if (!selectedSection || !academicYear) {
      setMonthsData([]);
      return;
    }

    const [startStr, endStr] = academicYear.split("-");
    const startYear = parseInt(startStr, 10);
    const endYear = parseInt(endStr, 10);

    const monthNames = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];

    // Build months list April startYear → March endYear
    const months = [];
    let y = startYear;
    let m = 4;
    while (true) {
      const lastDay = new Date(y, m, 0).getDate();
      const dates = [];
      for (let d = 1; d <= lastDay; d++) {
        const dayOfWeek = new Date(y, m - 1, d).getDay();
        if (dayOfWeek !== 0) {
          dates.push({ date: formatDate(y, m, d), missing: true });
        }
      }
      if (dates.length > 0) {
        months.push({
          monthKey: `${y}-${String(m).padStart(2, "0")}`,
          monthName: `${monthNames[m - 1]} ${y}`,
          dates,
        });
      }
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
      if (y === endYear && m > 3) break;
    }

    // Fetch existing records to mark non-missing
    const fetchAndUpdate = async () => {
      setCalendarLoading(true);
      const firstDate = `${startYear}-04-01`;
      const lastDate = `${endYear}-03-31`;
      const { data: existing, error } = await supabase
        .from("attendance")
        .select("date")
        .eq("section_id", selectedSection)
        .gte("date", firstDate)
        .lte("date", lastDate);

      if (error) {
        console.error("Calendar fetch error:", error);
        setMonthsData(months);
        setCalendarLoading(false);
        return;
      }

      const existingSet = new Set((existing || []).map((e) => e.date));
      const updated = months.map((mo) => ({
        ...mo,
        dates: mo.dates.map((d) => ({ ...d, missing: !existingSet.has(d.date) })),
      }));

      setMonthsData(updated);
      setCalendarLoading(false);

      // Auto-expand current month
      const todayMonthKey = today.substring(0, 7);
      setExpandedMonths((prev) => ({ ...prev, [todayMonthKey]: true }));
    };

    fetchAndUpdate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSection, academicYear]);

  /* ===== Live status counters ===== */
  const counters = useMemo(() => {
    const c = { present: 0, absent: 0, late: 0, leave: 0, unmarked: 0 };
    students.forEach((s) => {
      const st = attendance[s.id];
      if (st && c[st] !== undefined) c[st] += 1;
      else c.unmarked += 1;
    });
    return c;
  }, [students, attendance]);

  /* ===== Click date → load students + existing records ===== */
  const handleDateClick = async (date) => {
    setSelectedDate(date);
    setLoadingDetail(true);
    setMessage({ text: "", type: "" });

    const { data: enrolls, error: enrollErr } = await supabase
      .from("student_enrollments")
      .select("student:profiles(id, full_name)")
      .eq("section_id", selectedSection);

    if (enrollErr) {
      setMessage({ text: "Could not load students: " + enrollErr.message, type: "error" });
      setLoadingDetail(false);
      return;
    }

    const studentList = (enrolls || []).map((e) => e.student).filter(Boolean);
    setStudents(studentList);

    const { data: records } = await supabase
      .from("attendance")
      .select("student_id, status")
      .eq("section_id", selectedSection)
      .eq("date", date);

    const map = {};
    if (records) records.forEach((r) => { map[r.student_id] = r.status; });
    // No "none" — leave unmarked students out of the map so we know they're untouched
    setAttendance(map);
    setLoadingDetail(false);
  };

  const handleStatusChange = (studentId, newStatus) => {
    setAttendance((prev) => ({ ...prev, [studentId]: newStatus }));
  };

  /* ===== Mark All Present (smart: only fills unmarked) ===== */
  const handleMarkAllUnmarkedPresent = () => {
    setAttendance((prev) => {
      const next = { ...prev };
      students.forEach((s) => {
        if (!next[s.id]) next[s.id] = "present";
      });
      return next;
    });
  };

  /* ===== Reset All to Present (destructive, with confirm) ===== */
  const handleResetAllToPresent = () => {
    if (!confirm("This will overwrite all current marks and set everyone to Present. Continue?")) {
      return;
    }
    const m = {};
    students.forEach((s) => { m[s.id] = "present"; });
    setAttendance(m);
  };

  /* ===== Save attendance ===== */
  const handleSave = async () => {
    if (!user) {
      setMessage({ text: "You must be logged in to save attendance.", type: "error" });
      return;
    }
    if (students.length === 0) {
      setMessage({ text: "No students to save.", type: "error" });
      return;
    }

    // Only save students that have a real status (skip unmarked)
    const validStatuses = ["present", "absent", "late", "leave"];
    const rowsToSave = Object.entries(attendance)
      .filter(([, status]) => validStatuses.includes(status))
      .map(([studentId, status]) => ({
        student_id: studentId,
        section_id: selectedSection,
        date: selectedDate,
        status,
        marked_by: user.id,
        marked_at: new Date().toISOString(),
      }));

    if (rowsToSave.length === 0) {
      setMessage({ text: "Mark at least one student before saving.", type: "error" });
      return;
    }

    setSaving(true);
    const { error } = await supabase
      .from("attendance")
      .upsert(rowsToSave, { onConflict: "student_id,date" });

    if (error) {
      setMessage({ text: "Error: " + error.message, type: "error" });
    } else {
      setMessage({
        text: `Saved ${rowsToSave.length} record${rowsToSave.length > 1 ? "s" : ""} successfully!`,
        type: "success",
      });
      // Mark this date as no longer missing in the calendar
      setMonthsData((prev) =>
        prev.map((mo) => ({
          ...mo,
          dates: mo.dates.map((d) =>
            d.date === selectedDate ? { ...d, missing: false } : d
          ),
        }))
      );
    }
    setSaving(false);
  };

  /* ===== Download CSV for academic year ===== */
  const downloadAcademicYearCSV = async () => {
    if (!selectedSection) return;
    const [startStr, endStr] = academicYear.split("-");
    const firstDate = `${startStr}-04-01`;
    const lastDate = `${endStr}-03-31`;

    const { data, error } = await supabase
      .from("attendance")
      .select(
        "date, status, student:profiles(full_name), section:sections(name, class:classes(name))"
      )
      .eq("section_id", selectedSection)
      .gte("date", firstDate)
      .lte("date", lastDate)
      .order("date");

    if (error) {
      alert("Could not download: " + error.message);
      return;
    }
    if (!data || data.length === 0) {
      alert("No attendance data for this academic year.");
      return;
    }

    // CSV-safe escape
    const esc = (v) => {
      const s = String(v ?? "");
      if (s.includes(",") || s.includes('"') || s.includes("\n")) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };

    const headers = ["Date", "Student Name", "Class", "Section", "Status"];
    const rows = data.map((r) => [
      r.date,
      r.student?.full_name || "",
      r.section?.class?.name || "",
      r.section?.name || "",
      r.status,
    ]);
    const csv = [headers, ...rows].map((r) => r.map(esc).join(",")).join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance-${academicYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetFilters = () => {
    setSelectedInstitution("");
    setSelectedClass("");
    setSelectedSection("");
  };

  const toggleMonth = (monthKey) =>
    setExpandedMonths((prev) => ({ ...prev, [monthKey]: !prev[monthKey] }));

  const isFutureDate = (dateStr) => dateStr > today;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6 font-[family-name:var(--font-display)]">
        Attendance Management
      </h1>

      {/* ===== FILTERS ===== */}
      <div className="flex flex-wrap gap-3 mb-6 items-end">
        <div className="w-48">
          <label className="text-gold-200 text-sm block mb-1">Institution</label>
          <CustomSelect
            value={selectedInstitution}
            onChange={(val) => {
              setSelectedInstitution(val);
              setSelectedClass("");
              setSelectedSection("");
            }}
            options={institutions.map((i) => ({ value: i.id, label: i.name }))}
            placeholder="Select institution"
          />
        </div>
        <div className="w-48">
          <label className="text-gold-200 text-sm block mb-1">
            Class {loadingClasses && <span className="text-gold-200/40 text-xs">loading…</span>}
          </label>
          <CustomSelect
            value={selectedClass}
            onChange={(val) => {
              setSelectedClass(val);
              setSelectedSection("");
            }}
            options={classes.map((c) => ({ value: c.id, label: c.name }))}
            placeholder="Select class"
            disabled={!selectedInstitution || loadingClasses}
          />
        </div>
        <div className="w-48">
          <label className="text-gold-200 text-sm block mb-1">
            Section {loadingSections && <span className="text-gold-200/40 text-xs">loading…</span>}
          </label>
          <CustomSelect
            value={selectedSection}
            onChange={(val) => setSelectedSection(val)}
            options={sections.map((s) => ({ value: s.id, label: s.name }))}
            placeholder="Select section"
            disabled={!selectedClass || loadingSections}
          />
        </div>
        <button
          onClick={resetFilters}
          className="border border-gold-500/40 text-gold-400 px-4 py-2 rounded-full text-sm hover:bg-gold-500/10 transition"
        >
          Reset Filters
        </button>
      </div>

      {/* ===== Empty state when no section ===== */}
      {!selectedSection && (
        <div className="bg-royal-900/20 border border-white/10 rounded-2xl p-10 text-center">
          <p className="text-gold-200/60 text-sm">
            Select an institution, class, and section to view attendance.
          </p>
        </div>
      )}

      {/* ===== ACADEMIC YEAR HEADER ===== */}
      {selectedSection && academicYear && (
        <div className="mb-4 flex items-center gap-4 flex-wrap">
          <button
            onClick={downloadAcademicYearCSV}
            className="text-gold-400 hover:text-gold-300 font-semibold text-lg font-[family-name:var(--font-display)] underline decoration-gold-500/30 hover:decoration-gold-500 transition"
          >
            Academic Year: {academicYear}
            <span className="text-xs ml-2 text-gold-200/60">(click to download CSV)</span>
          </button>
        </div>
      )}

      {/* ===== CALENDAR MONTHS ===== */}
      {selectedSection && (
        <div className="bg-royal-900/20 border border-white/10 rounded-2xl p-5 mb-6">
          <h2 className="text-lg font-semibold text-gold-400 mb-4">Attendance Dates</h2>
          {calendarLoading ? (
            <p className="text-gold-200/60 text-sm">Loading calendar…</p>
          ) : monthsData.length === 0 ? (
            <p className="text-gold-200/60 text-sm">No school days available.</p>
          ) : (
            monthsData.map((month) => (
              <div key={month.monthKey} className="mb-3">
                <button
                  onClick={() => toggleMonth(month.monthKey)}
                  className="flex items-center gap-2 text-gold-300 font-semibold text-sm hover:text-gold-200 transition w-full text-left"
                >
                  <svg
                    className={`w-4 h-4 transition-transform ${
                      expandedMonths[month.monthKey] ? "rotate-90" : ""
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                  {month.monthName}
                  <span className="text-gold-200/60 text-xs ml-2">
                    ({month.dates.filter((d) => !d.missing).length}/{month.dates.length} marked)
                  </span>
                </button>
                {expandedMonths[month.monthKey] && (
                  <div className="flex flex-wrap gap-2 ml-6 mt-2">
                    {month.dates.map((d) => {
                      const isToday = d.date === today;
                      const isFuture = isFutureDate(d.date);
                      const isSelected = selectedDate === d.date;

                      return (
                        <button
                          key={d.date}
                          disabled={isFuture}
                          onClick={() => !isFuture && handleDateClick(d.date)}
                          title={isFuture ? "Future date" : d.date}
                          className={`relative px-3 py-1.5 rounded-lg text-sm font-medium transition border ${
                            isFuture
                              ? "bg-royal-900/30 border-white/5 text-gold-200/20 cursor-not-allowed"
                              : isSelected
                              ? "bg-gold-500/20 border-gold-500 text-gold-400"
                              : d.missing
                              ? "bg-red-900/20 border-red-500/50 text-red-400 hover:bg-red-900/30"
                              : "bg-royal-800 border-white/10 text-gold-200 hover:border-gold-500/40"
                          } ${isToday ? "ring-2 ring-gold-400/50 ring-offset-2 ring-offset-royal-950" : ""}`}
                        >
                          {parseInt(d.date.split("-")[2], 10)}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ===== DATE DETAIL ===== */}
      {selectedDate && (
        <div className="bg-royal-900/20 border border-white/10 rounded-2xl p-5">
          <div className="flex justify-between items-center mb-4 flex-wrap gap-3">
            <div>
              <h3 className="text-white text-lg font-semibold">
                {selectedDate}
                {selectedDate === today && (
                  <span className="ml-2 text-xs bg-gold-500/20 text-gold-400 px-2 py-0.5 rounded-full">
                    Today
                  </span>
                )}
              </h3>
            </div>
            {students.length > 0 && (
              <div className="flex gap-2">
                <button
                  onClick={handleMarkAllUnmarkedPresent}
                  className="text-xs bg-gold-500/20 border border-gold-500/50 text-gold-400 px-3 py-1 rounded-full hover:bg-gold-500/30 transition"
                  title="Only fills unmarked students"
                >
                  Mark Unmarked as Present
                </button>
                <button
                  onClick={handleResetAllToPresent}
                  className="text-xs border border-white/10 text-gold-200/60 px-3 py-1 rounded-full hover:bg-white/5 transition"
                  title="Overwrites all marks"
                >
                  Reset All to Present
                </button>
              </div>
            )}
          </div>

          {/* Live counters */}
          {students.length > 0 && (
            <div className="flex flex-wrap gap-3 mb-4 text-xs">
              <span className="bg-green-500/10 border border-green-500/30 text-green-400 px-3 py-1 rounded-full">
                Present: {counters.present}
              </span>
              <span className="bg-red-500/10 border border-red-500/30 text-red-400 px-3 py-1 rounded-full">
                Absent: {counters.absent}
              </span>
              <span className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 px-3 py-1 rounded-full">
                Late: {counters.late}
              </span>
              <span className="bg-blue-500/10 border border-blue-500/30 text-blue-400 px-3 py-1 rounded-full">
                Leave: {counters.leave}
              </span>
              {counters.unmarked > 0 && (
                <span className="bg-white/5 border border-white/10 text-gold-200/60 px-3 py-1 rounded-full">
                  Unmarked: {counters.unmarked}
                </span>
              )}
            </div>
          )}

          {loadingDetail ? (
            <p className="text-gold-200/60">Loading…</p>
          ) : students.length > 0 ? (
            <>
              <div className="overflow-x-auto mb-4">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-gold-400 text-xs uppercase">
                      <th className="py-2 px-3">Student</th>
                      <th className="py-2 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s) => (
                      <tr key={s.id} className="border-b border-white/5">
                        <td className="py-2 px-3 text-white">{s.full_name}</td>
                        <td className="py-2 px-3">
                          <div className="flex gap-1 flex-wrap">
                            {statusOptions.map((opt) => (
                              <button
                                key={opt.value}
                                onClick={() => handleStatusChange(s.id, opt.value)}
                                className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                                  attendance[s.id] === opt.value
                                    ? "bg-gold-500 text-royal-950"
                                    : "bg-royal-800 text-gold-200/60 hover:bg-royal-700"
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-gold-500 text-royal-950 px-6 py-2 rounded-full font-semibold hover:bg-gold-400 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? "Saving…" : "Save Attendance"}
                </button>
                {message.text && (
                  <p
                    className={`text-sm ${
                      message.type === "error" ? "text-red-400" : "text-green-400"
                    }`}
                  >
                    {message.text}
                  </p>
                )}
              </div>
            </>
          ) : (
            <p className="text-gold-200/60">No students enrolled in this section.</p>
          )}
        </div>
      )}
    </div>
  );
}