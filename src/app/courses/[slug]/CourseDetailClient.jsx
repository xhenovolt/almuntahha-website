'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { BookOpen, Clock, Award, Users, Download, ChevronDown, ChevronUp, Star, Check } from 'lucide-react';
import EnrollmentModal from '@/components/EnrollmentModal';

export default function CourseDetailClient({ course }) {
  const router = useRouter();
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [checkingEnrollment, setCheckingEnrollment] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [expandedModules, setExpandedModules] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkEnrollmentStatus();
  }, []);

  const checkEnrollmentStatus = async () => {
    try {
      const res = await fetch(`/api/enrollments/check/${course.id}`);
      if (res.ok) {
        const data = await res.json();
        setIsEnrolled(data.data?.isEnrolled || false);
      }
    } catch (error) {
      console.error('Error checking enrollment:', error);
    } finally {
      setCheckingEnrollment(false);
      setLoading(false);
    }
  };

  const learningOutcomes = course.metadata?.learningOutcomes || [
    'Understand core concepts and principles',
    'Apply knowledge to practical scenarios',
    'Deepen your Islamic knowledge',
    'Connect with a supportive community',
    'Access lifetime course materials'
  ];

  const toggleModule = (moduleId) => {
    setExpandedModules(prev => ({
      ...prev,
      [moduleId]: !prev[moduleId]
    }));
  };

  const handleEnrollSuccess = () => {
    setIsEnrolled(true);
    setShowModal(false);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950">
      {/* Hero Section */}
      <div className="relative h-96 bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 dark:from-slate-950 dark:via-blue-950 dark:to-slate-950 overflow-hidden">
        {course.cover_image_url && (
          <img
            src={course.cover_image_url}
            alt={course.title_en}
            className="absolute inset-0 w-full h-full object-cover opacity-40"
          />
        )}

        <div className="relative max-w-7xl mx-auto px-4 h-full flex flex-col justify-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            {course.metadata?.featured && (
              <div className="inline-flex items-center gap-2 mb-4 bg-yellow-500/20 text-yellow-300 px-3 py-1 rounded-full text-sm font-semibold">
                <Star size={16} className="fill-yellow-400" />
                Featured Course
              </div>
            )}

            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 max-w-3xl">
              {course.title_en}
            </h1>

            {course.title_ar && (
              <h2 className="text-2xl text-amber-200 mb-4">
                {course.title_ar}
              </h2>
            )}

            <p className="text-xl text-slate-200 max-w-2xl mb-6">
              {course.short_description_en}
            </p>

            <div className="flex flex-wrap gap-6 text-slate-300">
              <div className="flex items-center gap-2">
                <Users size={20} />
                <span>{course.current_enrollment_count} students enrolled</span>
              </div>
              <div className="flex items-center gap-2">
                {course.rating > 0 && (
                  <>
                    <Star size={20} className="fill-yellow-400 text-yellow-400" />
                    <span>{course.rating.toFixed(1)} ({course.total_ratings} reviews)</span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Clock size={20} />
                <span>{course.estimated_hours}h total</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Main Content */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-2"
          >
            {/* Overview Section */}
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">Overview</h2>
              <p className="text-slate-600 dark:text-slate-300 text-lg leading-relaxed whitespace-pre-line">
                {course.description_en}
              </p>
            </div>

            {/* Learning Outcomes Section */}
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">What You'll Learn</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {learningOutcomes.map((outcome, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex gap-3 items-start"
                  >
                    <Check className="text-green-600 dark:text-green-400 flex-shrink-0 mt-1" size={20} />
                    <span className="text-slate-700 dark:text-slate-300">{outcome}</span>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Instructor Section */}
            {course.instructor_name && (
              <div className="mb-12 bg-slate-50 dark:bg-slate-800 rounded-lg p-8">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">About the Instructor</h2>
                <div className="flex gap-6 items-start">
                  {course.instructor_avatar && (
                    <img
                      src={course.instructor_avatar}
                      alt={course.instructor_name}
                      className="w-24 h-24 rounded-full object-cover"
                    />
                  )}
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                      {course.instructor_name}
                    </h3>
                    {course.instructor_bio && (
                      <p className="text-slate-600 dark:text-slate-300">
                        {course.instructor_bio}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Syllabus Section */}
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">Course Syllabus</h2>
              <div className="space-y-3">
                {course.modules?.map((module, i) => (
                  <motion.div
                    key={module.id}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden"
                  >
                    <button
                      onClick={() => toggleModule(module.id)}
                      className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center justify-between text-left"
                    >
                      <div>
                        <h3 className="font-bold text-slate-900 dark:text-white">
                          Module {module.order_index}: {module.title_en}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          {module.lessons?.length || 0} lessons
                        </p>
                      </div>
                      {expandedModules[module.id] ? (
                        <ChevronUp size={20} className="text-slate-600 dark:text-slate-400" />
                      ) : (
                        <ChevronDown size={20} className="text-slate-600 dark:text-slate-400" />
                      )}
                    </button>

                    {expandedModules[module.id] && (
                      <div className="bg-white dark:bg-slate-900 px-6 py-4 border-t border-slate-200 dark:border-slate-700 space-y-3">
                        {module.lessons?.map((lesson, j) => (
                          <div key={lesson.id} className="flex gap-3 items-start">
                            <BookOpen size={16} className="text-blue-500 flex-shrink-0 mt-1" />
                            <div className="flex-1">
                              <p className="font-medium text-slate-900 dark:text-white">
                                {lesson.titleEn}
                              </p>
                              <div className="flex gap-4 text-xs text-slate-600 dark:text-slate-400 mt-1">
                                <span className="capitalize">{lesson.lessonType}</span>
                                {lesson.durationMinutes && (
                                  <span>{lesson.durationMinutes} min</span>
                                )}
                              </div>
                            </div>
                            {lesson.isPreview && (
                              <span className="text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-1 rounded">
                                Preview
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Right Column - Sidebar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="lg:col-span-1"
          >
            {/* Enrollment Card */}
            <div className="sticky top-20 bg-white dark:bg-slate-800 rounded-lg shadow-lg p-8 border border-slate-200 dark:border-slate-700">
              {/* Course Image */}
              {course.featured_image_url && (
                <div className="mb-6 -mx-8 -mt-8">
                  <img
                    src={course.featured_image_url}
                    alt={course.title_en}
                    className="w-full h-40 object-cover rounded-t-lg"
                  />
                </div>
              )}

              {/* Pricing */}
              <div className="mb-6">
                {course.is_paid ? (
                  <>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">Price</p>
                    {course.pricing_plans && course.pricing_plans.length > 0 ? (
                      <>
                        <p className="text-3xl font-bold text-amber-600 dark:text-amber-500">
                          ${course.pricing_plans[0].price.toFixed(2)}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                          {course.pricing_plans[0].billingCycle || 'one-time payment'}
                        </p>
                      </>
                    ) : null}
                  </>
                ) : (
                  <p className="text-2xl font-bold text-green-600 dark:text-green-500">Free Course</p>
                )}
              </div>

              {/* Course Info */}
              <div className="space-y-3 mb-6 pb-6 border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Clock size={18} />
                  <span>{course.estimated_hours}h total duration</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 capitalize">
                  <Award size={18} />
                  <span>{course.difficulty_level} level</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Users size={18} />
                  <span>{course.current_enrollment_count} students</span>
                </div>
              </div>

              {/* Buttons */}
              {!checkingEnrollment && (
                <>
                  {isEnrolled ? (
                    <>
                      <button
                        onClick={() => router.push('/dashboard')}
                        className="w-full mb-3 px-6 py-3 bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-600 text-white rounded-lg font-semibold transition-colors"
                      >
                        Continue Learning
                      </button>
                      <p className="text-xs text-center text-green-600 dark:text-green-400 font-medium">
                        ✓ You are enrolled in this course
                      </p>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => setShowModal(true)}
                        className="w-full mb-3 px-6 py-3 bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-600 text-white rounded-lg font-semibold transition-colors"
                      >
                        {course.is_paid ? 'Enroll Now' : 'Enroll Free'}
                      </button>
                      <p className="text-xs text-center text-slate-600 dark:text-slate-400">
                        Login to enroll or start learning
                      </p>
                    </>
                  )}
                </>
              )}

              {/* Share Buttons */}
              <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-700">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">Share</p>
                <div className="flex gap-2">
                  <button className="flex-1 px-3 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded text-sm transition-colors">
                    📧
                  </button>
                  <button className="flex-1 px-3 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded text-sm transition-colors">
                    🔗
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Enrollment Modal */}
      {showModal && (
        <EnrollmentModal
          course={course}
          onClose={() => setShowModal(false)}
          onSuccess={handleEnrollSuccess}
        />
      )}
    </div>
  );
}
