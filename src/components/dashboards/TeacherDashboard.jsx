/**
 * Teacher Dashboard Component
 * Manage courses, lessons, assignments, and view student progress
 */

'use client';

import { useState, useEffect } from 'react';
import { Plus, BookOpen, Users, CheckCircle, AlertCircle, TrendingUp } from 'lucide-react';
import { getCurrentAuthUser } from '@/lib/supabase-auth';
import { supabase } from '@/lib/supabase-client';

export default function TeacherDashboard() {
  const [user, setUser] = useState(null);
  const [courses, setCourses] = useState([]);
  const [stats, setStats] = useState({
    totalCourses: 0,
    totalStudents: 0,
    totalAssignments: 0,
    pendingGrading: 0,
    averageStudentScore: 0
  });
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

      // Fetch teacher's courses
      const { data: teacherCourses } = await supabase
        .from('courses')
        .select(`
          id,
          title_en,
          title_ar,
          status,
          current_enrollment_count,
          created_at
        `)
        .eq('primary_instructor_id', authUser.id)
        .eq('deleted_at', null);

      setCourses(teacherCourses || []);

      // Fetch statistics
      if (teacherCourses && teacherCourses.length > 0) {
        const courseIds = teacherCourses.map(c => c.id);

        // Get student count
        const { count: studentCount } = await supabase
          .from('enrollments')
          .select('*', { count: 'exact' })
          .in('course_id', courseIds);

        // Get assignments
        const { data: assignments } = await supabase
          .from('assignments')
          .select('id')
          .in('course_id', courseIds)
          .eq('is_active', true);

        // Get pending submissions
        const { count: pendingCount } = await supabase
          .from('submissions')
          .select('*', { count: 'exact' })
          .in('assignment_id', assignments?.map(a => a.id) || [])
          .is('graded_at', null);

        setStats({
          totalCourses: teacherCourses.length,
          totalStudents: studentCount || 0,
          totalAssignments: assignments?.length || 0,
          pendingGrading: pendingCount || 0,
          averageStudentScore: 0
        });
      }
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
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
              Teacher Dashboard
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Manage your courses and track student progress
            </p>
          </div>
          <a href="/lms/courses/new" className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors">
            <Plus size={20} />
            Create Course
          </a>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-6 border-l-4 border-indigo-500">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">My Courses</p>
            <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.totalCourses}</p>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-6 border-l-4 border-emerald-500">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Students</p>
            <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.totalStudents}</p>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-6 border-l-4 border-blue-500">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Assignments</p>
            <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.totalAssignments}</p>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-6 border-l-4 border-orange-500">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Pending Grading</p>
            <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.pendingGrading}</p>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-6 border-l-4 border-purple-500">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Avg. Score</p>
            <p className="text-3xl font-bold text-gray-900 dark:text-white">
              {stats.averageStudentScore.toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Courses List */}
        <div className="bg-white dark:bg-slate-800 rounded-lg shadow overflow-hidden">
          <div className="p-6 border-b border-gray-300 dark:border-slate-700">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <BookOpen size={20} />
              My Courses
            </h2>
          </div>

          {courses.length === 0 ? (
            <div className="p-12 text-center">
              <BookOpen size={48} className="mx-auto text-gray-300 dark:text-gray-700 mb-4" />
              <p className="text-gray-500 dark:text-gray-400 mb-4">You haven't created any courses yet</p>
              <a href="/lms/courses/new" className="inline-block px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors">
                Create Your First Course
              </a>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-slate-900">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300">Course Name</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300">Enrolled</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300">Created</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-300 dark:divide-slate-700">
                  {courses.map((course) => (
                    <tr key={course.id} className="hover:bg-gray-50 dark:hover:bg-slate-900/50">
                      <td className="px-6 py-4">
                        <a href={`/lms/courses/${course.id}`} className="font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400">
                          {course.title_en}
                        </a>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                          course.status === 'published' 
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400'
                            : 'bg-gray-100 text-gray-700 dark:bg-gray-900/20 dark:text-gray-400'
                        }`}>
                          {course.status.charAt(0).toUpperCase() + course.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-600 dark:text-gray-400">
                        {course.current_enrollment_count} students
                      </td>
                      <td className="px-6 py-4 text-gray-600 dark:text-gray-400 text-sm">
                        {new Date(course.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <a href={`/lms/courses/${course.id}/edit`} className="text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 text-sm font-medium">
                            Edit
                          </a>
                          <a href={`/lms/courses/${course.id}/lessons`} className="text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 text-sm font-medium">
                            Lessons
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
