"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import Link from "next/link";

export default function StudentDashboard() {
  const { user, profile } = useAuth();
  const loadRef = useRef(null);
  const [data, setData] = useState({
    attendancePct: 0, presentDays: 0, totalDays: 0,
    feesDue: 0, announcements: [], upcomingExams: [],
    section: null, class: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true); setError("");
    try {
      const currentMonth = new Date().toISOString().slice(0, 7);

      const [
        { data: attendance },
        { data: fees },
        { data: announcements },
        { data: exams },
        { data: enrollment },
      ] = await Promise.all([
        supabase.from("attendance").select("status").eq("student_id",user.id).gte("date",`${currentMonth}-01`),
        supabase.from("fees").select("amount_due,amount_paid").eq("student_id",user.id).neq("status","paid"),
        supabase.from("announcements").select("id,title,category,created_at,is_pinned").eq("institution_id",profile?.primary_institution).order("is_pinned",{ascending:false}).order("created_at",{ascending:false}).limit(3),
        supabase.from("exams").select("id,name,start_date,exam_type").eq("institution_id",profile?.primary_institution).eq("is_published",true).gte("start_date",new Date().toISOString().slice(0,10)).order("start_date").limit(3),
        supabase.from("student_enrollments").select("section_id,sections(name,class_id,classes(name))").eq("student_id",user.id).eq("is_active",true).single(),
      ]);

      const total = (attendance||[]).length;
      const present = (attendance||[]).filter(a=>a.status==="present"||a.status==="late").length;
      let feesDue = 0;
      (fees||[]).forEach(f=>{ feesDue+=(Number(f.amount_due)||0)-(Number(f.amount_paid)||0); });

      setData({
        attendancePct: total>0?Math.round((present/total)*100):0,
        presentDays: present, totalDays: total,
        feesDue,
        announcements: announcements||[],
        upcomingExams: exams||[],
        section: enrollment?.sections?.name||null,
        class: enrollment?.sections?.classes?.name||null,
      });
    } catch(e) { setError("Could not load dashboard data."); }
    finally { setLoading(false); }
  }, [user, profile]);

  loadRef.current = load;

  useEffect(()=>{ load(); },[load]);

  useEffect(()=>{
    const ch = supabase.channel("student-dash-rt")
      .on("postgres_changes",{event:"*",schema:"public",table:"attendance"},()=>loadRef.current?.())
      .on("postgres_changes",{event:"*",schema:"public",table:"announcements"},()=>loadRef.current?.())
      .on("postgres_changes",{event:"*",schema:"public",table:"exams"},()=>loadRef.current?.())
      .on("postgres_changes",{event:"*",schema:"public",table:"student_enrollments"},()=>loadRef.current?.())
      .on("postgres_changes",{event:"*",schema:"public",table:"fees"},()=>loadRef.current?.())
      .subscribe();
    return ()=>supabase.removeChannel(ch);
  },[]);

  if(loading) return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-64 bg-white/5 rounded-lg"/>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{[...Array(4)].map((_,i)=><div key={i} className="h-28 bg-white/5 rounded-2xl"/>)}</div>
    </div>
  );

  const ATT_COLOR = data.attendancePct>=75?"#10b981":data.attendancePct>=60?"#D4AF37":"#ef4444";
  const CAT_COLORS = { general:"#888", academic:"#3BB4E5", exam:"#D4AF37", urgent:"#ef4444", fee:"#E8743D", holiday:"#10b981", event:"#2E7D5B" };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Welcome, {profile?.full_name?.split(" ")[0] || "Student"}!</h1>
          <p className="text-white/40 text-sm mt-1">
            {data.class && data.section ? `${data.class} — Section ${data.section}` : "Student Portal"}
          </p>
        </div>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm">{error}<button onClick={load} className="ml-3 underline">Retry</button></div>}

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="col-span-2 bg-white/5 border border-white/10 rounded-2xl p-5">
          <p className="text-white/40 text-xs mb-2">Attendance This Month</p>
          <div className="flex items-end gap-3">
            <p className="text-4xl font-bold font-mono" style={{color:ATT_COLOR}}>{data.attendancePct}%</p>
            <p className="text-white/40 text-sm mb-1">{data.presentDays}/{data.totalDays} days</p>
          </div>
          <div className="mt-3 h-2 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all" style={{width:`${data.attendancePct}%`,background:ATT_COLOR}}/>
          </div>
          {data.attendancePct<75 && <p className="text-yellow-400 text-xs mt-2">⚠ Attendance below 75%</p>}
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <p className="text-white/40 text-xs mb-2">Outstanding Fees</p>
          <p className={`text-2xl font-bold font-mono ${data.feesDue>0?"text-red-400":"text-green-400"}`}>
            {data.feesDue>0?`PKR ${data.feesDue.toLocaleString()}`:"Cleared"}
          </p>
          {data.feesDue>0 && (
            <Link href="/dashboard/student/fees" className="text-xs text-gold-400 hover:underline mt-2 block">Pay now →</Link>
          )}
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <p className="text-white/40 text-xs mb-2">Upcoming Exams</p>
          <p className="text-4xl font-bold text-white font-mono">{data.upcomingExams.length}</p>
          <p className="text-white/40 text-xs mt-1">scheduled</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming exams */}
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
            <h2 className="text-white font-semibold">Upcoming Exams</h2>
            <Link href="/dashboard/student/results" className="text-xs text-gold-400 hover:underline">View results →</Link>
          </div>
          {data.upcomingExams.length===0 ? (
            <p className="px-5 py-6 text-white/30 text-sm text-center">No upcoming exams scheduled</p>
          ) : (
            <div className="divide-y divide-white/5">
              {data.upcomingExams.map(e=>(
                <div key={e.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="text-white text-sm font-medium">{e.name}</p>
                    <p className="text-white/40 text-xs capitalize">{e.exam_type?.replace(/_/g," ")}</p>
                  </div>
                  {e.start_date && <span className="text-xs text-gold-400 font-mono">{new Date(e.start_date).toLocaleDateString("en-PK",{day:"numeric",month:"short"})}</span>}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Announcements */}
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
            <h2 className="text-white font-semibold">Announcements</h2>
            <Link href="/dashboard/student/announcements" className="text-xs text-gold-400 hover:underline">View all →</Link>
          </div>
          {data.announcements.length===0 ? (
            <p className="px-5 py-6 text-white/30 text-sm text-center">No announcements</p>
          ) : (
            <div className="divide-y divide-white/5">
              {data.announcements.map(a=>(
                <div key={a.id} className="px-5 py-3 hover:bg-white/5 transition">
                  <div className="flex items-center gap-2 mb-0.5">
                    {a.is_pinned && <span className="text-xs text-gold-400">📌</span>}
                    <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{background:(CAT_COLORS[a.category]||"#888")+"20",color:CAT_COLORS[a.category]||"#888"}}>{a.category}</span>
                  </div>
                  <p className="text-white text-sm">{a.title}</p>
                  <p className="text-white/30 text-xs mt-0.5">{new Date(a.created_at).toLocaleDateString("en-PK")}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { href:"/dashboard/student/attendance", icon:"📅", label:"Attendance" },
          { href:"/dashboard/student/results",    icon:"📊", label:"Results" },
          { href:"/dashboard/student/notes",      icon:"📚", label:"Notes" },
          { href:"/dashboard/student/timetable",  icon:"🕒", label:"Timetable" },
        ].map(l=>(
          <Link key={l.href} href={l.href} className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center hover:bg-white/10 hover:border-white/20 transition-all group">
            <span className="text-2xl block mb-2">{l.icon}</span>
            <span className="text-white/60 text-sm group-hover:text-white transition">{l.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
