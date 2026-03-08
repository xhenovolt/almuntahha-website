'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Moon, Sun, LogOut, User, LogIn, ChevronDown } from 'lucide-react';
import { useTheme } from 'next-themes';
import { getCurrentAuthUser, signOut as supabaseSignOut } from '@/lib/supabase-auth';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { theme, setTheme } = useTheme();
  const pathname = usePathname();

  // Check if we're in LMS context
  const isLMSContext = pathname?.startsWith('/lms/');

  // Check auth state on mount
  useEffect(() => {
    setMounted(true);
    checkAuthState();

    // Subscribe to auth changes
    const checkInterval = setInterval(checkAuthState, 2000);
    return () => clearInterval(checkInterval);
  }, []);

  const checkAuthState = async () => {
    try {
      const authUser = await getCurrentAuthUser();
      setUser(authUser);
    } catch (error) {
      console.error('Error checking auth state:', error);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const toggleMenu = () => setIsOpen(!isOpen);

  // Get user display name from Supabase user data
  const getUserDisplayName = () => {
    if (!user) return '';
    return user.user_metadata?.full_name || user.email?.split('@')[0] || 'User';
  };

  // Get avatar initials
  const getInitials = (name) => {
    return name
      ?.split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'U';
  };

  // Handle sign out
  const handleSignOut = async () => {
    try {
      await supabaseSignOut();
      setUser(null);
      setShowUserMenu(false);
      window.location.href = '/';
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const displayName = getUserDisplayName();
  const initials = getInitials(displayName);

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
          {!isLMSContext && (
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
          )}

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
              user ? (
                // User is signed in - show user profile dropdown
                <div className="relative hidden sm:block">
                  <button
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-amber-50 dark:hover:bg-slate-800 transition-colors"
                    title={displayName}
                  >
                    <div className="w-8 h-8 bg-gradient-to-r from-indigo-400 to-indigo-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                      {initials}
                    </div>
                    <span className="text-sm font-medium truncate max-w-[120px]">
                      {displayName.split(' ')[0]}
                    </span>
                    <ChevronDown size={16} className={`transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
                  </button>

                  {/* User Dropdown Menu */}
                  {showUserMenu && (
                    <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-900 rounded-lg shadow-xl border border-gray-200 dark:border-slate-700 py-2 z-50">
                      {/* User Info Header */}
                      <div className="px-4 py-3 border-b border-gray-200 dark:border-slate-700">
                        <p className="font-semibold text-sm text-gray-900 dark:text-white">{displayName}</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">{user.email}</p>
                      </div>

                      {/* Menu Items */}
                      <Link
                        href="/dashboard"
                        className="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                        onClick={() => setShowUserMenu(false)}
                      >
                        <User size={16} />
                        My Dashboard
                      </Link>

                      {/* Sign Out */}
                      <button
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors border-t border-gray-200 dark:border-slate-700"
                      >
                        <LogOut size={16} />
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                // User not signed in - show LMS/CMS sign in buttons
                <div className="hidden sm:flex items-center gap-2">
                  <Link
                    href="/lms/auth/login"
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium transition-colors text-sm"
                    title="Sign in to Learning Management System"
                  >
                    <LogIn size={18} />
                    <span className="hidden lg:inline">LMS</span>
                  </Link>
                  <Link
                    href="/cms/auth/login"
                    className="hidden lg:flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-medium transition-colors text-sm"
                    title="Sign in to Content Management System"
                  >
                    <LogIn size={18} />
                    <span className="hidden lg:inline">CMS</span>
                  </Link>
                </div>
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
            {!isLMSContext && (
              <>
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
              </>
            )}

            {/* Mobile Auth Section */}
            {mounted && !loading && (
              <>
                {user ? (
                  <>
                    <div className="border-t border-amber-200 dark:border-amber-700 my-2 pt-4">
                      <div className="px-3 py-2 flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-r from-indigo-400 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                          {initials}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-900 dark:text-white">{displayName}</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">{user.email}</p>
                        </div>
                      </div>
                    </div>
                    <Link
                      href="/dashboard"
                      className="flex items-center gap-2 px-3 py-2 text-sm font-medium hover:bg-amber-50 dark:hover:bg-slate-800"
                      onClick={() => setIsOpen(false)}
                    >
                      <User size={16} />
                      My Dashboard
                    </Link>
                    <button
                      onClick={() => {
                        handleSignOut();
                        setIsOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-sm font-medium hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 flex items-center gap-2"
                    >
                      <LogOut size={16} />
                      Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <div className="border-t border-amber-200 dark:border-amber-700 my-2 pt-2 space-y-2">
                      <Link
                        href="/lms/auth/login"
                        className="block w-full text-center px-3 py-2 rounded-md text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700"
                        onClick={() => setIsOpen(false)}
                      >
                        📚 Sign In to LMS
                      </Link>
                      <Link
                        href="/cms/auth/login"
                        className="block w-full text-center px-3 py-2 rounded-md text-sm font-medium bg-amber-500 text-white hover:bg-amber-600"
                        onClick={() => setIsOpen(false)}
                      >
                        📊 Sign In to CMS
                      </Link>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
