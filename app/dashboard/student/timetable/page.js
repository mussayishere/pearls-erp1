"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import CustomSelect from "@/components/CustomSelect";

const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

export default function StudentTimetable() {
  const { user } = useAuth();
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedYear, setSelectedYear] = useState("2025-2026");

  const load = useCallback(async () => {
    if(!user) return;
    setLoading(true); setError(null);
    try {
      const { data: enrollment } = await supabase
        .from("student_enrollments")
        .select("section_id")
        .eq("student_id",user.id)
        .eq("is_active",true)
        .single();

      if(!enrollment) { setSlots([]); setLoading(false); return; }

      const { data, error: te } = await supabase
        .from("timetable_slots")
        .select("*,subjects(name),profiles(full_name)")
        .eq("section_id",enrollment.section_id)
        .eq("academic_year",selectedYear)
        .order("day_of_week")
        .order("period");
      if(te) throw te;
      setSlots(data||[]);
    } catch(e){ setError(e.message); }
    finally{ setLoading(false); }
  },[user, selectedYear]);

  useEffect(()=>{ load(); },[load]);

  const byDay = {};
  slots.forEach(s=>{
    const day=DAYS[s.day_of_week-1]||`Day ${s.day_of_week}`;
    if(!byDay[day]) byDay[day]=[];
    byDay[day].push(s);
  });

  const todayIdx = new Date().getDay(); // 0=Sun,1=Mon
  const todayName = DAYS[todayIdx===0?6:todayIdx-1] || DAYS[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">My Timetable</h1>
          <p className="text-white/40 text-sm mt-1">Weekly class schedule</p>
        </div>
        <div className="w-36">
          <CustomSelect value={selectedYear} onChange={setSelectedYear}
            options={[{ value: "2025-2026", label: "2025-2026" }, { value: "2024-2025", label: "2024-2025" }]} />
        </div>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm">{error}</div>}

      {loading ? (
        <div className="space-y-4">{[...Array(3)].map((_,i)=><div key={i} className="h-32 bg-white/5 rounded-2xl animate-pulse"/>)}</div>
      ) : slots.length===0 ? (
        <div className="py-20 text-center text-white/30">
          <p className="text-5xl mb-4">🕒</p>
          <p>No timetable configured yet</p>
          <p className="text-xs mt-2">Contact your admin to set up the timetable</p>
        </div>
      ) : (
        <div className="space-y-4">
          {DAYS.filter(d=>byDay[d]).map((day)=>(
            <div key={day} className={`bg-white/5 border rounded-2xl overflow-hidden ${day===todayName?"border-gold-500/30":"border-white/10"}`}>
              <div className={`flex items-center gap-3 px-5 py-3 border-b border-white/5 ${day===todayName?"bg-gold-500/10":""}`}>
                <h3 className="text-white font-semibold">{day}</h3>
                {day===todayName && <span className="text-xs bg-gold-500/20 text-gold-400 px-2 py-0.5 rounded-full">Today</span>}
              </div>
              <div className="divide-y divide-white/5">
                {byDay[day].map((slot)=>(
                  <div key={slot.id} className="flex items-center gap-4 px-5 py-3">
                    <div className="w-20 shrink-0">
                      <p className="text-gold-400 font-mono text-xs">{slot.start_time?.slice(0,5)}</p>
                      <p className="text-white/30 font-mono text-xs">{slot.end_time?.slice(0,5)}</p>
                    </div>
                    <div className="w-8 h-8 shrink-0 flex items-center justify-center bg-white/5 rounded-lg text-xs text-white/40 font-mono">P{slot.period}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-medium truncate">{slot.subjects?.name||"Free Period"}</p>
                      <p className="text-white/40 text-xs">{slot.profiles?.full_name||"—"}{slot.room?` · Room ${slot.room}`:""}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
