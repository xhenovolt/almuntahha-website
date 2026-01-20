'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ChevronRight, BookOpen, Clock, Trophy, AlertCircle, X } from 'lucide-react';

export default function DashboardClient() {
  const [enrollments, setEnrollments] = useState([]);
  const [lastLesson, setLastLesson] = useState(null);
  const [stats, setStats] = useState({ enrolled: 0, completed: 0, lessons: 0 });
  const [loading, setLoading] = useState(true);
  const [dismissedResume, setDismissedResume] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch enrollments
      const enrollRes = await fetch('/api/learner/enrollments');
      if (!enrollRes.ok) throw new Error('Failed to fetch enrollments');
      const enrollData = await enrollRes.json();

      // Fetch last lesson
      const lastRes = await fetch('/api/learner/last-lesson');
      if (!lastRes.ok) throw new Error('Failed to fetch last lesson');
      const lastData = await lastRes.json();

      setEnrollments(enrollData.data?.items || []);
      setLastLesson(lastData.data);

      // Calculate stats
      const completedCourses = enrollData.data?.items?.filter(
        (e) => e.status === 'completed'
      ).length || 0;
      const totalLessons = enrollData.data?.items?.reduce(
        (sum, e) => sum + (e.completed_lessons || 0),
        0
      ) || 0;

      setStats({
        enrolled: enrollData.data?.items?.length || 0,
        completed: completedCourses,
        lessons: totalLessons
      });
    } catch (err) {
      console.error('Dashboard error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-24 bg-slate-200 dark:bg-slate-700 rounded-lg animate-pulse"
              />
            ))}
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-lg p-8 animate-pulse">
            <div className="h-8 bg-slate-200 dark:bg-slate-700 w-1/3 mb-4 rounded" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-48 bg-slate-200 dark:bg-slate-700 rounded-lg" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="max-w-7xl mx-auto px-4 py-12">
        {/* Welcome Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">
            Welcome to Your Learning Journey
          </h1>
          <p className="text-lg text-slate-600 dark:text-slate-300">
            Continue learning with Al-Muntahha's Islamic education platform
          </p>
        </motion.div>

        {/* Continue Learning Alert */}
        {lastLesson && !dismissedResume && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-8 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/30 dark:to-orange-900/30 border border-amber-200 dark:border-amber-700 rounded-lg p-6"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="font-semibold text-amber-900 dark:text-amber-200 mb-2 flex items-center gap-2">
                  <AlertCircle size={20} />
                  Continue Where You Left Off?
                </h3>
                <p className="text-sm text-amber-800 dark:text-amber-300 mb-4">
                  Last accessed: <span className="font-medium">{lastLesson.title_en}</span>
                  <br />
                  Course: <span className="font-medium">{lastLesson.course_title_en}</span>
                </p>
                <div className="flex gap-3">
                  <Link
                    href={`/courses/${lastLesson.slug}?lessonId=${lastLesson.lesson_id}`}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 dark:bg-amber-700 dark:hover:bg-amber-600 text-white rounded-lg transition-colors"
                  >
                    Continue Learning
                    <ChevronRight size={16} />
                  </Link>
                  <button
                    onClick={() => setDismissedResume(true)}
                    className="px-4 py-2 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-600 transition-colors"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
              <button
                onClick={() => setDismissedResume(true)}
                className="text-amber-600 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/20 p-2 rounded transition-colors"
              >
                <X size={20} />
              </button>
            </div>
          </motion.div>
        )}

        {/* Stats Grid */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12"
        >
          {[
            {
              icon: BookOpen,
              label: 'Courses Enrolled',
              value: stats.enrolled,
              color: 'from-blue-500 to-blue-600'
            },
            {
              icon: Trophy,
              label: 'Completed',
              value: stats.completed,
              color: 'from-green-500 to-green-600'
            },
            {
              icon: Clock,
              label: 'Lessons Completed',
              value: stats.lessons,
              color: 'from-purple-500 to-purple-600'
            }
          ].map((stat, i) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={i}
                whileHover={{ y: -4 }}
                className={`bg-gradient-to-br ${stat.color} rounded-lg p-6 text-white shadow-lg`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm opacity-90 mb-1">{stat.label}</p>
                    <p className="text-3xl font-bold">{stat.value}</p>
                  </div>
                  <Icon size={40} opacity={0.3} />
                </div>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Enrolled Courses Section */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white dark:bg-slate-800 rounded-lg shadow-lg p-8"
        >
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">
            My Courses
          </h2>

          {enrollments.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen size={48} className="mx-auto text-slate-400 mb-4" />
              <p className="text-slate-600 dark:text-slate-400 mb-4">
                You haven't enrolled in any courses yet
              </p>
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-600 text-white rounded-lg transition-colors"
              >
                Explore Courses
                <ChevronRight size={16} />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {enrollments.map((enrollment, i) => (
                <motion.div
                  key={enrollment.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + i * 0.05 }}
                  whileHover={{ y: -4 }}
                  className="bg-slate-50 dark:bg-slate-700 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-600 hover:shadow-lg transition-shadow"
                >
                  {/* Course Image */}
                  {enrollment.featured_image_url && (
                    <div className="aspect-video bg-gradient-to-br from-slate-300 to-slate-400 dark:from-slate-600 dark:to-slate-700 overflow-hidden">
                      <img
                        src={enrollment.featured_image_url}
                        alt={enrollment.title_en}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  {/* Course Info */}
                  <div className="p-4">
                    <h3 className="font-bold text-slate-900 dark:text-white mb-1 line-clamp-2">
                      {enrollment.title_en}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                      {enrollment.instructor_name}
                    </p>

                    {/* Progress Bar */}
                    <div className="mb-4">
                      <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
                        <span>Progress</span>
                        <span>{enrollment.progress_percentage}%</span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-600 rounded-full h-2">
                        <div
                          className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all"
                          style={{ width: `${enrollment.progress_percentage}%` }}
                        />
                      </div>
                    </div>

                    {/* Lesson Stats */}
                    <div className="text-xs text-slate-600 dark:text-slate-400 mb-4">
                      {enrollment.completed_lessons}/{enrollment.total_lessons} lessons completed
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2">
                      <Link
                        href={`/courses/${enrollment.slug}`}
                        className="flex-1 text-center px-3 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-600 text-white text-sm rounded-lg transition-colors"
                      >
                        Continue
                      </Link>
                      <Link
                        href={`/courses/${enrollment.slug}/progress`}
                        className="flex-1 text-center px-3 py-2 bg-slate-200 dark:bg-slate-600 text-slate-900 dark:text-white text-sm rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500 transition-colors"
                      >
                        Progress
                      </Link>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {enrollments.length > 0 && (
            <div className="mt-8 text-center">
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 px-6 py-3 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-900 dark:text-white rounded-lg transition-colors font-medium"
              >
                Explore More Courses
                <ChevronRight size={18} />
              </Link>
            </div>
          )}
        </motion.div>

        {/* Error Message */}
        {error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-8 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg p-4 text-red-700 dark:text-red-300"
          >
            <p className="font-medium mb-1">Error loading dashboard</p>
            <p className="text-sm">{error}</p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
