"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import Link from "next/link";

export default function TeacherDashboard() {
  const { user, profile } = useAuth();
  const loadRef = useRef(null);
  const [stats, setStats]       = useState({ sections:0, students:0, todayMarked:false, attendancePct:0, pendingResults:0 });
  const [sections, setSections]  = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [todaySlots, setTodaySlots]     = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState("");

  const load = useCallback(async()=>{
    if (!user) return;
    setLoading(true); setError("");
    try {
      const today = new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Karachi"});
      const dayNum = new Date().getDay() || 7; // 1=Mon … 6=Sat

      const [secRes, taughtRes] = await Promise.all([
        supabase.from("sections").select("id,name,class:classes(name,institution_id)").eq("class_teacher_id", user.id),
        supabase.from("teacher_section_assignments").select("section_id,section:sections(id,name,class:classes(name,institution_id))").eq("teacher_id", user.id),
      ]);

      const ownSecs = secRes.data || [];
      const taughtSecs = (taughtRes.data||[]).map(r=>r.section).filter(Boolean);
      const allSecs = [...ownSecs];
      taughtSecs.forEach(s=>{ if(!allSecs.find(a=>a.id===s.id)) allSecs.push(s); });
      setSections(allSecs);
      const secIds = allSecs.map(s=>s.id);

      let studentCount = 0, todayMarked = false, attendancePct = 0;
      if (secIds.length > 0) {
        const [stuRes, attTodayRes, attPresentRes, attTotalRes] = await Promise.all([
          supabase.from("student_enrollments").select("*",{count:"exact",head:true}).in("section_id",secIds),
          supabase.from("attendance").select("*",{count:"exact",head:true}).in("section_id",secIds).eq("date",today),
          supabase.from("attendance").select("*",{count:"exact",head:true}).in("section_id",secIds).eq("date",today).eq("status","present"),
          supabase.from("attendance").select("*",{count:"exact",head:true}).in("section_id",secIds).eq("date",today),
        ]);
        studentCount = stuRes.count||0;
        todayMarked  = (attTodayRes.count||0) > 0;
        attendancePct = attTotalRes.count>0 ? Math.round(((attPresentRes.count||0)/attTotalRes.count)*100) : 0;
      }

      const instId = profile?.primary_institution || allSecs[0]?.class?.institution_id;
      const [annRes, slotsRes] = await Promise.all([
        instId ? supabase.from("announcements").select("id,title,category,created_at,is_pinned").eq("institution_id",instId).order("is_pinned",{ascending:false}).order("created_at",{ascending:false}).limit(4) : Promise.resolve({data:[]}),
        secIds.length > 0 ? supabase.from("timetable_slots").select("id,day_of_week,start_time,end_time,period_number,room,subject:subjects(name),section:sections(name,class:classes(name))").in("section_id",secIds).eq("teacher_id",user.id).eq("day_of_week",dayNum).order("start_time") : Promise.resolve({data:[]}),
      ]);

      setAnnouncements(annRes.data||[]);
      setTodaySlots(slotsRes.data||[]);
      setStats({ sections:allSecs.length, students:studentCount, todayMarked, attendancePct, pendingResults:0 });
    } catch(e){ setError("Could not load dashboard."); }
    finally{ setLoading(false); }
  },[user, profile]);

  loadRef.current = load;

  useEffect(()=>{ load(); },[load]);

  useEffect(()=>{
    const ch = supabase.channel("teacher-dash-rt")
      .on("postgres_changes",{event:"*",schema:"public",table:"teacher_section_assignments"},()=>loadRef.current?.())
      .on("postgres_changes",{event:"*",schema:"public",table:"attendance"},()=>loadRef.current?.())
      .on("postgres_changes",{event:"*",schema:"public",table:"announcements"},()=>loadRef.current?.())
      .on("postgres_changes",{event:"*",schema:"public",table:"profiles"},()=>loadRef.current?.())
      .subscribe();
    return ()=>supabase.removeChannel(ch);
  },[]);

  const ATT_COLOR = stats.attendancePct>=75?"#10b981":stats.attendancePct>=60?"#D4AF37":"#ef4444";
  const CAT_COLORS = {general:"#888",academic:"#3BB4E5",exam:"#D4AF37",urgent:"#ef4444",fee:"#E8743D",holiday:"#10b981",event:"#2E7D5B"};
  const DAY = ["","Mon","Tue","Wed","Thu","Fri","Sat"];

  if (loading) return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-56 bg-white/5 rounded-lg"/>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{[...Array(4)].map((_,i)=><div key={i} className="h-28 bg-white/5 rounded-2xl"/>)}</div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Welcome, {profile?.full_name?.split(" ")[0] || "Teacher"}</h1>
        <p className="text-white/40 text-sm mt-1">{new Date().toLocaleDateString("en-PK",{weekday:"long",year:"numeric",month:"long",day:"numeric"})}</p>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm">{error}<button onClick={load} className="ml-3 underline">Retry</button></div>}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <span className="text-2xl block mb-3">🏫</span>
          <p className="text-2xl font-bold text-white font-mono">{stats.sections}</p>
          <p className="text-white/50 text-sm mt-1">My Sections</p>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <span className="text-2xl block mb-3">🎓</span>
          <p className="text-2xl font-bold text-white font-mono">{stats.students.toLocaleString()}</p>
          <p className="text-white/50 text-sm mt-1">My Students</p>
        </div>
        <Link href="/dashboard/teacher/attendance" className={`border rounded-2xl p-5 transition hover:border-white/20 ${stats.todayMarked?"bg-white/5 border-white/10":"bg-yellow-500/5 border-yellow-500/30"}`}>
          <span className="text-2xl block mb-3">{stats.todayMarked?"✅":"⚠️"}</span>
          <p className="text-lg font-bold font-mono" style={{color:stats.todayMarked?"#10b981":"#D4AF37"}}>{stats.todayMarked?"Marked":"Pending"}</p>
          <p className="text-white/50 text-sm mt-1">Today's Attendance</p>
        </Link>
        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <span className="text-2xl block mb-3">📅</span>
          <p className="text-2xl font-bold font-mono" style={{color:ATT_COLOR}}>{stats.attendancePct}%</p>
          <p className="text-white/50 text-sm mt-1">Today Present Rate</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* My Sections */}
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-white/5">
            <h2 className="text-white font-semibold">My Sections</h2>
          </div>
          {sections.length===0 ? (
            <div className="px-5 py-8 text-center text-white/30 text-sm">No sections assigned yet.</div>
          ) : (
            <div className="divide-y divide-white/5">
              {sections.map(s=>(
                <div key={s.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="text-white text-sm">{s.class?.name} — {s.name}</p>
                  </div>
                  <Link href="/dashboard/teacher/attendance" className="text-xs text-[#D4AF37] hover:underline">Mark Attendance →</Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Today's Schedule */}
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
            <h2 className="text-white font-semibold">Today's Schedule</h2>
            <Link href="/dashboard/teacher/timetable" className="text-xs text-[#D4AF37] hover:underline">Full Timetable →</Link>
          </div>
          {todaySlots.length===0 ? (
            <div className="px-5 py-8 text-center text-white/30 text-sm">No classes today.</div>
          ) : (
            <div className="divide-y divide-white/5">
              {todaySlots.map(slot=>(
                <div key={slot.id} className="flex items-center gap-4 px-5 py-3">
                  <div className="text-center shrink-0 w-14">
                    <p className="text-[#D4AF37] font-mono text-sm font-semibold">{slot.start_time?.slice(0,5)}</p>
                    <p className="text-white/30 text-xs">{slot.end_time?.slice(0,5)}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-white text-sm truncate">{slot.subject?.name||"—"}</p>
                    <p className="text-white/40 text-xs">{slot.section?.class?.name} · {slot.section?.name}{slot.room?` · ${slot.room}`:""}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
            <h2 className="text-white font-semibold">Announcements</h2>
            <Link href="/dashboard/teacher/announcements" className="text-xs text-[#D4AF37] hover:underline">View all →</Link>
          </div>
          {announcements.length===0 ? (
            <div className="px-5 py-8 text-center text-white/30 text-sm">No announcements.</div>
          ) : (
            <div className="divide-y divide-white/5">
              {announcements.map(a=>(
                <div key={a.id} className="px-5 py-3">
                  <div className="flex items-center gap-2 mb-0.5">
                    {a.is_pinned && <span className="text-[#D4AF37] text-xs">📌</span>}
                    <span className="text-xs px-2 py-0.5 rounded-full" style={{background:(CAT_COLORS[a.category]||"#888")+"20",color:CAT_COLORS[a.category]||"#888"}}>{a.category}</span>
                  </div>
                  <p className="text-white text-sm">{a.title}</p>
                  <p className="text-white/30 text-xs mt-0.5">{new Date(a.created_at).toLocaleDateString("en-PK")}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <h2 className="text-white font-semibold mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { href:"/dashboard/teacher/attendance",    icon:"📅", label:"Mark Attendance" },
              { href:"/dashboard/teacher/results",       icon:"📝", label:"Enter Marks" },
              { href:"/dashboard/teacher/notes",         icon:"📖", label:"Post Notes" },
              { href:"/dashboard/teacher/timetable",     icon:"🕒", label:"View Timetable" },
              { href:"/dashboard/teacher/my-classes",    icon:"🏫", label:"My Classes" },
              { href:"/dashboard/teacher/announcements", icon:"📢", label:"Announcements" },
            ].map(q=>(
              <Link key={q.href} href={q.href} className="bg-white/5 border border-white/10 rounded-xl p-3 text-center hover:bg-white/10 hover:border-white/20 transition-all group">
                <span className="text-xl block mb-1">{q.icon}</span>
                <span className="text-white/60 text-xs group-hover:text-white transition">{q.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
