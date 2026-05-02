"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";

export default function AdminLayout({ children }) {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const checkSize = () => setIsDesktop(window.innerWidth >= 768);
    checkSize();
    window.addEventListener("resize", checkSize);
    return () => window.removeEventListener("resize", checkSize);
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.push("/login");
      return;
    }
    if (profile && profile.role !== "admin") {
      router.push("/dashboard");
    } else if (profile) {
      setAuthorized(true);
      setSidebarOpen(window.innerWidth >= 768);
    }
  }, [user, profile, loading, router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  if (!authorized) {
    return (
      <main className="min-h-screen bg-royal-950 flex items-center justify-center">
        <p className="text-gold-200/60">Loading...</p>
      </main>
    );
  }

  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url;

  const closeSidebar = () => {
    if (!isDesktop) setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-royal-950">
      {/* Mobile overlay */}
      {!isDesktop && sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 bg-royal-900/95 backdrop-blur-xl border-r border-gold-500/20 flex flex-col transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0 w-64" : "-translate-x-full md:translate-x-0 md:w-16"
        }`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/5">
          {(sidebarOpen || !isDesktop) && (
            <Link href="/" className="flex items-center gap-2">
              <img src="/logos/pearls.png" alt="Logo" className="h-8" />
              {sidebarOpen && <span className="gold-text text-sm font-bold">Admin</span>}
            </Link>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-gold-400 hover:text-gold-300 ml-auto"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {sidebarOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
              )}
            </svg>
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <NavItem href="/dashboard/admin" icon="📊" label="Overview" open={sidebarOpen} onClick={closeSidebar} />
          <NavItem href="/dashboard/admin/classes" icon="🏫" label="Classes" open={sidebarOpen} onClick={closeSidebar} />
          <NavItem href="/dashboard/admin/students" icon="🎓" label="Students" open={sidebarOpen} onClick={closeSidebar} />
          <NavItem href="/dashboard/admin/teachers" icon="👩‍🏫" label="Teachers" open={sidebarOpen} onClick={closeSidebar} />
          <NavItem href="/dashboard/admin/attendance" icon="📅" label="Attendance" open={sidebarOpen} onClick={closeSidebar} />
          <NavItem href="/dashboard/admin/fees" icon="💰" label="Fees" open={sidebarOpen} onClick={closeSidebar} />
          <NavItem href="/dashboard/admin/fees/challans" icon="📄" label="Generate Challans" open={sidebarOpen} onClick={closeSidebar} />
          <NavItem href="/dashboard/admin/fees/payments" icon="💳" label="Payment History" open={sidebarOpen} onClick={closeSidebar} />
          <NavItem href="/dashboard/admin/fees/dues" icon="⚠️" label="Outstanding Dues" open={sidebarOpen} onClick={closeSidebar} />
          <NavItem href="/dashboard/admin/finance" icon="📈" label="Finance" open={sidebarOpen} onClick={closeSidebar} />
          <NavItem href="/dashboard/admin/admissions" icon="📝" label="Admissions" open={sidebarOpen} onClick={closeSidebar} />
          <NavItem href="/dashboard/admin/settings" icon="⚙️" label="Settings" open={sidebarOpen} onClick={closeSidebar} />
        </nav>

        <div className="p-4 border-t border-white/5">
          <button onClick={handleLogout} className="flex items-center gap-2 text-gold-200/60 hover:text-gold-300 text-sm w-full">
            🚪 {sidebarOpen && "Logout"}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col md:ml-0">
        {/* Topbar – cross, hamburger, email & avatar all in one line */}
        <header className="h-16 bg-royal-950/60 backdrop-blur-md border-b border-white/5 flex items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-3">
            {!isDesktop && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="text-gold-400 hover:text-gold-300"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            )}
            <h2 className="text-white text-lg font-semibold">Admin Portal</h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-gold-200/60 text-sm hidden sm:block">{user?.email}</span>
            <div className="w-8 h-8 rounded-full overflow-hidden border border-gold-500/30 flex items-center justify-center bg-royal-700">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-gold-400 font-bold text-sm">
                  {(user?.email?.charAt(0) || "A").toUpperCase()}
                </span>
              )}
            </div>

            {/* ✕ integrated (not fixed) */}
            <Link
              href="/"
              className="text-gold-400 hover:text-gold-300 transition p-1 rounded-full hover:bg-white/5"
              aria-label="Go to homepage"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
}

function NavItem({ href, icon, label, open, onClick }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`flex items-center gap-3 px-3 py-2 rounded-lg text-gold-200/70 hover:bg-white/5 hover:text-gold-300 transition ${
        open ? "justify-start" : "justify-center"
      }`}
    >
      <span className="text-lg">{icon}</span>
      {open && <span className="text-sm">{label}</span>}
    </Link>
  );
}