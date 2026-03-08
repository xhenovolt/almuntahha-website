/**
 * Lesson Detail/View Page
 * Display lesson content with different types (video, PDF, text, etc.)
 */

'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  ArrowLeft, ArrowRight, CheckCircle, AlertCircle, 
  Play, FileText, Image, Link as LinkIcon, Edit 
} from 'lucide-react';
import { getCurrentAuthUser } from '@/lib/supabase-auth';
import { supabase } from '@/lib/supabase-client';
import Link from 'next/link';

export default function LessonDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { id: courseId, lessonId } = params;

  const [user, setUser] = useState(null);
  const [lesson, setLesson] = useState(null);
  const [course, setCourse] = useState(null);
  const [allLessons, setAllLessons] = useState([]);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [marking, setMarking] = useState(false);

  useEffect(() => {
    if (courseId && lessonId) {
      checkAuthAndLoadLesson();
    }
  }, [courseId, lessonId]);

  const checkAuthAndLoadLesson = async () => {
    try {
      const authUser = await getCurrentAuthUser();
      
      if (!authUser) {
        window.location.href = '/lms/auth/login';
        return;
      }

      setUser(authUser);
      await loadLesson(authUser);
    } catch (err) {
      console.error('Auth/load error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadLesson = async (authUser) => {
    try {
      // Load lesson
      const { data: lessonData, error: lessonError } = await supabase
        .from('lessons')
        .select('*')
        .eq('id', lessonId)
        .single();

      if (lessonError) throw lessonError;
      setLesson(lessonData);

      // Load course
      const { data: courseData } = await supabase
        .from('courses')
        .select('*')
        .eq('id', courseId)
        .single();

      setCourse(courseData);

      // Load all lessons for navigation
      const { data: lessonsData } = await supabase
        .from('lessons')
        .select('id, title, order_index')
        .eq('course_id', courseId)
        .order('order_index', { ascending: true });

      setAllLessons(lessonsData || []);

      // Load progress (for learners)
      if (authUser.role === 'learner') {
        const { data: progressData } = await supabase
          .from('lesson_progress')
          .select('*')
          .eq('user_id', authUser.id)
          .eq('lesson_id', lessonId)
          .single();

        setProgress(progressData);
      }

    } catch (err) {
      console.error('Error loading lesson:', err);
      setError(err.message);
    }
  };

  const markAsComplete = async () => {
    setMarking(true);
    try {
      if (progress) {
        // Update existing progress
        const { error } = await supabase
          .from('lesson_progress')
          .update({
            completed: true,
            completed_at: new Date().toISOString()
          })
          .eq('id', progress.id);

        if (error) throw error;
      } else {
        // Create new progress
        const { error } = await supabase
          .from('lesson_progress')
          .insert([{
            user_id: user.id,
            lesson_id: lessonId,
            course_id: courseId,
            completed: true,
            completed_at: new Date().toISOString(),
            started_at: new Date().toISOString()
          }]);

        if (error) throw error;
      }

      // Reload progress
      await loadLesson(user);
    } catch (err) {
      console.error('Error marking complete:', err);
      alert('Failed to mark as complete: ' + err.message);
    } finally {
      setMarking(false);
    }
  };

  const getCurrentLessonIndex = () => {
    return allLessons.findIndex(l => l.id === lessonId);
  };

  const getNextLesson = () => {
    const currentIndex = getCurrentLessonIndex();
    return currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null;
  };

  const getPreviousLesson = () => {
    const currentIndex = getCurrentLessonIndex();
    return currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading lesson...</p>
        </div>
      </div>
    );
  }

  if (error || !lesson) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md">
          <div className="flex items-center gap-3 text-red-800">
            <AlertCircle className="w-6 h-6" />
            <div>
              <h3 className="font-semibold">Error Loading Lesson</h3>
              <p className="text-sm mt-1">{error || 'Lesson not found'}</p>
            </div>
          </div>
          <Link
            href={`/lms/courses/${courseId}`}
            className="mt-4 block text-center text-emerald-600 hover:underline"
          >
            ← Back to Course
          </Link>
        </div>
      </div>
    );
  }

  const isTeacher = ['teacher', 'instructor', 'admin', 'super_admin'].includes(user?.role);
  const isCompleted = progress?.completed || false;
  const nextLesson = getNextLesson();
  const previousLesson = getPreviousLesson();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Link
              href={`/lms/courses/${courseId}`}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition"
            >
              <ArrowLeft className="w-5 h-5" />
              Back to Course
            </Link>
            {isTeacher && (
              <Link
                href={`/lms/courses/${courseId}/lessons/${lessonId}/edit`}
                className="px-3 py-1 text-sm bg-emerald-100 text-emerald-700 rounded hover:bg-emerald-200 transition flex items-center gap-1"
              >
                <Edit className="w-4 h-4" />
                Edit Lesson
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Lesson Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{lesson.title}</h1>
              <div className="flex items-center gap-4 text-sm text-gray-600">
                <span className="flex items-center gap-1">
                  {lesson.content_type === 'video' && <Play className="w-4 h-4" />}
                  {lesson.content_type === 'text' && <FileText className="w-4 h-4" />}
                  {lesson.content_type === 'pdf' && <FileText className="w-4 h-4" />}
                  {lesson.content_type === 'image' && <Image className="w-4 h-4" />}
                  {lesson.content_type === 'external' && <LinkIcon className="w-4 h-4" />}
                  {lesson.content_type}
                </span>
                {lesson.duration_minutes && (
                  <span>{lesson.duration_minutes} minutes</span>
                )}
              </div>
            </div>
            {isCompleted && (
              <div className="flex items-center gap-2 bg-green-100 text-green-800 px-3 py-1 rounded-full">
                <CheckCircle className="w-4 h-4" />
                <span className="text-sm font-medium">Completed</span>
              </div>
            )}
          </div>

          {lesson.description && (
            <p className="text-gray-600 mb-4">{lesson.description}</p>
          )}
        </div>

        {/* Lesson Content */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          {lesson.content_type === 'video' && lesson.video_url && (
            <div className="aspect-video bg-black rounded-lg overflow-hidden mb-4">
              {lesson.video_url.includes('youtube.com') || lesson.video_url.includes('youtu.be') ? (
                <iframe
                  src={getYouTubeEmbedUrl(lesson.video_url)}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video
                  src={lesson.video_url}
                  controls
                  className="w-full h-full"
                />
              )}
            </div>
          )}

          {lesson.content_type === 'text' && lesson.text_content && (
            <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: lesson.text_content }} />
          )}

          {lesson.content_type === 'pdf' && lesson.pdf_url && (
            <div className="space-y-4">
              <a
                href={lesson.pdf_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition"
              >
                <FileText className="w-5 h-5" />
                <span>Open PDF</span>
              </a>
              <iframe
                src={lesson.pdf_url}
                className="w-full h-[600px] border border-gray-300 rounded-lg"
              />
            </div>
          )}

          {lesson.content_type === 'image' && lesson.image_url && (
            <img
              src={lesson.image_url}
              alt={lesson.title}
              className="w-full rounded-lg"
            />
          )}

          {lesson.content_type === 'external' && lesson.external_url && (
            <div className="text-center py-8">
              <a
                href={lesson.external_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition"
              >
                <LinkIcon className="w-5 h-5" />
                Open External Resource
              </a>
            </div>
          )}
        </div>

        {/* Actions */}
        {user?.role === 'learner' && !isCompleted && (
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <button
              onClick={markAsComplete}
              disabled={marking}
              className="w-full bg-emerald-600 text-white px-6 py-3 rounded-lg hover:bg-emerald-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <CheckCircle className="w-5 h-5" />
              {marking ? 'Marking...' : 'Mark as Complete'}
            </button>
          </div>
        )}

        {/* Lesson Navigation */}
        <div className="flex justify-between items-center gap-4">
          {previousLesson ? (
            <Link
              href={`/lms/courses/${courseId}/lessons/${previousLesson.id}`}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
            >
              <ArrowLeft className="w-5 h-5" />
              Previous
            </Link>
          ) : (
            <div />
          )}

          {nextLesson && (
            <Link
              href={`/lms/courses/${courseId}/lessons/${nextLesson.id}`}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition ml-auto"
            >
              Next
              <ArrowRight className="w-5 h-5" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function getYouTubeEmbedUrl(url) {
  const videoId = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/)?.[1];
  return videoId ? `https://www.youtube.com/embed/${videoId}` : url;
}
