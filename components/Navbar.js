"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

const NAV = [
  { label: "About", href: "/about" },
  { label: "Institutions", href: "#institutions", children: [
    { label: "Allied School",            href: "/allied",      color: "#3BB4E5" },
    { label: "Pearls College",           href: "/college",     color: "#2E7D5B" },
    { label: "Pearls Montessori",        href: "/montessori",  color: "#E8743D" },
    { label: "Pearls UniGlobal",         href: "/uniglobal",   color: "#B87333" },
  ]},
  { label: "Admissions", href: "/admissions" },
  { label: "News",       href: "/news" },
  { label: "Gallery",    href: "/gallery" },
  { label: "Contact",    href: "/contact" },
];

function getDashboardLink(profile, user) {
  const role = profile?.role || user?.user_metadata?.role;
  const map = { director:"/dashboard/director", admin:"/dashboard/admin", principal:"/dashboard/principal", teacher:"/dashboard/teacher", student:"/dashboard/student" };
  return map[role] || "/dashboard";
}

function getSettingsLink(profile, user) {
  const role = profile?.role || user?.user_metadata?.role;
  const map = { director:"/dashboard/director/settings", admin:"/dashboard/admin/settings", principal:"/dashboard/principal/settings", teacher:"/dashboard/teacher/settings", student:"/dashboard/student/settings" };
  return map[role] || "/dashboard";
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [institutionsOpen, setInstitutionsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const instRef = useRef(null);
  const profileRef = useRef(null);
  const { user, profile } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  useEffect(() => {
    const fn = e => {
      if (instRef.current && !instRef.current.contains(e.target)) setInstitutionsOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  useEffect(() => { setMobileOpen(false); setInstitutionsOpen(false); setProfileOpen(false); }, [pathname]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url;
  const initials = (user?.email?.charAt(0) || "U").toUpperCase();

  return (
    <>
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? "border-b border-white/8 shadow-[0_4px_24px_rgba(0,0,0,0.4)]" : ""}`}
        style={{ background: scrolled ? "rgba(5,8,22,0.92)" : "transparent", backdropFilter: scrolled ? "blur(20px)" : "none" }}>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <img src="/logos/pearls.png" alt="Pearls" className="h-9 w-auto object-contain transition-transform duration-300 group-hover:scale-105"/>
            <div className="hidden sm:block">
              <p className="text-sm font-bold leading-tight tracking-tight" style={{ background: "linear-gradient(135deg,#E8D878,#D4AF37)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                Pearls Education City
              </p>
              <p className="text-[9px] text-white/30 tracking-[0.2em] uppercase">Bhowana · Est. 1985</p>
            </div>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-1">
            {NAV.filter(item => !(user && item.label === "Admissions")).map(item => item.children ? (
              <div key={item.label} className="relative" ref={instRef}>
                <button onClick={() => setInstitutionsOpen(o => !o)}
                  className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm text-white/70 hover:text-white hover:bg-white/5 transition-all duration-200">
                  {item.label}
                  <svg className={`w-3.5 h-3.5 transition-transform duration-200 ${institutionsOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/></svg>
                </button>
                {institutionsOpen && (
                  <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-64 rounded-2xl border border-white/10 shadow-2xl overflow-hidden" style={{ background: "rgba(5,8,22,0.97)", backdropFilter: "blur(24px)" }}>
                    <div className="p-2">
                      {item.children.map(c => (
                        <Link key={c.href} href={c.href} className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/5 transition-all group">
                          <div className="w-2 h-2 rounded-full shrink-0" style={{ background: c.color }}/>
                          <span className="text-sm text-white/70 group-hover:text-white transition-colors">{c.label}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link key={item.href} href={item.href}
                className={`px-3 py-2 rounded-lg text-sm transition-all duration-200 ${pathname === item.href ? "text-[#D4AF37] bg-[#D4AF37]/8" : "text-white/70 hover:text-white hover:bg-white/5"}`}>
                {item.label}
              </Link>
            ))}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <Link href={getDashboardLink(profile, user)} className="hidden md:flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium text-white/70 hover:text-white hover:bg-white/5 transition-all">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z"/></svg>
                  Dashboard
                </Link>
                <div className="relative" ref={profileRef}>
                  <button onClick={() => setProfileOpen(o => !o)}
                    className="w-9 h-9 rounded-xl border border-white/15 hover:border-[#D4AF37]/50 transition-all duration-200 flex items-center justify-center overflow-hidden"
                    style={{ background: "rgba(212,175,55,0.1)" }}>
                    {avatarUrl ? <img src={avatarUrl} alt="" className="w-full h-full object-cover"/> : <span className="text-[#D4AF37] font-bold text-sm">{initials}</span>}
                  </button>
                  {profileOpen && (
                    <div className="absolute right-0 top-full mt-2 w-48 rounded-2xl border border-white/10 shadow-2xl overflow-hidden" style={{ background: "rgba(5,8,22,0.97)", backdropFilter: "blur(24px)" }}>
                      <div className="px-4 py-3 border-b border-white/5">
                        <p className="text-white text-sm font-medium truncate">{profile?.full_name || user.email}</p>
                        <p className="text-white/40 text-xs capitalize mt-0.5">{profile?.role || "User"}</p>
                      </div>
                      <div className="p-2">
                        <Link href={getDashboardLink(profile, user)} className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-white/70 hover:text-white hover:bg-white/5 transition-all">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7h18M3 12h18M3 17h18"/></svg>
                          Dashboard
                        </Link>
                        <Link href={getSettingsLink(profile, user)} className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-white/70 hover:text-white hover:bg-white/5 transition-all">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                          Settings
                        </Link>
                        <div className="border-t border-white/5 mt-1 pt-1">
                          <button onClick={handleLogout} className="flex items-center gap-2 w-full px-3 py-2.5 rounded-lg text-sm text-red-400/80 hover:text-red-400 hover:bg-red-500/5 transition-all">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
                            Sign Out
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <Link href="/login" className="hidden md:inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold text-[#050816] transition-all hover:opacity-90 hover:shadow-[0_0_24px_rgba(212,175,55,0.4)]" style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
                Login
              </Link>
            )}

            {/* Mobile hamburger */}
            <button onClick={() => setMobileOpen(o => !o)} className="md:hidden w-9 h-9 flex items-center justify-center rounded-xl border border-white/10 text-white/70 hover:text-white hover:bg-white/5 transition-all">
              {mobileOpen
                ? <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
                : <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16"/></svg>
              }
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex flex-col pt-16" style={{ background: "rgba(5,8,22,0.98)", backdropFilter: "blur(24px)" }}>
          <div className="flex-1 overflow-y-auto px-4 py-6 space-y-1">
            {NAV.filter(item => !(user && item.label === "Admissions")).map(item => item.children ? (
              <div key={item.label}>
                <div className="px-4 py-2 text-xs text-white/30 uppercase tracking-widest font-semibold">{item.label}</div>
                {item.children.map(c => (
                  <Link key={c.href} href={c.href} className="flex items-center gap-3 px-4 py-3 rounded-xl text-white/70 hover:text-white hover:bg-white/5 transition-all">
                    <div className="w-2 h-2 rounded-full" style={{ background: c.color }}/>
                    {c.label}
                  </Link>
                ))}
              </div>
            ) : (
              <Link key={item.href} href={item.href} className={`block px-4 py-3 rounded-xl text-base font-medium transition-all ${pathname === item.href ? "text-[#D4AF37] bg-[#D4AF37]/8" : "text-white/70 hover:text-white hover:bg-white/5"}`}>
                {item.label}
              </Link>
            ))}
            <div className="pt-4 border-t border-white/5 space-y-2">
              {user ? (
                <>
                  <div className="px-4 py-3 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl border border-[#D4AF37]/30 flex items-center justify-center" style={{ background: "rgba(212,175,55,0.1)" }}>
                      <span className="text-[#D4AF37] font-bold text-sm">{initials}</span>
                    </div>
                    <div>
                      <p className="text-white text-sm font-medium">{profile?.full_name || user.email}</p>
                      <p className="text-white/40 text-xs capitalize">{profile?.role}</p>
                    </div>
                  </div>
                  <Link href={getDashboardLink(profile, user)} className="block px-4 py-3 rounded-xl text-white/70 hover:text-white hover:bg-white/5 transition-all">Dashboard</Link>
                  <Link href={getSettingsLink(profile, user)} className="block px-4 py-3 rounded-xl text-white/70 hover:text-white hover:bg-white/5 transition-all">Settings</Link>
                  <button onClick={handleLogout} className="block w-full text-left px-4 py-3 rounded-xl text-red-400/80 hover:text-red-400 hover:bg-red-500/5 transition-all">Sign Out</button>
                </>
              ) : (
                <Link href="/login" className="block text-center px-6 py-3.5 rounded-2xl font-bold text-[#050816]" style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
                  Login to Portal
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
