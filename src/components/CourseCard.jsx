'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { BookOpen, Clock, Award, Star, LogIn } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCurrentSession } from '@/lib/multi-user-session';

export default function CourseCard({ course, index = 0, viewMode = 'grid' }) {
  const minPrice = course.min_price || 0;
  const isPaid = course.is_paid || false;
  const rating = course.rating || 0;
  const totalRatings = course.total_ratings || 0;
  const estimatedHours = course.estimated_hours || 0;
  const { session } = useCurrentSession();
  const router = useRouter();

  const handleCourseAccess = (e) => {
    e.preventDefault();
    if (!session) {
      // Redirect to LMS login with redirect parameter
      router.push(`/lms/auth/login?redirect=${encodeURIComponent(`/courses/${course.slug}`)}`);
    } else {
      // Navigate to course
      router.push(`/courses/${course.slug}`);
    }
  };

  if (viewMode === 'list') {
    return (
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: index * 0.05 }}
        whileHover={{ x: 4 }}
        className="bg-white dark:bg-slate-800 rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-all border border-slate-200 dark:border-slate-700"
      >
        <div className="flex gap-4 p-4">
          {/* Image */}
          <div className="flex-shrink-0 w-40 h-24 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg overflow-hidden cursor-pointer" onClick={handleCourseAccess}>
            {course.featured_image_url ? (
              <img
                src={course.featured_image_url}
                alt={course.title_en}
                className="w-full h-full object-cover hover:scale-105 transition-transform"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-300 to-slate-400 dark:from-slate-700 dark:to-slate-800">
                <BookOpen className="text-white" size={32} />
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 flex justify-between items-start">
            <div className="flex-1 cursor-pointer" onClick={handleCourseAccess}>
              <h3 className="font-bold text-slate-900 dark:text-white mb-1 line-clamp-1 hover:text-blue-600 dark:hover:text-blue-400">
                {course.title_en}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                by <span className="font-medium">{course.instructor_name}</span>
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-1 mb-2">
                {course.short_description_en}
              </p>

              {/* Meta Info */}
              <div className="flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-400">
                {estimatedHours > 0 && (
                  <div className="flex items-center gap-1">
                    <Clock size={14} />
                    {estimatedHours}h
                  </div>
                )}
                <div className="flex items-center gap-1 capitalize">
                  <Award size={14} />
                  {course.difficulty_level || 'All Levels'}
                </div>
                {rating > 0 && (
                  <div className="flex items-center gap-1">
                    <Star size={14} className="text-yellow-500 fill-yellow-500" />
                    {rating.toFixed(1)} ({totalRatings})
                  </div>
                )}
              </div>
            </div>

            {/* Right Side - Price & CTA */}
            <div className="text-right ml-4">
              {isPaid ? (
                <div className="mb-3">
                  <p className="text-sm text-slate-600 dark:text-slate-400">From</p>
                  <p className="text-2xl font-bold text-amber-600 dark:text-amber-500">
                    ${minPrice.toFixed(2)}
                  </p>
                </div>
              ) : (
                <div className="mb-3">
                  <p className="text-xl font-bold text-green-600 dark:text-green-500">Free</p>
                </div>
              )}
              <button
                onClick={handleCourseAccess}
                className={`px-4 py-2 rounded-lg transition-colors text-white text-sm font-medium flex items-center gap-2 ${
                  session
                    ? 'bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-600'
                    : 'bg-amber-500 hover:bg-amber-600 dark:bg-amber-600 dark:hover:bg-amber-700'
                }`}
              >
                {!session && <LogIn size={16} />}
                {session ? 'Enroll' : 'Sign In to Enroll'}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  // Grid view
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      whileHover={{ y: -8 }}
      className="h-full"
    >
      <div className="bg-white dark:bg-slate-800 rounded-lg overflow-hidden shadow-md hover:shadow-xl transition-all h-full flex flex-col relative group">
        {/* Image Container */}
        <div
          className="relative h-40 w-full bg-gradient-to-br from-slate-300 to-slate-400 dark:from-slate-700 dark:to-slate-800 overflow-hidden cursor-pointer"
          onClick={handleCourseAccess}
        >
          {course.featured_image_url ? (
            <img
              src={course.featured_image_url}
              alt={course.title_en}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center">
              <BookOpen className="text-white" size={40} />
            </div>
          )}

          {/* Badges */}
          <div className="absolute top-3 right-3 flex gap-2">
            {course.metadata?.featured && (
              <div className="bg-yellow-500 text-white px-2 py-1 rounded text-xs font-semibold">
                Featured
              </div>
            )}
            {course.metadata?.trending && (
              <div className="bg-red-500 text-white px-2 py-1 rounded text-xs font-semibold">
                Trending
              </div>
            )}
          </div>

          {/* Price Badge */}
          {isPaid && (
            <div className="absolute bottom-3 left-3 bg-amber-600 text-white px-3 py-1 rounded-full text-sm font-bold">
              ${minPrice.toFixed(2)}
            </div>
          )}
          {!isPaid && (
            <div className="absolute bottom-3 left-3 bg-green-600 text-white px-3 py-1 rounded-full text-sm font-bold">
              Free
            </div>
          )}

          {/* Sign In Overlay (shown when not authenticated) */}
          {!session && (
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
              <div className="text-center">
                <LogIn className="text-white mb-2 mx-auto" size={32} />
                <p className="text-white font-semibold text-sm">Sign In to Continue</p>
              </div>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-4 flex-1 flex flex-col" onClick={handleCourseAccess}>
          {/* Level Badge */}
          <span className="inline-flex w-fit text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wide mb-2 px-2 py-1 bg-blue-100 dark:bg-blue-900/30 rounded">
            {course.difficulty_level || 'All Levels'}
          </span>

          {/* Title */}
          <h3 className="font-bold text-slate-900 dark:text-white mb-1 line-clamp-2 flex-grow hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer">
            {course.title_en}
          </h3>

          {/* Instructor */}
          <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">
            by <span className="font-medium">{course.instructor_name}</span>
          </p>

          {/* Stats */}
          <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400 mb-3 pb-3 border-b border-slate-200 dark:border-slate-700">
            {estimatedHours > 0 && (
              <div className="flex items-center gap-1">
                <Clock size={14} />
                {estimatedHours}h
              </div>
            )}
            {rating > 0 && (
              <div className="flex items-center gap-1">
                <Star size={14} className="text-yellow-500 fill-yellow-500" />
                {rating.toFixed(1)} ({totalRatings})
              </div>
            )}
            <div className="flex items-center gap-1">
              <BookOpen size={14} />
              {course.current_enrollment_count} students
            </div>
          </div>

          {/* Short Description */}
          <p className="text-xs text-slate-600 dark:text-slate-400 mb-4 line-clamp-2 flex-grow">
            {course.short_description_en}
          </p>
        </div>

        {/* CTA Button */}
        <div className="p-4 pt-0">
          <motion.button
            onClick={handleCourseAccess}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`w-full py-2 rounded-lg font-semibold transition-all text-sm flex items-center justify-center gap-2 ${
              session
                ? 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white'
                : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white'
            }`}
          >
            {!session && <LogIn size={16} />}
            {session ? (isPaid ? 'View & Enroll' : 'Enroll Now') : 'Sign In to Enroll'}
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}
