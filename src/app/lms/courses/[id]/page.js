/**
 * Course Detail Page
 * View course details, lessons, and assignments
 */

'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  BookOpen, Users, Clock, Award, Edit, Trash2, 
  AlertCircle, Play, FileText, Plus, CheckCircle 
} from 'lucide-react';
import { getCurrentAuthUser } from '@/lib/supabase-auth';
import { supabase } from '@/lib/supabase-client';
import Link from 'next/link';

export default function CourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.id;

  const [user, setUser] = useState(null);
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEnrolled, setIsEnrolled] = useState(false);

  useEffect(() => {
    if (courseId) {
      checkAuthAndLoadCourse();
    }
  }, [courseId]);

  const checkAuthAndLoadCourse = async () => {
    try {
      const authUser = await getCurrentAuthUser();
      
      if (!authUser) {
        window.location.href = '/lms/auth/login';
        return;
      }

      setUser(authUser);
      await loadCourse(authUser);
    } catch (err) {
      console.error('Auth/load error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadCourse = async (authUser) => {
    try {
      // Load course details
      const { data: courseData, error: courseError } = await supabase
        .from('courses')
        .select(`
          *,
          users:instructor_id (full_name, email)
        `)
        .eq('id', courseId)
        .single();

      if (courseError) throw courseError;
      setCourse(courseData);

      // Load lessons
      const { data: lessonsData } = await supabase
        .from('lessons')
        .select('*')
        .eq('course_id', courseId)
        .order('order_index', { ascending: true });

      setLessons(lessonsData || []);

      // Load assignments
      const { data: assignmentsData } = await supabase
        .from('assignments')
        .select('*')
        .eq('course_id', courseId)
        .order('created_at', { ascending: false });

      setAssignments(assignmentsData || []);

      // Load enrollments (for teacher/admin)
      if (['teacher', 'instructor', 'admin', 'super_admin'].includes(authUser.role)) {
        const { data: enrollmentsData } = await supabase
          .from('enrollments')
          .select(`
            *,
            users (full_name, email)
          `)
          .eq('course_id', courseId)
          .order('enrolled_at', { ascending: false });

        setEnrollments(enrollmentsData || []);
      }

      // Check if learner is enrolled
      if (authUser.role === 'learner') {
        const { data: enrollment } = await supabase
          .from('enrollments')
          .select('id')
          .eq('course_id', courseId)
          .eq('user_id', authUser.id)
          .single();

        setIsEnrolled(!!enrollment);
      }

    } catch (err) {
      console.error('Error loading course:', err);
      setError(err.message);
    }
  };

  const handleEnroll = async () => {
    try {
      const { error } = await supabase
        .from('enrollments')
        .insert([{
          course_id: courseId,
          user_id: user.id,
          status: 'active',
          progress_percentage: 0,
          enrolled_at: new Date().toISOString()
        }]);

      if (error) throw error;

      setIsEnrolled(true);
    } catch (err) {
      console.error('Error enrolling:', err);
      alert('Failed to enroll: ' + err.message);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this course? This action cannot be undone.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('courses')
        .delete()
        .eq('id', courseId);

      if (error) throw error;

      router.push('/lms/courses');
    } catch (err) {
      console.error('Error deleting course:', err);
      alert('Failed to delete course: ' + err.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading course...</p>
        </div>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md">
          <div className="flex items-center gap-3 text-red-800">
            <AlertCircle className="w-6 h-6" />
            <div>
              <h3 className="font-semibold">Error Loading Course</h3>
              <p className="text-sm mt-1">{error || 'Course not found'}</p>
            </div>
          </div>
          <Link
            href="/lms/courses"
            className="mt-4 block text-center text-emerald-600 hover:underline"
          >
            ← Back to Courses
          </Link>
        </div>
      </div>
    );
  }

  const isTeacher = ['teacher', 'instructor', 'admin', 'super_admin'].includes(user?.role);
  const isOwner = course.instructor_id === user?.id || ['admin', 'super_admin'].includes(user?.role);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-br from-emerald-600 to-emerald-800 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-3">
                <span className={`px-3 py-1 text-sm rounded-full ${
                  course.status === 'published' 
                    ? 'bg-green-500/20 text-green-100'
                    : course.status === 'draft'
                    ? 'bg-gray-500/20 text-gray-100'
                    : 'bg-orange-500/20 text-orange-100'
                }`}>
                  {course.status}
                </span>
                <span className="px-3 py-1 text-sm bg-white/20 rounded-full">
                  {course.category}
                </span>
                <span className="px-3 py-1 text-sm bg-white/20 rounded-full">
                  {course.level}
                </span>
              </div>
              <h1 className="text-4xl font-bold mb-3">{course.title}</h1>
              <p className="text-emerald-100 text-lg mb-4">{course.description}</p>
              <div className="flex items-center gap-4 text-sm">
                <span className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  {enrollments.length} students
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {course.estimated_hours} hours
                </span>
                <span className="flex items-center gap-1">
                  <BookOpen className="w-4 h-4" />
                  {lessons.length} lessons
                </span>
                <span className="flex items-center gap-1">
                  <FileText className="w-4 h-4" />
                  {assignments.length} assignments
                </span>
              </div>
              <p className="text-sm mt-3 text-emerald-100">
                Instructor: {course.users?.full_name || course.users?.email}
              </p>
            </div>
            {isOwner && (
              <div className="flex gap-2">
                <Link
                  href={`/lms/courses/create?id=${courseId}`}
                  className="p-2 bg-white/20 hover:bg-white/30 rounded-lg transition"
                >
                  <Edit className="w-5 h-5" />
                </Link>
                <button
                  onClick={handleDelete}
                  className="p-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg transition"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Lessons */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                  <Play className="w-5 h-5 text-emerald-600" />
                  Lessons
                </h2>
                {isOwner && (
                  <Link
                    href={`/lms/courses/${courseId}/lessons/create`}
                    className="px-3 py-1 text-sm bg-emerald-600 text-white rounded hover:bg-emerald-700 transition flex items-center gap-1"
                  >
                    <Plus className="w-4 h-4" />
                    Add Lesson
                  </Link>
                )}
              </div>
              <div className="space-y-2">
                {lessons.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No lessons yet</p>
                ) : (
                  lessons.map((lesson, index) => (
                    <div key={lesson.id} className="p-4 border border-gray-200 rounded-lg hover:border-emerald-500 transition">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-sm font-semibold">
                          {index + 1}
                        </span>
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900">{lesson.title}</h3>
                          <p className="text-sm text-gray-600">{lesson.content_type} • {lesson.duration_minutes || 0} min</p>
                        </div>
                        <Link
                          href={`/lms/courses/${courseId}/lessons/${lesson.id}`}
                          className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition"
                        >
                          View
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Assignments */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                  <FileText className="w-5 h-5 text-purple-600" />
                  Assignments
                </h2>
                {isOwner && (
                  <Link
                    href={`/lms/courses/${courseId}/assignments/create`}
                    className="px-3 py-1 text-sm bg-purple-600 text-white rounded hover:bg-purple-700 transition flex items-center gap-1"
                  >
                    <Plus className="w-4 h-4" />
                    Add Assignment
                  </Link>
                )}
              </div>
              <div className="space-y-3">
                {assignments.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No assignments yet</p>
                ) : (
                  assignments.map(assignment => (
                    <div key={assignment.id} className="p-4 border border-gray-200 rounded-lg hover:border-purple-500 transition">
                      <h3 className="font-medium text-gray-900 mb-1">{assignment.title}</h3>
                      <p className="text-sm text-gray-600 mb-2">{assignment.description}</p>
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span>Due: {assignment.due_date ? new Date(assignment.due_date).toLocaleDateString() : 'No deadline'}</span>
                        <Link
                          href={`/lms/assignments/${assignment.id}`}
                          className="text-purple-600 hover:underline"
                        >
                          View Details →
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Enroll Button (for learners) */}
            {user?.role === 'learner' && !isEnrolled && course.status === 'published' && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <button
                  onClick={handleEnroll}
                  className="w-full bg-emerald-600 text-white px-6 py-3 rounded-lg hover:bg-emerald-700 transition font-semibold"
                >
                  Enroll Now
                </button>
              </div>
            )}

            {isEnrolled && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center gap-2 text-green-800">
                  <CheckCircle className="w-5 h-5" />
                  <span className="font-semibold">You are enrolled</span>
                </div>
              </div>
            )}

            {/* Course Info */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="font-semibold mb-4">Course Information</h3>
              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-gray-600">Language:</span>
                  <span className="ml-2 font-medium">{course.language}</span>
                </div>
                <div>
                  <span className="text-gray-600">Level:</span>
                  <span className="ml-2 font-medium">{course.level}</span>
                </div>
                <div>
                  <span className="text-gray-600">Category:</span>
                  <span className="ml-2 font-medium">{course.category}</span>
                </div>
                <div>
                  <span className="text-gray-600">Max Students:</span>
                  <span className="ml-2 font-medium">{course.max_students}</span>
                </div>
              </div>
            </div>

            {/* Students List (for teachers) */}
            {isTeacher && enrollments.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="font-semibold mb-4">Enrolled Students ({enrollments.length})</h3>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {enrollments.map(enrollment => (
                    <div key={enrollment.id} className="p-2 bg-gray-50 rounded text-sm">
                      <p className="font-medium">{enrollment.users?.full_name || enrollment.users?.email}</p>
                      <p className="text-xs text-gray-600">{enrollment.status} • {enrollment.progress_percentage || 0}% complete</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
