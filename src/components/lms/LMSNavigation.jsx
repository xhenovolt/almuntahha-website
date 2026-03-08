/**
 * LMS Navigation Component
 * Role-based navigation menu for LMS pages
 */

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, BookOpen, Users, FileText, 
  Book, TrendingUp, Edit, Settings, LogOut, Menu, X 
} from 'lucide-react';
import { getCurrentAuthUser } from '@/lib/supabase-auth';
import { supabase } from '@/lib/supabase-client';

export default function LMSNavigation() {
  const [user, setUser] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const authUser = await getCurrentAuthUser();
      setUser(authUser);
    } catch (err) {
      console.error('Error loading user:', err);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = '/';
  };

  if (!user) return null;

  const isActive = (path) => pathname.startsWith(path);

  // Get dashboard link based on role
  const getDashboardLink = () => {
    if (['super_admin', 'admin'].includes(user.role)) {
      return '/lms/superadmin/dashboard';
    } else if (['teacher', 'instructor'].includes(user.role)) {
      return '/lms/teacher/dashboard';
    } else {
      return '/lms/learner/dashboard';
    }
  };

  // Navigation items based on role
  const getNavItems = () => {
    const items = [];

    // Dashboard
    items.push({
      name: 'Dashboard',
      href: getDashboardLink(),
      icon: LayoutDashboard
    });

    // Courses
    if (['super_admin', 'admin', 'teacher', 'instructor'].includes(user.role)) {
      items.push({
        name: 'Courses',
        href: '/lms/courses',
        icon: BookOpen
      });
    } else {
      items.push({
        name: 'My Courses',
        href: '/lms/learner/dashboard',
        icon: BookOpen
      });
    }

    // Books
    items.push({
      name: 'Books',
      href: '/lms/books',
      icon: Book
    });

    // Progress
    if (user.role === 'learner') {
      items.push({
        name: 'Progress',
        href: '/lms/progress',
        icon: TrendingUp
      });
    }

    // CMS (admin only)
    if (['super_admin', 'admin'].includes(user.role)) {
      items.push({
        name: 'CMS',
        href: '/lms/cms',
        icon: Edit
      });
    }

    // Settings (admin only)
    if (['super_admin', 'admin'].includes(user.role)) {
      items.push({
        name: 'Settings',
        href: '/lms/settings',
        icon: Settings
      });
    }

    return items;
  };

  const navItems = getNavItems();

  return (
    <>
      {/* Mobile menu button */}
      <div className="lg:hidden fixed top-0 left-0 right-0 bg-white border-b z-50 px-4 py-3 flex items-center justify-between">
        <Link href={getDashboardLink()} className="font-bold text-emerald-600 text-xl">
          Al-Muntahha LMS
        </Link>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-2 rounded-lg hover:bg-gray-100"
        >
          {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Sidebar */}
      <div className={`
        fixed top-0 left-0 h-full bg-white border-r w-64 z-40 transform transition-transform duration-300
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0
      `}>
        <div className="p-6">
          <Link href={getDashboardLink()} className="font-bold text-emerald-600 text-2xl block mb-8">
            Al-Muntahha LMS
          </Link>

          {/* User info */}
          <div className="mb-8 p-4 bg-emerald-50 rounded-lg">
            <p className="font-semibold text-gray-900 text-sm">
              {user.full_name || user.email}
            </p>
            <p className="text-xs text-emerald-600 mt-1 capitalize">
              {user.role.replace('_', ' ')}
            </p>
          </div>

          {/* Navigation */}
          <nav className="space-y-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className={`
                  flex items-center gap-3 px-4 py-3 rounded-lg transition
                  ${isActive(item.href)
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'text-gray-600 hover:bg-gray-100'
                  }
                `}
              >
                <item.icon className="w-5 h-5" />
                <span className="font-medium">{item.name}</span>
              </Link>
            ))}
          </nav>

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-red-600 hover:bg-red-50 transition w-full mt-8"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </div>

      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
