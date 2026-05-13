"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export default function StudentNotes() {
  const { user } = useAuth();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    if(!user) return;
    setLoading(true);
    try {
      const { data: enrollment } = await supabase
        .from("student_enrollments")
        .select("section_id")
        .eq("student_id",user.id)
        .eq("is_active",true)
        .single();

      if(!enrollment) { setNotes([]); setLoading(false); return; }

      const { data, error: ne } = await supabase
        .from("notes")
        .select("*,subjects(name),profiles(full_name)")
        .eq("section_id",enrollment.section_id)
        .eq("is_published",true)
        .order("created_at",{ascending:false});
      if(ne) throw ne;
      setNotes(data||[]);
    } catch(e){ setError(e.message); }
    finally{ setLoading(false); }
  },[user]);

  useEffect(()=>{ load(); },[load]);

  const filtered = notes.filter(n=>!search||n.title.toLowerCase().includes(search.toLowerCase())||n.body?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Class Notes</h1>
        <p className="text-white/40 text-sm mt-1">Study materials from your teachers</p>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm">{error}</div>}

      <input
        value={search} onChange={e=>setSearch(e.target.value)}
        placeholder="Search notes…"
        className="w-full max-w-sm bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-white/30 focus:outline-none focus:border-gold-500/50"
      />

      {loading ? (
        <div className="space-y-4">{[...Array(4)].map((_,i)=><div key={i} className="h-28 bg-white/5 rounded-2xl animate-pulse"/>)}</div>
      ) : filtered.length===0 ? (
        <div className="py-20 text-center text-white/30">
          <p className="text-5xl mb-4">📖</p>
          <p>{notes.length===0?"No notes available yet":"No notes match your search"}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((n)=>(
            <div key={n.id} className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:border-white/20 transition-all">
              <div className="flex items-start gap-2 mb-2 flex-wrap">
                {n.subjects && <span className="text-xs bg-gold-500/10 text-gold-400 px-2 py-0.5 rounded-full">{n.subjects.name}</span>}
                <span className="text-white/30 text-xs">{new Date(n.created_at).toLocaleDateString("en-PK",{dateStyle:"medium"})}</span>
                {n.profiles && <span className="text-white/30 text-xs">· {n.profiles.full_name}</span>}
              </div>
              <h3 className="text-white font-semibold">{n.title}</h3>
              <p className="text-white/60 text-sm mt-2 leading-relaxed whitespace-pre-line">{n.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
