"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export function useAuth() {
  const [user, setUser] = useState(undefined);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchProfile = async (userId) => {
      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (cancelled) return null;
      if (profileError) {
        console.error("Profile lookup failed", profileError);
        setError(profileError.message || "Could not load your profile.");
        return null;
      }
      return data;
    };

    const init = async () => {
      try {
        const {
          data: { user: currentUser },
        } = await supabase.auth.getUser();
        if (cancelled) return;
        setUser(currentUser ?? null);
        if (currentUser) {
          const profileData = await fetchProfile(currentUser.id);
          if (!cancelled) setProfile(profileData);
        }
      } catch (e) {
        if (!cancelled) {
          console.error("Auth initialization failed", e);
          setUser(null);
          setError(e.message || "Authentication failed.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    init();

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (cancelled) return;
      const newUser = session?.user ?? null;
      setUser(newUser);
      setError("");
      if (newUser) {
        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", newUser.id)
          .single();

        if (!cancelled) {
          if (profileError) {
            console.error("Profile lookup failed", profileError);
            setError(profileError.message || "Could not load your profile.");
            setProfile(null);
          } else {
            setProfile(profileData);
          }
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
      if (listener?.subscription) {
        listener.subscription.unsubscribe();
      }
    };
  }, []);

  const refreshProfile = async () => {
    if (!user) return;
    const { data, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();
    if (profileError) {
      console.error("Profile refresh failed", profileError);
      setError(profileError.message || "Could not refresh profile.");
      return;
    }
    setProfile(data);
  };

  return { user, profile, loading, error, refreshProfile };
}
