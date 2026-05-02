"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

const dayShort = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function TeacherTimetable() {
  const { user } = useAuth();
  const [sections, setSections] = useState([]);
  const [timetable, setTimetable] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSection, setSelectedSection] = useState("");

  useEffect(() => {
    if (!user) return;

    const fetchSections = async () => {
      // sections where teacher is class_teacher
      const { data: ownSections } = await supabase
        .from("sections")
        .select("id, name, class:classes(name)")
        .eq("class_teacher_id", user.id);

      // sections where teacher teaches (from timetable)
      const { data: taught } = await supabase
        .from("timetable")
        .select("section_id, section:sections(id, name, class:classes(name))")
        .eq("teacher_id", user.id);

      const all = [...(ownSections || [])];
      (taught || []).forEach((t) => {
        if (!all.find((s) => s.id === t.section_id)) {
          all.push(t.section);
        }
      });

      const validSections = all.filter(Boolean);
      setSections(validSections);
      if (validSections.length === 1) {
        setSelectedSection(validSections[0].id);
      }
      setLoading(false);
    };

    fetchSections();
  }, [user]);

  useEffect(() => {
    if (!selectedSection) {
      setTimetable([]);
      return;
    }

    supabase
      .from("timetable")
      .select("day_of_week, period_no, start_time, end_time, subject:subjects(name), teacher:profiles(full_name)")
      .eq("section_id", selectedSection)
      .order("day_of_week")
      .order("period_no")
      .then(({ data }) => setTimetable(data || []));
  }, [selectedSection]);

  const maxPeriods = 8;
  const grid = Array.from({ length: maxPeriods }, (_, period) =>
    dayShort.map((_, dayIdx) => {
      const day = dayIdx + 1;
      return timetable.find(
        (t) => t.day_of_week === day && t.period_no === period + 1
      );
    })
  );

  if (loading) return <div className="text-gold-200/60 p-6">Loading…</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6">My Timetable</h1>

      {sections.length > 1 && (
        <div className="mb-6 w-64">
          <label className="text-gold-200 text-sm block mb-1">Section</label>
          <select
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-2 text-gold-200 w-full"
          >
            {sections.map((s) => (
              <option key={s.id} value={s.id}>{s.class?.name} - {s.name}</option>
            ))}
          </select>
        </div>
      )}

      {!selectedSection ? (
        <p className="text-gold-200/60">Select a section to view its timetable.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border border-white/10 rounded-2xl overflow-hidden">
            <thead>
              <tr className="bg-royal-900/30">
                <th className="py-3 px-4 text-gold-400 text-xs uppercase">Period</th>
                {dayShort.map((d) => (
                  <th key={d} className="py-3 px-4 text-gold-400 text-xs uppercase">{d}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grid.map((row, i) => (
                <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                  <td className="py-3 px-4 text-white font-mono text-sm">{i + 1}</td>
                  {row.map((cell, j) => (
                    <td key={j} className="py-2 px-3 border-l border-white/5 min-w-[120px]">
                      {cell ? (
                        <div className="space-y-1">
                          <div className="text-white text-xs font-medium">{cell.subject?.name || "—"}</div>
                          <div className="text-gold-200/60 text-xs">{cell.start_time} - {cell.end_time}</div>
                          <div className="text-gold-200/60 text-xs">{cell.teacher?.full_name || ""}</div>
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
  );
}