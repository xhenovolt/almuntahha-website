/**
 * Superadmin Dashboard
 * Full system overview with analytics, user management, and system controls
 */

'use client';

import { useState, useEffect } from 'react';
import { 
  Users, BookOpen, Award, Settings, TrendingUp, 
  AlertCircle, Plus, Edit, Trash2, CheckCircle, XCircle 
} from 'lucide-react';
import { getCurrentAuthUser } from '@/lib/supabase-auth';
import { supabase } from '@/lib/supabase-client';
import Link from 'next/link';

export default function SuperadminDashboard() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalCourses: 0,
    totalEnrollments: 0,
    activeStudents: 0,
    totalTeachers: 0,
    completionRate: 0
  });
  const [recentUsers, setRecentUsers] = useState([]);
  const [recentCourses, setRecentCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    checkAuthAndLoadData();
  }, []);

  const checkAuthAndLoadData = async () => {
    try {
      const authUser = await getCurrentAuthUser();
      
      if (!authUser) {
        window.location.href = '/lms/auth/login';
        return;
      }

      // Check if superadmin
      if (authUser.role !== 'super_admin' && authUser.role !== 'admin') {
        window.location.href = '/lms/learner/dashboard';
        return;
      }

      setUser(authUser);
      await loadDashboardData();
    } catch (err) {
      console.error('Auth/load error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadDashboardData = async () => {
    try {
      // Get total users count
      const { count: usersCount } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true });

      // Get teachers count
      const { count: teachersCount } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true })
        .in('role', ['teacher', 'instructor']);

      // Get total courses
      const { count: coursesCount } = await supabase
        .from('courses')
        .select('*', { count: 'exact', head: true });

      // Get total enrollments
      const { count: enrollmentsCount } = await supabase
        .from('enrollments')
        .select('*', { count: 'exact', head: true });

      // Get active students (enrolled in at least one course)
      const { data: activeStudentsData } = await supabase
        .from('enrollments')
        .select('user_id')
        .eq('status', 'active');

      const activeStudents = new Set(activeStudentsData?.map(e => e.user_id) || []).size;

      // Get completion rate
      const { data: completedEnrollments } = await supabase
        .from('enrollments')
        .select('id')
        .eq('status', 'completed');

      const completionRate = enrollmentsCount > 0 
        ? ((completedEnrollments?.length || 0) / enrollmentsCount * 100).toFixed(1)
        : 0;

      setStats({
        totalUsers: usersCount || 0,
        totalCourses: coursesCount || 0,
        totalEnrollments: enrollmentsCount || 0,
        activeStudents,
        totalTeachers: teachersCount || 0,
        completionRate: parseFloat(completionRate)
      });

      // Get recent users
      const { data: users } = await supabase
        .from('users')
        .select('id, email, full_name, role, created_at')
        .order('created_at', { ascending: false })
        .limit(5);

      setRecentUsers(users || []);

      // Get recent courses
      const { data: courses } = await supabase
        .from('courses')
        .select(`
          id,
          title,
          status,
          created_at,
          instructor_id,
          users:instructor_id (full_name, email)
        `)
        .order('created_at', { ascending: false })
        .limit(5);

      setRecentCourses(courses || []);

    } catch (err) {
      console.error('Error loading dashboard data:', err);
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md">
          <div className="flex items-center gap-3 text-red-800">
            <AlertCircle className="w-6 h-6" />
            <div>
              <h3 className="font-semibold">Error Loading Dashboard</h3>
              <p className="text-sm mt-1">{error}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Superadmin Dashboard</h1>
              <p className="text-gray-600 mt-1">Welcome back, {user?.full_name || user?.email}</p>
            </div>
            <div className="flex gap-3">
              <Link
                href="/lms/courses/create"
                className="bg-emerald-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-emerald-700 transition"
              >
                <Plus className="w-5 h-5" />
                New Course
              </Link>
              <Link
                href="/lms/settings"
                className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-200 transition"
              >
                <Settings className="w-5 h-5" />
                Settings
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6 mb-8">
          <StatCard
            icon={Users}
            label="Total Users"
            value={stats.totalUsers}
            color="blue"
          />
          <StatCard
            icon={Users}
            label="Teachers"
            value={stats.totalTeachers}
            color="purple"
          />
          <StatCard
            icon={BookOpen}
            label="Courses"
            value={stats.totalCourses}
            color="emerald"
          />
          <StatCard
            icon={Award}
            label="Enrollments"
            value={stats.totalEnrollments}
            color="orange"
          />
          <StatCard
            icon={TrendingUp}
            label="Active Students"
            value={stats.activeStudents}
            color="cyan"
          />
          <StatCard
            icon={CheckCircle}
            label="Completion Rate"
            value={`${stats.completionRate}%`}
            color="green"
          />
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <QuickActionButton
              href="/lms/courses"
              icon={BookOpen}
              label="Manage Courses"
              description="View and edit all courses"
            />
            <QuickActionButton
              href="/lms/settings"
              icon={Users}
              label="Manage Users"
              description="Add, edit, or remove users"
            />
            <QuickActionButton
              href="/lms/cms"
              icon={Edit}
              label="CMS Content"
              description="Edit website content"
            />
            <QuickActionButton
              href="/lms/books"
              icon={BookOpen}
              label="Books Library"
              description="Manage book collection"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Users */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Recent Users</h2>
              <Link href="/lms/settings" className="text-emerald-600 text-sm hover:underline">
                View All
              </Link>
            </div>
            <div className="space-y-3">
              {recentUsers.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-8">No users yet</p>
              ) : (
                recentUsers.map(user => (
                  <div key={user.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{user.full_name || user.email}</p>
                      <p className="text-sm text-gray-600">{user.email}</p>
                    </div>
                    <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs rounded-full">
                      {user.role}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Courses */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Recent Courses</h2>
              <Link href="/lms/courses" className="text-emerald-600 text-sm hover:underline">
                View All
              </Link>
            </div>
            <div className="space-y-3">
              {recentCourses.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-8">No courses yet</p>
              ) : (
                recentCourses.map(course => (
                  <div key={course.id} className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-medium text-gray-900">{course.title}</h3>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        course.status === 'published' 
                          ? 'bg-green-100 text-green-800'
                          : course.status === 'draft'
                          ? 'bg-gray-100 text-gray-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {course.status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">
                      Instructor: {course.users?.full_name || course.users?.email || 'N/A'}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  const colorClasses = {
    blue: 'bg-blue-100 text-blue-600',
    purple: 'bg-purple-100 text-purple-600',
    emerald: 'bg-emerald-100 text-emerald-600',
    orange: 'bg-orange-100 text-orange-600',
    cyan: 'bg-cyan-100 text-cyan-600',
    green: 'bg-green-100 text-green-600'
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className={`w-12 h-12 rounded-lg ${colorClasses[color]} flex items-center justify-center mb-3`}>
        <Icon className="w-6 h-6" />
      </div>
      <p className="text-gray-600 text-sm">{label}</p>
      <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
    </div>
  );
}

function QuickActionButton({ href, icon: Icon, label, description }) {
  return (
    <Link
      href={href}
      className="p-4 border border-gray-200 rounded-lg hover:border-emerald-500 hover:bg-emerald-50 transition group"
    >
      <Icon className="w-8 h-8 text-gray-400 group-hover:text-emerald-600 transition mb-3" />
      <h3 className="font-semibold text-gray-900 mb-1">{label}</h3>
      <p className="text-sm text-gray-600">{description}</p>
    </Link>
  );
}
