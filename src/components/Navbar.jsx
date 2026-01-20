'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Menu, X, Moon, Sun, LogOut, User, LogIn, ChevronDown } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useCurrentSession, switchSession, logout, getAllSessions } from '@/lib/multi-user-session';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showSessionsMenu, setShowSessionsMenu] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { theme, setTheme } = useTheme();
  const { session, loading } = useCurrentSession();
  const [allSessions, setAllSessions] = useState([]);

  useEffect(() => {
    setMounted(true);
    const sessions = getAllSessions();
    setAllSessions(sessions);
  }, []);

  const toggleMenu = () => setIsOpen(!isOpen);

  // Get avatar initials
  const getInitials = (name) => {
    return name
      ?.split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'U';
  };

  // Get other sessions
  const otherSessions = allSessions.filter(s => !session || s.sessionId !== session.sessionId);

  // Handle logout
  const handleLogout = async () => {
    await logout();
    setShowUserMenu(false);
    window.location.reload();
  };

  // Handle session switch
  const handleSwitchSession = (sessionId) => {
    switchSession(sessionId);
    setShowSessionsMenu(false);
    window.location.reload();
  };

  return (
    <nav className="sticky top-0 z-50 bg-white dark:bg-slate-950 shadow-lg border-b border-amber-200 dark:border-amber-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-r from-amber-400 to-amber-500 rounded-full flex items-center justify-center">
              <span className="text-white font-bold">AM</span>
            </div>
            <span className="text-lg font-bold text-amber-600 dark:text-amber-400 hidden sm:inline">
              Al-Muntahha
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1">
            <Link href="/" className="px-3 py-2 rounded-md text-sm font-medium hover:bg-amber-50 dark:hover:bg-slate-800">
              Home
            </Link>
            <Link href="/about" className="px-3 py-2 rounded-md text-sm font-medium hover:bg-amber-50 dark:hover:bg-slate-800">
              About
            </Link>
            <Link href="/programs" className="px-3 py-2 rounded-md text-sm font-medium hover:bg-amber-50 dark:hover:bg-slate-800">
              Programs
            </Link>
            <Link href="/courses" className="px-3 py-2 rounded-md text-sm font-medium hover:bg-amber-50 dark:hover:bg-slate-800">
              Courses
            </Link>
            <Link href="/donate" className="px-3 py-2 rounded-md text-sm font-medium hover:bg-amber-50 dark:hover:bg-slate-800">
              Donate
            </Link>
            <Link href="/contact" className="px-3 py-2 rounded-md text-sm font-medium hover:bg-amber-50 dark:hover:bg-slate-800">
              Contact
            </Link>
          </div>

          {/* Right Side */}
          <div className="flex items-center gap-4">
            {/* Theme Toggle */}
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-lg bg-amber-100 dark:bg-slate-800 text-amber-900 dark:text-amber-400 hover:bg-amber-200 dark:hover:bg-slate-700"
            >
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            {/* User Account Section */}
            {mounted && !loading ? (
              session ? (
                // User is signed in - show avatar with dropdown
                <div className="relative hidden sm:block">
                  <button
                    onClick={() => {
                      setShowUserMenu(!showUserMenu);
                      setShowSessionsMenu(false);
                    }}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-amber-50 dark:hover:bg-slate-800"
                    title={session.fullName}
                  >
                    <div className="w-8 h-8 bg-gradient-to-r from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                      {getInitials(session.fullName)}
                    </div>
                    <span className="text-sm font-medium truncate max-w-[100px]">
                      {session.fullName?.split(' ')[0]}
                    </span>
                    <ChevronDown size={16} className={`transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
                  </button>

                  {/* User Dropdown Menu */}
                  {showUserMenu && (
                    <div className="absolute right-0 mt-1 w-64 bg-white dark:bg-slate-900 rounded-lg shadow-lg border border-gray-200 dark:border-slate-700 py-2 z-50">
                      {/* User Info Header */}
                      <div className="px-4 py-3 border-b border-gray-200 dark:border-slate-700">
                        <p className="font-semibold text-sm">{session.fullName}</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">{session.email}</p>
                        {session.roles && session.roles.length > 0 && (
                          <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                            {session.roles.join(', ')}
                          </p>
                        )}
                      </div>

                      {/* Menu Items */}
                      <Link
                        href="/dashboard"
                        className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-slate-800"
                        onClick={() => setShowUserMenu(false)}
                      >
                        <User size={16} />
                        My Dashboard
                      </Link>

                      {/* Other Accounts */}
                      {otherSessions.length > 0 && (
                        <>
                          <div className="border-t border-gray-200 dark:border-slate-700 my-2">
                            <button
                              onClick={() => setShowSessionsMenu(!showSessionsMenu)}
                              className="w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-slate-800 text-left"
                            >
                              <User size={16} />
                              Other Accounts ({otherSessions.length})
                              <ChevronDown size={14} className="ml-auto" />
                            </button>

                            {showSessionsMenu && (
                              <div className="pl-4 bg-gray-50 dark:bg-slate-800">
                                {otherSessions.map(s => (
                                  <button
                                    key={s.sessionId}
                                    onClick={() => handleSwitchSession(s.sessionId)}
                                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-200 dark:hover:bg-slate-700 flex items-center gap-2"
                                  >
                                    <div className="w-6 h-6 bg-gradient-to-r from-green-400 to-green-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                                      {getInitials(s.fullName)}
                                    </div>
                                    <div className="flex-1">
                                      <p className="text-xs font-medium">{s.fullName}</p>
                                      <p className="text-xs text-gray-500">{s.email}</p>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>

                          <Link
                            href="/login"
                            className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-slate-800 text-green-600 dark:text-green-400 border-t border-gray-200 dark:border-slate-700"
                            onClick={() => setShowUserMenu(false)}
                          >
                            <LogIn size={16} />
                            Add Another Account
                          </Link>
                        </>
                      )}

                      {/* Logout */}
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 border-t border-gray-200 dark:border-slate-700"
                      >
                        <LogOut size={16} />
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                // User not signed in - show sign in button
                <Link
                  href="/login"
                  className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-medium transition-colors"
                >
                  <LogIn size={18} />
                  Sign In
                </Link>
              )
            ) : null}

            {/* Mobile Menu Toggle */}
            <button
              onClick={toggleMenu}
              className="md:hidden p-2 rounded-lg hover:bg-amber-50 dark:hover:bg-slate-800"
            >
              {isOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isOpen && (
          <div className="md:hidden pb-4 border-t border-amber-200 dark:border-amber-700">
            <Link href="/" className="block px-3 py-2 rounded-md text-sm font-medium hover:bg-amber-50 dark:hover:bg-slate-800">
              Home
            </Link>
            <Link href="/about" className="block px-3 py-2 rounded-md text-sm font-medium hover:bg-amber-50 dark:hover:bg-slate-800">
              About
            </Link>
            <Link href="/programs" className="block px-3 py-2 rounded-md text-sm font-medium hover:bg-amber-50 dark:hover:bg-slate-800">
              Programs
            </Link>
            <Link href="/courses" className="block px-3 py-2 rounded-md text-sm font-medium hover:bg-amber-50 dark:hover:bg-slate-800">
              Courses
            </Link>
            <Link href="/donate" className="block px-3 py-2 rounded-md text-sm font-medium hover:bg-amber-50 dark:hover:bg-slate-800">
              Donate
            </Link>
            <Link href="/contact" className="block px-3 py-2 rounded-md text-sm font-medium hover:bg-amber-50 dark:hover:bg-slate-800">
              Contact
            </Link>

            {/* Mobile Auth Section */}
            {mounted && !loading && (
              <>
                {session ? (
                  <>
                    <div className="border-t border-amber-200 dark:border-amber-700 my-2 pt-2">
                      <p className="px-3 py-1 text-xs font-semibold text-gray-600 dark:text-gray-400">
                        Signed in as {session.fullName}
                      </p>
                    </div>
                    <Link
                      href="/dashboard"
                      className="block px-3 py-2 text-sm font-medium hover:bg-amber-50 dark:hover:bg-slate-800"
                      onClick={() => setIsOpen(false)}
                    >
                      My Dashboard
                    </Link>
                    <Link
                      href="/login"
                      className="block px-3 py-2 text-sm font-medium hover:bg-amber-50 dark:hover:bg-slate-800 text-green-600 dark:text-green-400"
                      onClick={() => setIsOpen(false)}
                    >
                      + Add Another Account
                    </Link>
                    <button
                      onClick={() => {
                        handleLogout();
                        setIsOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-sm font-medium hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400"
                    >
                      Sign Out
                    </button>
                  </>
                ) : (
                  <Link
                    href="/login"
                    className="block mt-2 px-3 py-2 rounded-md text-sm font-medium bg-amber-500 text-white hover:bg-amber-600"
                    onClick={() => setIsOpen(false)}
                  >
                    Sign In
                  </Link>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
