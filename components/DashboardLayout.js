"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

// ── SVG icon set (inline, no external dependency) ─────────────
const Icon = ({ name, className = "w-5 h-5" }) => {
  const icons = {
    dashboard: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v5a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1v-2zm10-5a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1v-7z" />,
    students:  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />,
    teachers:  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />,
    classes:   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />,
    attendance:<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />,
    fees:      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />,
    finance:   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />,
    admissions:<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />,
    results:   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />,
    timetable: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />,
    notes:     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />,
    analytics: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />,
    staff:     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />,
    audit:     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />,
    settings:  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z" />,
    subjects:  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />,
    exams:     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />,
    announce:  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />,
    logout:    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />,
    menu:      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />,
    chevron:   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />,
    close:     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />,
    bell:      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />,
    gallery:   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />,
    news:      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 12h6m-6-4h6" />,
    challan:   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />,
    payment:   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />,
    dues:      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />,
    feeStruct: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 6h16M4 10h16M4 14h16M4 18h16" />,
    myClass:   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />,
  };
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      {icons[name] || icons.dashboard}
    </svg>
  );
};

// ── Role-specific navigation config ───────────────────────────
const NAV_CONFIG = {
  director: {
    label: "Director",
    color: "#D4AF37",
    items: [
      { href: "/dashboard/director",              icon: "dashboard",  label: "Overview" },
      { href: "/dashboard/director/analytics",    icon: "analytics",  label: "Analytics" },
      { href: "/dashboard/director/staff",        icon: "staff",      label: "All Staff" },
      {
        label: "Fees", icon: "fees", children: [
          { href: "/dashboard/director/fees",              icon: "fees",      label: "Overview" },
          { href: "/dashboard/director/fees/structures",   icon: "feeStruct", label: "Fee Structures" },
          { href: "/dashboard/director/fees/challans",     icon: "challan",   label: "Challans" },
          { href: "/dashboard/director/fees/dues",         icon: "dues",      label: "Dues" },
          { href: "/dashboard/director/fees/payments",     icon: "payment",   label: "Payments" },
        ]
      },
      { href: "/dashboard/director/admissions",     icon: "admissions", label: "Admissions" },
      { href: "/dashboard/director/class-teacher", icon: "classes",   label: "Class Teachers" },
      { href: "/dashboard/director/gallery",        icon: "images",   label: "Gallery" },
      { href: "/dashboard/director/news",           icon: "newspaper",      label: "News" },
      { href: "/dashboard/director/finance",       icon: "finance",   label: "Finance" },
      { href: "/dashboard/director/audit-log",     icon: "audit",     label: "Audit Log" },
      { href: "/dashboard/director/settings",      icon: "settings",  label: "Settings" },
    ],
  },
  admin: {
    label: "Admin",
    color: "#3BB4E5",
    items: [
      { href: "/dashboard/admin",                    icon: "dashboard",  label: "Overview" },
      { href: "/dashboard/admin/students",           icon: "students",   label: "Students" },
      { href: "/dashboard/admin/principals",         icon: "staff",      label: "Principals" },
      { href: "/dashboard/admin/teachers",           icon: "teachers",   label: "Teachers" },
      { href: "/dashboard/admin/classes",            icon: "classes",    label: "Classes" },
      { href: "/dashboard/admin/subjects",           icon: "subjects",   label: "Subjects" },
      { href: "/dashboard/admin/exams",              icon: "exams",      label: "Exams" },
      { href: "/dashboard/admin/attendance",         icon: "attendance", label: "Attendance" },
      { href: "/dashboard/admin/timetable",           icon: "timetable",  label: "Timetable" },
      { href: "/dashboard/admin/admissions",         icon: "admissions", label: "Admissions" },
      { href: "/dashboard/admin/announcements",      icon: "announce",   label: "Announcements" },
      { href: "/dashboard/director/gallery",        icon: "images",   label: "Gallery" },
      { href: "/dashboard/director/news",           icon: "newspaper",      label: "News" },
      {
        label: "Fees", icon: "fees", children: [
          { href: "/dashboard/admin/fees",           icon: "fees",      label: "Overview" },
          { href: "/dashboard/admin/fees/challans",  icon: "challan",   label: "Challans" },
          { href: "/dashboard/admin/fees/payments",  icon: "payment",   label: "Payments" },
          { href: "/dashboard/admin/fees/dues",      icon: "dues",      label: "Dues" },
        ]
      },
      { href: "/dashboard/admin/finance",            icon: "finance",    label: "Finance" },
      { href: "/dashboard/admin/settings",           icon: "settings",   label: "Settings" },
    ],
  },
  principal: {
    label: "Principal",
    color: "#2E7D5B",
    items: [
      { href: "/dashboard/principal",                icon: "dashboard",  label: "Overview" },
      { href: "/dashboard/principal/students",       icon: "students",   label: "Students" },
      { href: "/dashboard/principal/teachers",       icon: "teachers",   label: "Teachers" },
      { href: "/dashboard/principal/attendance",     icon: "attendance", label: "Attendance" },
      { href: "/dashboard/principal/results",        icon: "results",    label: "Results" },
      { href: "/dashboard/principal/timetable",      icon: "timetable",  label: "Timetable" },
      { href: "/dashboard/principal/announcements",  icon: "announce",   label: "Announcements" },
      { href: "/dashboard/principal/settings",       icon: "settings",   label: "Settings" },
    ],
  },
  teacher: {
    label: "Teacher",
    color: "#E8743D",
    items: [
      { href: "/dashboard/teacher",                  icon: "dashboard",  label: "Overview" },
      { href: "/dashboard/teacher/my-classes",       icon: "myClass",    label: "My Classes" },
      { href: "/dashboard/teacher/attendance",       icon: "attendance", label: "Attendance" },
      { href: "/dashboard/teacher/results",          icon: "results",    label: "Results" },
      { href: "/dashboard/teacher/notes",            icon: "notes",      label: "Notes" },
      { href: "/dashboard/teacher/timetable",        icon: "timetable",  label: "Timetable" },
      { href: "/dashboard/teacher/announcements",    icon: "announce",   label: "Announcements" },
      { href: "/dashboard/teacher/settings",         icon: "settings",   label: "Settings" },
    ],
  },
  student: {
    label: "Student",
    color: "#B87333",
    items: [
      { href: "/dashboard/student",                  icon: "dashboard",  label: "Overview" },
      { href: "/dashboard/student/attendance",       icon: "attendance", label: "Attendance" },
      { href: "/dashboard/student/results",          icon: "results",    label: "Results" },
      { href: "/dashboard/student/notes",            icon: "notes",      label: "Notes" },
      { href: "/dashboard/student/fees",             icon: "fees",       label: "Fees" },
      { href: "/dashboard/student/timetable",        icon: "timetable",  label: "Timetable" },
      { href: "/dashboard/student/announcements",    icon: "announce",   label: "Announcements" },
      { href: "/dashboard/student/settings",         icon: "settings",   label: "Settings" },
    ],
  },
};

