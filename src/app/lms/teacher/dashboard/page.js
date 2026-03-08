/**
 * Teacher Dashboard
 * Course management, student progress, and assignment grading
 */

'use client';

import { useState, useEffect } from 'react';
import { 
  BookOpen, Users, FileText, TrendingUp, 
  AlertCircle, Plus, Eye, Edit, CheckCircle 
} from 'lucide-react';
import { getCurrentAuthUser } from '@/lib/supabase-auth';
import { supabase } from '@/lib/supabase-client';
import Link from 'next/link';

export default function TeacherDashboard() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    myCourses: 0,
    totalStudents: 0,
    pendingSubmissions: 0,
    activeEnrollments: 0
  });
  const [myCourses, setMyCourses] = useState([]);
  const [pendingSubmissions, setPendingSubmissions] = useState([]);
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

      // Check if teacher/instructor
      if (!['teacher', 'instructor', 'admin', 'super_admin'].includes(authUser.role)) {
        window.location.href = '/lms/learner/dashboard';
        return;
      }

      setUser(authUser);
      await loadDashboardData(authUser);
    } catch (err) {
      console.error('Auth/load error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadDashboardData = async (authUser) => {
    try {
      // Get my courses
      const { data: courses, error: coursesError } = await supabase
        .from('courses')
        .select(`
          id,
          title,
          description,
          status,
          thumbnail_url,
          created_at,
          enrollments (count)
        `)
        .eq('instructor_id', authUser.id)
        .order('created_at', { ascending: false });

      if (coursesError) throw coursesError;

      setMyCourses(courses || []);

      // Get total students across my courses
      const courseIds = courses?.map(c => c.id) || [];
      
      let totalStudents = 0;
      let activeEnrollments = 0;

      if (courseIds.length > 0) {
        const { data: enrollmentsData } = await supabase
          .from('enrollments')
          .select('user_id, status')
          .in('course_id', courseIds);

        totalStudents = new Set(enrollmentsData?.map(e => e.user_id) || []).size;
        activeEnrollments = enrollmentsData?.filter(e => e.status === 'active').length || 0;
      }

      // Get pending submissions for my courses
      let pendingCount = 0;
      let submissions = [];

      if (courseIds.length > 0) {
        // First get assignments for my courses
        const { data: assignments } = await supabase
          .from('assignments')
          .select('id, title, course_id')
          .in('course_id', courseIds);

        const assignmentIds = assignments?.map(a => a.id) || [];

        if (assignmentIds.length > 0) {
          const { data: submissionsData } = await supabase
            .from('submissions')
            .select(`
              id,
              assignment_id,
              user_id,
              submitted_at,
              status,
              assignments (title, course_id),
              users (full_name, email)
            `)
            .in('assignment_id', assignmentIds)
            .eq('status', 'submitted')
            .order('submitted_at', { ascending: false })
            .limit(10);

          pendingCount = submissionsData?.length || 0;
          submissions = submissionsData || [];
        }
      }

      setPendingSubmissions(submissions);

      setStats({
        myCourses: courses?.length || 0,
        totalStudents,
        pendingSubmissions: pendingCount,
        activeEnrollments
      });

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
              <h1 className="text-3xl font-bold text-gray-900">Teacher Dashboard</h1>
              <p className="text-gray-600 mt-1">Manage your courses and students</p>
            </div>
            <Link
              href="/lms/courses/create"
              className="bg-emerald-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-emerald-700 transition"
            >
              <Plus className="w-5 h-5" />
              New Course
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            icon={BookOpen}
            label="My Courses"
            value={stats.myCourses}
            color="emerald"
          />
          <StatCard
            icon={Users}
            label="Total Students"
            value={stats.totalStudents}
            color="blue"
          />
          <StatCard
            icon={CheckCircle}
            label="Active Enrollments"
            value={stats.activeEnrollments}
            color="green"
          />
          <StatCard
            icon={FileText}
            label="Pending Grading"
            value={stats.pendingSubmissions}
            color="orange"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* My Courses */}
          <div className="lg:col-span-2 bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">My Courses</h2>
              <Link href="/lms/courses" className="text-emerald-600 text-sm hover:underline">
                View All
              </Link>
            </div>
            <div className="space-y-4">
              {myCourses.length === 0 ? (
                <div className="text-center py-12">
                  <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No courses yet</p>
                  <Link
                    href="/lms/courses/create"
                    className="inline-block mt-4 text-emerald-600 hover:underline"
                  >
                    Create your first course
                  </Link>
                </div>
              ) : (
                myCourses.map(course => (
                  <div key={course.id} className="border border-gray-200 rounded-lg p-4 hover:border-emerald-500 transition">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 mb-1">{course.title}</h3>
                        <p className="text-sm text-gray-600 line-clamp-2">{course.description}</p>
                      </div>
                      <span className={`px-2 py-1 text-xs rounded-full whitespace-nowrap ml-3 ${
                        course.status === 'published' 
                          ? 'bg-green-100 text-green-800'
                          : course.status === 'draft'
                          ? 'bg-gray-100 text-gray-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {course.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-3 pt-3 border-t">
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <span className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          {course.enrollments?.[0]?.count || 0} students
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <Link
                          href={`/lms/courses/${course.id}`}
                          className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition flex items-center gap-1"
                        >
                          <Eye className="w-4 h-4" />
                          View
                        </Link>
                        <Link
                          href={`/lms/courses/${course.id}/edit`}
                          className="px-3 py-1 text-sm bg-emerald-100 text-emerald-700 rounded hover:bg-emerald-200 transition flex items-center gap-1"
                        >
                          <Edit className="w-4 h-4" />
                          Edit
                        </Link>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Pending Submissions */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-semibold mb-4">Pending Submissions</h2>
            <div className="space-y-3">
              {pendingSubmissions.length === 0 ? (
                <div className="text-center py-8">
                  <CheckCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 text-sm">All caught up!</p>
                </div>
              ) : (
                pendingSubmissions.map(submission => (
                  <div key={submission.id} className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                    <p className="font-medium text-gray-900 text-sm mb-1">
                      {submission.assignments?.title}
                    </p>
                    <p className="text-xs text-gray-600 mb-2">
                      By: {submission.users?.full_name || submission.users?.email}
                    </p>
                    <p className="text-xs text-gray-500 mb-2">
                      {new Date(submission.submitted_at).toLocaleDateString()}
                    </p>
                    <Link
                      href={`/lms/submissions/${submission.id}/grade`}
                      className="text-xs text-emerald-600 hover:underline"
                    >
                      Grade Submission →
                    </Link>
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
    emerald: 'bg-emerald-100 text-emerald-600',
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    orange: 'bg-orange-100 text-orange-600'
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
