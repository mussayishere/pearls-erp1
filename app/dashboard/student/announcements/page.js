"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

const CAT_COLORS = { general:"#888", academic:"#3BB4E5", event:"#2E7D5B", holiday:"#10b981", exam:"#D4AF37", urgent:"#ef4444", fee:"#E8743D" };

export default function StudentAnnouncements() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if(!user) return;
    setLoading(true);
    try {
      const { data: profile } = await supabase.from("profiles").select("primary_institution").eq("id",user.id).single();
      const { data, error: ae } = await supabase
        .from("announcements")
        .select("*")
        .or(`institution_id.eq.${profile?.primary_institution},institution_id.is.null`)
        .contains("target_roles",["student"])
        .order("is_pinned",{ascending:false})
        .order("created_at",{ascending:false});
      if(ae) throw ae;
      setAnnouncements(data||[]);
    } catch(e){ setError(e.message); }
    finally{ setLoading(false); }
  },[user]);

  useEffect(()=>{ load(); },[load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Announcements</h1>
        <p className="text-white/40 text-sm mt-1">School notices and updates</p>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm">{error}</div>}

      {loading ? (
        <div className="space-y-4">{[...Array(4)].map((_,i)=><div key={i} className="h-24 bg-white/5 rounded-2xl animate-pulse"/>)}</div>
      ) : announcements.length===0 ? (
        <div className="py-20 text-center text-white/30"><p className="text-5xl mb-4">📢</p><p>No announcements at the moment</p></div>
      ) : (
        <div className="space-y-3">
          {announcements.map((a)=>(
            <div key={a.id} className={`bg-white/5 border rounded-2xl p-5 transition-all ${a.is_pinned?"border-gold-500/30":"border-white/10 hover:border-white/20"}`}>
              <div className="flex items-start gap-2 mb-2 flex-wrap">
                {a.is_pinned && <span className="text-xs bg-gold-500/20 text-gold-400 px-2 py-0.5 rounded-full">📌 Pinned</span>}
                <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{background:(CAT_COLORS[a.category]||"#888")+"20",color:CAT_COLORS[a.category]||"#888"}}>{a.category}</span>
                <span className="text-white/30 text-xs">{new Date(a.created_at).toLocaleDateString("en-PK",{dateStyle:"medium"})}</span>
              </div>
              <h3 className="text-white font-semibold">{a.title}</h3>
              <p className="text-white/60 text-sm mt-1 leading-relaxed">{a.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