// ── NavItem component ─────────────────────────────────────────
function NavItem({ item, open, onClick, pathname }) {
  const [expanded, setExpanded] = useState(false);
  const hasChildren = item.children && item.children.length > 0;

  const isActive = hasChildren
    ? item.children.some((c) => pathname === c.href || pathname.startsWith(c.href + "/"))
    : pathname === item.href || pathname.startsWith(item.href + "/");

  useEffect(() => {
    if (isActive && hasChildren) setExpanded(true);
  }, [isActive, hasChildren]);

  if (hasChildren) {
    return (
      <div>
        <button
          onClick={() => setExpanded((v) => !v)}
          title={!open ? item.label : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 group relative
            ${isActive
              ? "bg-gold-500/15 text-gold-300"
              : "text-white/50 hover:bg-white/5 hover:text-white/80"
            } ${open ? "justify-between" : "justify-center"}`}
        >
          <span className="flex items-center gap-3">
            <Icon name={item.icon} className="w-5 h-5 shrink-0" />
            {open && <span className="text-sm font-medium">{item.label}</span>}
          </span>
          {open && (
            <svg
              className={`w-4 h-4 shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`}
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          )}
          {!open && (
            <div className="absolute left-full ml-3 px-2 py-1 bg-royal-900 border border-gold-500/20 rounded-lg text-xs text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-xl">
              {item.label}
            </div>
          )}
        </button>

        {expanded && open && (
          <div className="ml-4 mt-1 space-y-1 border-l border-white/10 pl-3">
            {item.children.map((child) => (
              <NavItem key={child.href} item={child} open={open} onClick={onClick} pathname={pathname} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <Link
      href={item.href}
      onClick={onClick}
      title={!open ? item.label : undefined}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 group relative
        ${isActive
          ? "bg-gold-500/15 text-gold-300 border border-gold-500/20"
          : "text-white/50 hover:bg-white/5 hover:text-white/80"
        } ${open ? "justify-start" : "justify-center"}`}
    >
      <Icon name={item.icon} className="w-5 h-5 shrink-0" />
      {open && <span className="text-sm font-medium">{item.label}</span>}
      {isActive && !open && (
        <span className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-gold-400 rounded-l-full" />
      )}
      {!open && (
        <div className="absolute left-full ml-3 px-2 py-1 bg-royal-900 border border-gold-500/20 rounded-lg text-xs text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-xl">
          {item.label}
        </div>
      )}
    </Link>
  );
}

// ── Main DashboardLayout ──────────────────────────────────────
export default function DashboardLayout({ role, children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, profile, loading, error: authError } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isDesktop, setIsDesktop] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [notifCount, setNotifCount] = useState(0);
  const [authMessage, setAuthMessage] = useState("");

  const config = NAV_CONFIG[role];

  useEffect(() => {
    const check = () => {
      const desktop = window.innerWidth >= 1024;
      setIsDesktop(desktop);
      if (!desktop) setSidebarOpen(false);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    if (loading) return;
    if (authError) {
      setAuthMessage(authError || "Unable to load your profile.");
      return;
    }
    if (!user) {
      router.push("/login");
      return;
    }
    if (profile && profile.role !== role) {
      router.push("/dashboard");
      return;
    }
    if (profile) {
      setAuthorized(true);
      if (window.innerWidth >= 1024) setSidebarOpen(true);
    } else if (!profile && !loading) {
      setAuthMessage("No profile record was found for your account. Please contact the administrator.");
    }
  }, [user, profile, loading, role, router, authError]);

  const handleLogout = async () => {
  try {
    await supabase.auth.signOut();
  } catch (err) {
    console.error("Logout error:", err);
  } finally {
    // ALWAYS go to login page, even if signOut failed
    router.replace("/login");
  }
};
  if (authMessage) {
    return (
      <main className="min-h-screen bg-royal-950 flex flex-col items-center justify-center p-6 text-center">
        <p className="text-red-400 text-lg mb-4">{authMessage}</p>
        <div className="flex flex-col gap-3 sm:flex-row items-center justify-center">
          <button
            onClick={() => router.refresh()}
            className="bg-gold-500 text-royal-950 px-6 py-2 rounded-full font-semibold"
          >
            Refresh
          </button>
          <button
            onClick={handleLogout}
            className="bg-white/10 text-white px-6 py-2 rounded-full font-semibold border border-white/10"
          >
            Logout
          </button>
        </div>
      </main>
    );
  }

  if (loading || !authorized) {
    return (
      <div className="min-h-screen bg-[#050816] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: config?.color || "#D4AF37", borderTopColor: "transparent" }} />
          <p className="text-white/40 text-sm">Loading {config?.label || ""} Portal…</p>
        </div>
      </div>
    );
  }

  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url;
  const initials = (profile?.full_name || user?.email || "?").charAt(0).toUpperCase();
  const closeSidebar = () => { if (!isDesktop) setSidebarOpen(false); };

  return (
    <div className="min-h-screen flex bg-[#050816] text-white">
      {/* Mobile overlay */}
      {!isDesktop && sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── SIDEBAR ─────────────────────────────────────────── */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-50 flex flex-col
          bg-[#0A1A4A]/95 backdrop-blur-xl border-r border-white/5
          transition-all duration-300 ease-in-out
          ${sidebarOpen ? "w-64" : "w-0 lg:w-[72px]"}
          ${!isDesktop && !sidebarOpen ? "-translate-x-full" : "translate-x-0"}
        `}
      >
        {/* Logo */}
        <div className="h-16 flex items-center gap-3 px-4 border-b border-white/5 shrink-0">
          <Image
            src="/logos/pearls.png"
            alt="Pearls"
            width={32}
            height={32}
            className="shrink-0 object-contain"
          />
          {sidebarOpen && (
            <div className="min-w-0">
              <p className="text-xs font-bold truncate" style={{ color: config.color }}>
                {config.label} Portal
              </p>
              <p className="text-white/30 text-[10px] truncate">Pearls Education City</p>
            </div>
          )}
        </div>

        {/* Nav items */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden py-4 px-2 space-y-0.5">
          {config.items.map((item, i) => (
            <NavItem
              key={item.href || i}
              item={item}
              open={sidebarOpen}
              onClick={closeSidebar}
              pathname={pathname}
            />
          ))}
        </nav>

        {/* Profile block */}
        <div className="shrink-0 p-3 border-t border-white/5">
          <div className={`flex items-center gap-3 px-2 py-2 rounded-xl bg-white/5 ${!sidebarOpen ? "justify-center" : ""}`}>
            <div
              className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-sm font-bold overflow-hidden border-2"
              style={{ borderColor: config.color + "60" }}
            >
              {avatarUrl
                ? <Image src={avatarUrl} alt="" width={32} height={32} className="w-full h-full object-cover" unoptimized />
                : <span style={{ color: config.color }}>{initials}</span>
              }
            </div>
            {sidebarOpen && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate">{profile?.full_name || "User"}</p>
                <p className="text-[10px] text-white/40 truncate">{user?.email}</p>
              </div>
            )}
          </div>
          <button
            onClick={handleLogout}
            className={`mt-2 w-full flex items-center gap-2 px-3 py-2 rounded-xl text-white/40 hover:text-red-400 hover:bg-red-500/10 transition text-sm ${!sidebarOpen ? "justify-center" : ""}`}
            title="Logout"
          >
            <Icon name="logout" className="w-4 h-4 shrink-0" />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>

        {/* Collapse toggle – desktop only */}
        {isDesktop && (
          <button
            onClick={() => setSidebarOpen((v) => !v)}
            className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-[#0A1A4A] border border-white/10 flex items-center justify-center text-white/40 hover:text-gold-400 transition shadow-lg z-10"
          >
            <svg
              className={`w-3 h-3 transition-transform ${sidebarOpen ? "" : "rotate-180"}`}
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        )}
      </aside>

      {/* ── MAIN AREA ───────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-16 shrink-0 flex items-center justify-between px-4 lg:px-6 bg-[#050816]/80 backdrop-blur-md border-b border-white/5">
          <div className="flex items-center gap-3">
            {/* Mobile hamburger */}
            {!isDesktop && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-2 rounded-lg text-white/50 hover:text-white hover:bg-white/5 transition"
              >
                <Icon name="menu" className="w-5 h-5" />
              </button>
            )}
            <div className="hidden sm:flex items-center gap-2">
              <span className="w-2 h-2 rounded-full" style={{ background: config.color }} />
              <span className="text-white/40 text-sm font-medium">{config.label} Portal</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Notifications bell */}
            <button className="relative p-2 rounded-lg text-white/40 hover:text-white hover:bg-white/5 transition">
              <Icon name="bell" className="w-5 h-5" />
              {notifCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" />
              )}
            </button>

            {/* Avatar */}
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center overflow-hidden border-2 font-bold text-sm"
              style={{ borderColor: config.color + "60" }}
            >
              {avatarUrl
                ? <Image src={avatarUrl} alt="" width={32} height={32} className="w-full h-full object-cover" unoptimized />
                : <span style={{ color: config.color }}>{initials}</span>
              }
            </div>

            {/* Name */}
            <span className="text-sm text-white/60 hidden md:block">{profile?.full_name || user?.email}</span>

            {/* Home link */}
            <Link
              href="/"
              className="p-2 rounded-lg text-white/40 hover:text-white hover:bg-white/5 transition"
              title="Go to website"
            >
              <Icon name="close" className="w-4 h-4" />
            </Link>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
