/**
 * Superadmin Dashboard Component
 * Overview of all courses, teachers, learners, and system statistics
 */

'use client';

import { useState, useEffect } from 'react';
import { Users, BookOpen, TrendingUp, Settings, BarChart3, AlertCircle } from 'lucide-react';
import { getCurrentAuthUser } from '@/lib/supabase-auth';
import { supabase } from '@/lib/supabase-client';

export default function SuperadminDashboard() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalTeachers: 0,
    totalLearners: 0,
    totalCourses: 0,
    publishedCourses: 0,
    totalEnrollments: 0,
    avgCourseCompletion: 0
  });
  const [users, setUsers] = useState([]);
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

      setUser(authUser);

      // Fetch user stats
      const { data: allUsers } = await supabase
        .from('users')
        .select('id, role, email, first_name, last_name, created_at');

      const teachers = allUsers?.filter(u => u.role === 'instructor').length || 0;
      const learners = allUsers?.filter(u => u.role === 'learner').length || 0;

      // Fetch course stats
      const { data: courses } = await supabase
        .from('courses')
        .select('id, status, deleted_at');

      const publishedCourses = courses?.filter(c => c.status === 'published' && !c.deleted_at).length || 0;

      // Fetch enrollment stats
      const { data: enrollments } = await supabase
        .from('enrollments')
        .select('id');

      setStats({
        totalUsers: allUsers?.length || 0,
        totalTeachers: teachers,
        totalLearners: learners,
        totalCourses: courses?.filter(c => !c.deleted_at).length || 0,
        publishedCourses,
        totalEnrollments: enrollments?.length || 0,
        avgCourseCompletion: 0 // Will calculate from course_progress
      });

      setUsers(allUsers || []);
    } catch (err) {
      console.error('Error loading dashboard:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 max-w-6xl mx-auto">
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
          <AlertCircle className="text-red-600" size={20} />
          <p className="text-red-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            Superadmin Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            System overview and management center
          </p>
        </div>

        {/* Statistics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {/* Total Users */}
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-6 border-l-4 border-indigo-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Users</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {stats.totalUsers}
                </p>
              </div>
              <Users className="text-indigo-500" size={32} />
            </div>
          </div>

          {/* Teachers */}
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-6 border-l-4 border-emerald-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Teachers</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {stats.totalTeachers}
                </p>
              </div>
              <BookOpen className="text-emerald-500" size={32} />
            </div>
          </div>

          {/* Learners */}
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-6 border-l-4 border-blue-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Learners</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {stats.totalLearners}
                </p>
              </div>
              <TrendingUp className="text-blue-500" size={32} />
            </div>
          </div>

          {/* Courses */}
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-6 border-l-4 border-purple-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Courses</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {stats.totalCourses}
                </p>
                <p className="text-xs text-gray-500 mt-1">{stats.publishedCourses} published</p>
              </div>
              <BarChart3 className="text-purple-500" size={32} />
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Quick Actions */}
          <div className="lg:col-span-1 bg-white dark:bg-slate-800 rounded-lg shadow p-6">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Settings size={20} />
              Quick Actions
            </h2>
            <div className="space-y-3">
              <a href="/cms/admin/users" className="block w-full p-3 bg-indigo-50 dark:bg-indigo-900/20 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 rounded-lg text-indigo-700 dark:text-indigo-300 font-medium transition-colors">
                👥 Manage Users
              </a>
              <a href="/cms/admin/courses" className="block w-full p-3 bg-emerald-50 dark:bg-emerald-900/20 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 rounded-lg text-emerald-700 dark:text-emerald-300 font-medium transition-colors">
                📚 Manage Courses
              </a>
              <a href="/cms/admin/settings" className="block w-full p-3 bg-purple-50 dark:bg-purple-900/20 hover:bg-purple-100 dark:hover:bg-purple-900/40 rounded-lg text-purple-700 dark:text-purple-300 font-medium transition-colors">
                ⚙️ System Settings
              </a>
              <a href="/cms/admin/analytics" className="block w-full p-3 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 rounded-lg text-blue-700 dark:text-blue-300 font-medium transition-colors">
                📊 View Analytics
              </a>
            </div>
          </div>

          {/* Recent Statistics */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-lg shadow p-6">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
              System Health
            </h2>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Course Adoption Rate</span>
                  <span className="text-sm font-bold text-gray-900 dark:text-white">
                    {stats.totalCourses > 0 ? Math.round((stats.totalEnrollments / stats.totalCourses) * 100) : 0}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div 
                    className="bg-indigo-600 h-2 rounded-full transition-all"
                    style={{ width: `${Math.min(100, (stats.totalEnrollments / stats.totalCourses / 10) * 100)}%` }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Teacher Coverage</span>
                  <span className="text-sm font-bold text-gray-900 dark:text-white">
                    {stats.totalUsers > 0 ? Math.round((stats.totalTeachers / stats.totalUsers) * 100) : 0}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div 
                    className="bg-emerald-600 h-2 rounded-full transition-all"
                    style={{ width: `${(stats.totalTeachers / stats.totalUsers) * 100}%` }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Learner Engagement</span>
                  <span className="text-sm font-bold text-gray-900 dark:text-white">
                    {stats.totalUsers > 0 ? Math.round((stats.totalEnrollments / stats.totalLearners) * 100) : 0}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all"
                    style={{ width: `${Math.min(100, (stats.totalEnrollments / (stats.totalLearners || 1)) * 100)}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Role Management Quick Link */}
        <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-6">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Users size={20} />
            Role Management
          </h2>
          <a href="/cms/admin/role-management" className="inline-flex items-center gap-2 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors">
            Manage User Roles →
          </a>
        </div>
      </div>
    </div>
  );
}
