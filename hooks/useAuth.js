"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export function useAuth() {
  const [user, setUser] = useState(undefined);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const fetchProfile = async (userId) => {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();
      if (!cancelled && data) setProfile(data);
    };

    const init = async () => {
      try {
        const { data: { user: currentUser } } = await supabase.auth.getUser();
        if (cancelled) return;
        setUser(currentUser ?? null);
        if (currentUser) {
          await fetchProfile(currentUser.id);
        }
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    init();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (cancelled) return;
      const newUser = session?.user ?? null;
      setUser(newUser);
      if (newUser) {
        supabase
          .from("profiles")
          .select("*")
          .eq("id", newUser.id)
          .single()
          .then(({ data }) => {
            if (!cancelled && data) setProfile(data);
          });
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
      listener.subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();
    if (data) setProfile(data);
  };

  return { user, profile, loading, refreshProfile };
}
