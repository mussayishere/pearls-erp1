"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, profile } = useAuth();
  const router = useRouter();
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    router.push("/");
  };

  const getDashboardLink = () => {
    const role = profile?.role || user?.user_metadata?.role;
    if (role === "director") return "/dashboard/director";
    if (role === "admin") return "/dashboard/admin";
    if (role === "principal") return "/dashboard/principal";
    if (role === "teacher") return "/dashboard/teacher";
    if (role === "student") return "/dashboard/student";
    return "/dashboard";
  };

  const getSettingsLink = () => {
    const role = profile?.role || user?.user_metadata?.role;
    if (role === "director") return "/dashboard/director/settings";
    if (role === "admin") return "/dashboard/admin/settings";
    if (role === "principal") return "/dashboard/principal/settings";
    if (role === "teacher") return "/dashboard/teacher/settings";
    if (role === "student") return "/dashboard/student/settings";
    return "/dashboard/settings";
  };

  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url;

  const closeMobile = () => setMobileMenuOpen(false);

  return (
    <nav
      className={`fixed top-0 left-0 w-full z-50 transition-all duration-500 ${
        scrolled
          ? "bg-royal-950/80 backdrop-blur-xl border-b border-gold-500/20 shadow-[0_4px_30px_rgba(0,0,0,0.5)]"
          : "bg-transparent"
      }`}
    >
      {/* Subtle animated gradient line at bottom when scrolled */}
      <div
        className={`absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-gold-500/50 to-transparent opacity-0 transition-opacity duration-500 ${
          scrolled ? "opacity-100" : ""
        }`}
      />

      <div className="max-w-7xl mx-auto px-4 md:px-6 flex items-center justify-between transition-all duration-500 py-3">
        {/* Logo + Text */}
        <Link href="/" className="flex items-center gap-2 md:gap-3 shrink-0">
          <img
            src="/logos/pearls.png"
            alt="Pearls Education City"
            className={`transition-all duration-500 object-contain drop-shadow-[0_0_10px_rgba(212,175,55,0.3)] ${
              scrolled ? "h-7 md:h-8 max-w-[70px] md:max-w-[80px]" : "h-10 md:h-14 max-w-[80px] md:max-w-[80px]"
            }`}
          />
          <div className="flex-col leading-tight hidden sm:flex">
            <span
              className={`gold-text font-[family-name:var(--font-display)] font-semibold tracking-tight transition-all duration-500 ${
                scrolled ? "text-sm md:text-base" : "text-base md:text-xl"
              }`}
            >
              Pearls Education City
            </span>
            <span
              className={`text-gold-200/60 font-[family-name:var(--font-body)] tracking-widest uppercase transition-all duration-500 ${
                scrolled ? "text-[8px] md:text-[10px]" : "text-[10px] md:text-xs"
              }`}
            >
              Bhowana
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <div className="hidden md:flex items-center gap-4 md:gap-6 text-sm font-medium">
          <NavLink href="/">Home</NavLink>
          <NavLink href="/about">About</NavLink>
          <NavLink href="/news">News</NavLink>
          {/* Admissions hidden when logged in */}
          {!user && <NavLink href="/admissions">Admissions</NavLink>}
          <NavLink href="/gallery">Gallery</NavLink>
          <NavLink href="/contact">Contact</NavLink>
          <NavLink href="/faq">FAQ</NavLink>

          {user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="w-9 h-9 rounded-full overflow-hidden border-2 border-gold-500/50 hover:border-gold-400 transition-all duration-300 flex items-center justify-center bg-royal-700 hover:shadow-[0_0_15px_rgba(212,175,55,0.4)]"
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-gold-400 font-bold text-sm">
                    {(user.email?.charAt(0) || "U").toUpperCase()}
                  </span>
                )}
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-royal-800/95 backdrop-blur-xl border border-gold-500/20 rounded-xl shadow-2xl py-2 z-50 animate-fade-in">
                  <Link
                    href={getDashboardLink()}
                    className="block px-4 py-2 text-gold-200 hover:bg-white/5 hover:text-gold-400 transition text-sm"
                    onClick={() => setDropdownOpen(false)}
                  >
                    Dashboard
                  </Link>
                  <Link
                    href={getSettingsLink()}
                    className="block px-4 py-2 text-gold-200 hover:bg-white/5 hover:text-gold-400 transition text-sm"
                    onClick={() => setDropdownOpen(false)}
                  >
                    Settings
                  </Link>
                  <hr className="border-white/10 my-1" />
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-gold-200 hover:bg-white/5 hover:text-gold-400 transition text-sm"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="bg-gold-500 text-royal-950 px-5 py-2 rounded-full font-semibold hover:bg-gold-400 transition-all duration-300 hover:shadow-[0_0_15px_rgba(212,175,55,0.5)]"
            >
              Login
            </Link>
          )}
        </div>

        {/* Mobile: Avatar + Hamburger */}
        <div className="flex items-center gap-3 md:hidden">
          {user && (
            <Link href={getDashboardLink()} className="w-8 h-8 rounded-full overflow-hidden border-2 border-gold-500/50 hover:border-gold-400 transition flex items-center justify-center bg-royal-700">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="text-gold-400 font-bold text-xs">
                  {(user.email?.charAt(0) || "U").toUpperCase()}
                </span>
              )}
            </Link>
          )}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="text-gold-400 hover:text-gold-300 p-2"
            aria-label="Toggle menu"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-royal-950/95 backdrop-blur-xl border-t border-gold-500/20 px-4 py-4 space-y-3 animate-fade-in">
          <MobileNavLink href="/" onClick={closeMobile}>Home</MobileNavLink>
          <MobileNavLink href="/about" onClick={closeMobile}>About</MobileNavLink>
          {/* Admissions hidden when logged in */}
          {!user && <MobileNavLink href="/admissions" onClick={closeMobile}>Admissions</MobileNavLink>}
          <MobileNavLink href="/gallery" onClick={closeMobile}>Gallery</MobileNavLink>
          <MobileNavLink href="/contact" onClick={closeMobile}>Contact</MobileNavLink>
          <MobileNavLink href="/faq">FAQ</MobileNavLink>
          {user ? (
            <>
              <MobileNavLink href={getDashboardLink()} onClick={closeMobile}>Dashboard</MobileNavLink>
              <MobileNavLink href={getSettingsLink()} onClick={closeMobile}>Settings</MobileNavLink>
              <button
                onClick={handleLogout}
                className="block w-full text-left text-red-400 hover:text-red-300 transition text-sm font-medium py-2"
              >
                Logout
              </button>
            </>
          ) : (
            <Link
              href="/login"
              onClick={closeMobile}
              className="block text-center bg-gold-500 text-royal-950 px-5 py-2 rounded-full font-semibold hover:bg-gold-400 transition"
            >
              Login
            </Link>
          )}
        </div>
      )}

      {/* Simple fade-in animation for dropdowns */}
      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-5px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fadeIn 0.2s ease-out;
        }
      `}</style>
    </nav>
  );
}

function NavLink({ href, children }) {
  return (
    <Link
      href={href}
      className="relative text-gold-200 hover:text-gold-400 transition-colors duration-300 py-1 group"
    >
      {children}
      <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-0.5 bg-gold-500 group-hover:w-full transition-all duration-300 rounded-full" />
    </Link>
  );
}

function MobileNavLink({ href, onClick, children }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="block text-gold-200 hover:text-gold-400 transition text-sm font-medium py-2"
    >
      {children}
    </Link>
  );
}