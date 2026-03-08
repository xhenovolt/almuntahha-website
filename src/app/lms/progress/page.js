/**
 * Progress & Analytics Page
 * View learning progress and statistics
 */

'use client';

import { useState, useEffect } from 'react';
import { 
  TrendingUp, Award, Clock, BookOpen, Target, 
  AlertCircle, CheckCircle, BarChart3 
} from 'lucide-react';
import { getCurrentAuthUser } from '@/lib/supabase-auth';
import { supabase } from '@/lib/supabase-client';
import Link from 'next/link';

export default function ProgressPage() {
  const [user, setUser] = useState(null);
  const [enrollments, setEnrollments] = useState([]);
  const [completedLessons, setCompletedLessons] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [stats, setStats] = useState({
    totalCourses: 0,
    completedCourses: 0,
    inProgress: 0,
    completedLessons: 0,
    totalLessons: 0,
    completionRate: 0,
    totalAssignments: 0,
    submittedAssignments: 0,
    averageGrade: 0
  });

  useEffect(() => {
    checkAuthAndLoadProgress();
  }, []);

  const checkAuthAndLoadProgress = async () => {
    try {
      const authUser = await getCurrentAuthUser();
      
      if (!authUser) {
        window.location.href = '/lms/auth/login';
        return;
      }

      setUser(authUser);
      await loadProgressData(authUser);
    } catch (err) {
      console.error('Auth/load error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadProgressData = async (authUser) => {
    try {
      // Load enrollments
      const { data: enrollmentsData } = await supabase
        .from('enrollments')
        .select(`
          *,
          courses (id, title, estimated_hours)
        `)
        .eq('user_id', authUser.id)
        .order('enrolled_at', { ascending: false });

      setEnrollments(enrollmentsData || []);

      const courseIds = enrollmentsData?.map(e => e.course_id) || [];

      // Load lesson progress
      let completedLessonsData = [];
      let totalLessonsCount = 0;

      if (courseIds.length > 0) {
        const { data: lessonsData } = await supabase
          .from('lesson_progress')
          .select('*')
          .eq('user_id', authUser.id)
          .eq('completed', true);

        completedLessonsData = lessonsData || [];
        setCompletedLessons(completedLessonsData);

        // Get total lessons in enrolled courses
        const { data: allLessons } = await supabase
          .from('lessons')
          .select('id')
          .in('course_id', courseIds);

        totalLessonsCount = allLessons?.length || 0;
      }

      // Load submissions
      const { data: submissionsData } = await supabase
        .from('submissions')
        .select('*')
        .eq('user_id', authUser.id);

      setSubmissions(submissionsData || []);

      // Get total assignments for enrolled courses
      let totalAssignmentsCount = 0;
      if (courseIds.length > 0) {
        const { data: assignments } = await supabase
          .from('assignments')
          .select('id')
          .in('course_id', courseIds);

        totalAssignmentsCount = assignments?.length || 0;
      }

      // Calculate stats
      const completedCoursesCount = enrollmentsData?.filter(e => e.status === 'completed').length || 0;
      const inProgressCount = enrollmentsData?.filter(e => e.status === 'active').length || 0;
      const completionRate = totalLessonsCount > 0 
        ? (completedLessonsData.length / totalLessonsCount * 100).toFixed(1)
        : 0;

      // Calculate average grade
      const gradedSubmissions = submissionsData?.filter(s => s.status === 'graded' && s.points_earned !== null) || [];
      const averageGrade = gradedSubmissions.length > 0
        ? (gradedSubmissions.reduce((sum, s) => sum + (s.points_earned || 0), 0) / gradedSubmissions.length).toFixed(1)
        : 0;

      setStats({
        totalCourses: enrollmentsData?.length || 0,
        completedCourses: completedCoursesCount,
        inProgress: inProgressCount,
        completedLessons: completedLessonsData.length,
        totalLessons: totalLessonsCount,
        completionRate: parseFloat(completionRate),
        totalAssignments: totalAssignmentsCount,
        submittedAssignments: submissionsData?.length || 0,
        averageGrade: parseFloat(averageGrade)
      });

    } catch (err) {
      console.error('Error loading progress:', err);
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading progress...</p>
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
              <h3 className="font-semibold">Error Loading Progress</h3>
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
      <div className="bg-gradient-to-br from-emerald-600 to-emerald-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h1 className="text-4xl font-bold mb-2">My Progress</h1>
          <p className="text-emerald-100 text-lg">Track your learning journey</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            icon={BookOpen}
            label="Enrolled Courses"
            value={stats.totalCourses}
            color="blue"
          />
          <StatCard
            icon={CheckCircle}
            label="Completed Courses"
            value={stats.completedCourses}
            color="green"
          />
          <StatCard
            icon={TrendingUp}
            label="Completion Rate"
            value={`${stats.completionRate}%`}
            color="emerald"
          />
          <StatCard
            icon={Award}
            label="Average Grade"
            value={stats.averageGrade}
            color="purple"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Course Progress */}
          <div className="lg:col-span-2 bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-600" />
              Course Progress
            </h2>

            <div className="space-y-4">
              {enrollments.length === 0 ? (
                <div className="text-center py-8">
                  <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No courses enrolled yet</p>
                  <Link
                    href="/courses"
                    className="inline-block mt-4 text-emerald-600 hover:underline"
                  >
                    Browse Courses
                  </Link>
                </div>
              ) : (
                enrollments.map(enrollment => (
                  <div key={enrollment.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 mb-1">
                          {enrollment.courses.title}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {enrollment.courses.estimated_hours} hours
                        </p>
                      </div>
                      <span className={`px-3 py-1 text-xs rounded-full ${
                        enrollment.status === 'completed'
                          ? 'bg-green-100 text-green-800'
                          : enrollment.status === 'active'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {enrollment.status}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="mb-2">
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600">Progress</span>
                        <span className="font-semibold">
                          {enrollment.progress_percentage || 0}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full transition-all ${
                            enrollment.status === 'completed'
                              ? 'bg-green-600'
                              : 'bg-emerald-600'
                          }`}
                          style={{ width: `${enrollment.progress_percentage || 0}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-sm text-gray-600">
                      <span>
                        Enrolled: {new Date(enrollment.enrolled_at).toLocaleDateString()}
                      </span>
                      <Link
                        href={`/lms/courses/${enrollment.course_id}`}
                        className="text-emerald-600 hover:underline"
                      >
                        Continue →
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Sidebar Stats */}
          <div className="space-y-6">
            {/* Lessons Stats */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="font-semibold mb-4">Lessons</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 text-sm">Completed</span>
                  <span className="font-bold text-lg">{stats.completedLessons}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 text-sm">Total</span>
                  <span className="font-bold text-lg">{stats.totalLessons}</span>
                </div>
                <div className="pt-3 border-t">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full"
                      style={{ 
                        width: `${stats.totalLessons > 0 
                          ? (stats.completedLessons / stats.totalLessons * 100) 
                          : 0}%` 
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Assignments Stats */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="font-semibold mb-4">Assignments</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 text-sm">Submitted</span>
                  <span className="font-bold text-lg">{stats.submittedAssignments}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 text-sm">Total</span>
                  <span className="font-bold text-lg">{stats.totalAssignments}</span>
                </div>
                <div className="flex justify-between items-center pt-3 border-t">
                  <span className="text-gray-600 text-sm">Avg. Grade</span>
                  <span className="font-bold text-lg text-purple-600">{stats.averageGrade}</span>
                </div>
              </div>
            </div>

            {/* Achievements (Placeholder) */}
            <div className="bg-gradient-to-br from-purple-500 to-purple-700 text-white rounded-lg p-6">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Award className="w-5 h-5" />
                Achievements
              </h3>
              <p className="text-sm text-purple-100 mb-4">
                Complete courses to earn badges and certificates
              </p>
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-white/20 rounded-lg p-3 text-center">
                  <div className="text-2xl mb-1">🎯</div>
                  <p className="text-xs">First Course</p>
                </div>
                <div className="bg-white/20 rounded-lg p-3 text-center">
                  <div className="text-2xl mb-1">📚</div>
                  <p className="text-xs">Bookworm</p>
                </div>
                <div className="bg-white/20 rounded-lg p-3 text-center">
                  <div className="text-2xl mb-1">⭐</div>
                  <p className="text-xs">Star Student</p>
                </div>
              </div>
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
    green: 'bg-green-100 text-green-600',
    emerald: 'bg-emerald-100 text-emerald-600',
    purple: 'bg-purple-100 text-purple-600'
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className={`w-12 h-12 rounded-lg ${colorClasses[color]} flex items-center justify-center mb-3`}>
        <Icon className="w-6 h-6" />
      </div>
      <p className="text-gray-600 text-sm">{label}</p>
      <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
    </div>
  );
}
