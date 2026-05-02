"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

const dayShort = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function StudentTimetable() {
  const { user } = useAuth();
  const [sectionId, setSectionId] = useState(null);
  const [timetable, setTimetable] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchSection = async () => {
      const { data: enrollment } = await supabase
        .from("student_enrollments")
        .select("section_id")
        .eq("student_id", user.id)
        .single();

      if (enrollment) {
        setSectionId(enrollment.section_id);
        fetchTimetable(enrollment.section_id);
      } else {
        setLoading(false);
      }
    };

    const fetchTimetable = async (sid) => {
      const { data } = await supabase
        .from("timetable")
        .select("day_of_week, period_no, start_time, end_time, subject:subjects(name), teacher:profiles(full_name)")
        .eq("section_id", sid)
        .order("day_of_week")
        .order("period_no");

      setTimetable(data || []);
      setLoading(false);
    };

    fetchSection();
  }, [user]);

  const maxPeriods = 8;
  const grid = Array.from({ length: maxPeriods }, (_, period) =>
    dayShort.map((_, dayIdx) => {
      const day = dayIdx + 1;
      return timetable.find(
        (t) => t.day_of_week === day && t.period_no === period + 1
      );
    })
  );

  if (loading) return <div className="text-gold-200/60 p-6">Loading timetable…</div>;
  if (!sectionId) return <div className="text-gold-200/60 p-6">You are not enrolled in any section yet.</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6">My Timetable</h1>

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
    </div>
  );
}