/**
 * Learner Dashboard Page
 * Shows enrolled courses, resume learning, and progress tracking
 */

'use client';

import { useState, useEffect } from 'react';
import { BookOpen, TrendingUp, Clock, Award, AlertCircle, Play } from 'lucide-react';
import { getCurrentAuthUser } from '@/lib/supabase-auth';
import { supabase } from '@/lib/supabase-client';

export default function LearnerDashboard() {
  const [user, setUser] = useState(null);
  const [enrollments, setEnrollments] = useState([]);
  const [progress, setProgress] = useState([]);
  const [stats, setStats] = useState({
    enrolledCourses: 0,
    completedCourses: 0,
    inProgressCourses: 0,
    overallProgress: 0,
    studyHours: 0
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

      // Fetch learner's enrollments
      const { data: myEnrollments } = await supabase
        .from('enrollments')
        .select(`
          id,
          course_id,
          status,
          progress_percentage,
          enrolled_at,
          completed_at,
          courses(id, title_en, title_ar, featured_image_url, estimated_hours)
        `)
        .eq('user_id', authUser.id)
        .order('enrolled_at', { ascending: false });

      setEnrollments(myEnrollments || []);

      // Calculate stats
      const stats = {
        enrolledCourses: myEnrollments?.length || 0,
        completedCourses: myEnrollments?.filter(e => e.status === 'completed').length || 0,
        inProgressCourses: myEnrollments?.filter(e => e.status === 'enrolled').length || 0,
        overallProgress: myEnrollments ? Math.round(
          myEnrollments.reduce((sum, e) => sum + (e.progress_percentage || 0), 0) / myEnrollments.length
        ) : 0,
        studyHours: Math.round((myEnrollments?.reduce((sum, e) => sum + (e.courses?.estimated_hours || 0), 0) || 0) * 0.5)
      };

      setStats(stats);

      // Fetch course progress
      if (myEnrollments && myEnrollments.length > 0) {
        const courseIds = myEnrollments.map(e => e.course_id);
        const { data: courseProgress } = await supabase
          .from('course_progress')
          .select('*')
          .eq('learner_id', authUser.id)
          .in('course_id', courseIds);

        setProgress(courseProgress || []);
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
          <p className="text-gray-600">Loading your courses...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            Welcome back! 👋
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Continue your Islamic learning journey
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-3 mb-8">
            <AlertCircle className="text-red-600 dark:text-red-400" size={20} />
            <p className="text-red-600 dark:text-red-400">{error}</p>
          </div>
        )}

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-6 border-l-4 border-indigo-500">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Enrolled</p>
            <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.enrolledCourses}</p>
            <p className="text-xs text-gray-500 mt-2">Courses</p>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-6 border-l-4 border-emerald-500">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Completed</p>
            <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.completedCourses}</p>
            <p className="text-xs text-gray-500 mt-2">Finished</p>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-6 border-l-4 border-blue-500">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Progress</p>
            <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.overallProgress}%</p>
            <p className="text-xs text-gray-500 mt-2">Average</p>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-6 border-l-4 border-orange-500">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">In Progress</p>
            <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.inProgressCourses}</p>
            <p className="text-xs text-gray-500 mt-2">Courses</p>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-6 border-l-4 border-purple-500">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Study Time</p>
            <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.studyHours}h</p>
            <p className="text-xs text-gray-500 mt-2">Estimated</p>
          </div>
        </div>

        {/* Enrolled Courses */}
        {enrollments.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-12 text-center">
            <BookOpen size={48} className="mx-auto text-gray-300 dark:text-gray-700 mb-4" />
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
              No courses yet
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Start your learning journey by exploring available courses
            </p>
            <a href="/lms/courses" className="inline-block px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors">
              Browse Courses →
            </a>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow overflow-hidden">
            <div className="p-6 border-b border-gray-300 dark:border-slate-700">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <BookOpen size={20} />
                My Courses
              </h2>
            </div>

            <div className="divide-y divide-gray-300 dark:divide-slate-700">
              {enrollments.map((enrollment) => {
                const courseProgress = progress.find(p => p.course_id === enrollment.course_id);
                return (
                  <div key={enrollment.id} className="p-6 hover:bg-gray-50 dark:hover:bg-slate-900/50 transition-colors">
                    <div className="flex items-start justif-between gap-6">
                      {/* Course Info */}
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                          {enrollment.courses?.title_en}
                        </h3>

                        {/* Progress Bar */}
                        <div className="max-w-sm mb-4">
                          <div className="flex justify-between mb-2">
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                              Progress
                            </span>
                            <span className="text-sm font-bold text-gray-900 dark:text-white">
                              {enrollment.progress_percentage || 0}%
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                            <div 
                              className="bg-indigo-600 h-2 rounded-full transition-all"
                              style={{ width: `${enrollment.progress_percentage || 0}%` }}
                            ></div>
                          </div>
                        </div>

                        {/* Course Details */}
                        <div className="flex gap-4 text-sm text-gray-600 dark:text-gray-400">
                          {courseProgress && (
                            <>
                              <span className="flex items-center gap-1">
                                <TrendingUp size={16} />
                                {courseProgress.completed_lessons}/{courseProgress.total_lessons} lessons
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock size={16} />
                                {courseProgress.time_spent_minutes} min
                              </span>
                            </>
                          )}
                          {enrollment.status === 'completed' && (
                            <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                              <Award size={16} />
                              Completed
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Continue Button */}
                      <div>
                        <a 
                          href={`/lms/courses/${enrollment.course_id}`}
                          className="inline-flex items-center gap-2 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors whitespace-nowrap"
                        >
                          <Play size={16} />
                          Continue
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
