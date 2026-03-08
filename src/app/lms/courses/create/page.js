/**
 * Create/Edit Course Page
 * Form for creating or editing a course
 */

'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { 
  Save, ArrowLeft, AlertCircle, Upload, X 
} from 'lucide-react';
import { getCurrentAuthUser } from '@/lib/supabase-auth';
import { supabase } from '@/lib/supabase-client';
import Link from 'next/link';

export default function CreateEditCoursePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const courseId = searchParams.get('id');
  const isEdit = !!courseId;

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: 'draft',
    thumbnail_url: '',
    category: 'islamic_studies',
    level: 'beginner',
    language: 'en',
    estimated_hours: 10,
    max_students: 100
  });

  useEffect(() => {
    checkAuthAndLoad();
  }, [courseId]);

  const checkAuthAndLoad = async () => {
    try {
      const authUser = await getCurrentAuthUser();
      
      if (!authUser) {
        window.location.href = '/lms/auth/login';
        return;
      }

      // Check permissions
      if (!['teacher', 'instructor', 'admin', 'super_admin'].includes(authUser.role)) {
        window.location.href = '/lms/learner/dashboard';
        return;
      }

      setUser(authUser);

      // If editing, load course data
      if (isEdit) {
        await loadCourse(courseId, authUser);
      }
    } catch (err) {
      console.error('Auth/load error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadCourse = async (id, authUser) => {
    try {
      const { data, error: fetchError } = await supabase
        .from('courses')
        .select('*')
        .eq('id', id)
        .single();

      if (fetchError) throw fetchError;

      // Check if user owns this course (unless admin)
      if (!['admin', 'super_admin'].includes(authUser.role) && data.instructor_id !== authUser.id) {
        setError('You do not have permission to edit this course');
        return;
      }

      setFormData({
        title: data.title || '',
        description: data.description || '',
        status: data.status || 'draft',
        thumbnail_url: data.thumbnail_url || '',
        category: data.category || 'islamic_studies',
        level: data.level || 'beginner',
        language: data.language || 'en',
        estimated_hours: data.estimated_hours || 10,
        max_students: data.max_students || 100
      });
    } catch (err) {
      console.error('Error loading course:', err);
      setError(err.message);
    }
  };

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const courseData = {
        ...formData,
        instructor_id: user.id,
        updated_at: new Date().toISOString()
      };

      if (isEdit) {
        // Update existing course
        const { error: updateError } = await supabase
          .from('courses')
          .update(courseData)
          .eq('id', courseId);

        if (updateError) throw updateError;
      } else {
        // Create new course
        courseData.created_at = new Date().toISOString();
        
        const { data: newCourse, error: createError } = await supabase
          .from('courses')
          .insert([courseData])
          .select()
          .single();

        if (createError) throw createError;

        // Redirect to edit page with the new course ID
        router.push(`/lms/courses/${newCourse.id}/edit`);
        return;
      }

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('Error saving course:', err);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (error && !formData.title) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md">
          <div className="flex items-center gap-3 text-red-800">
            <AlertCircle className="w-6 h-6" />
            <div>
              <h3 className="font-semibold">Error</h3>
              <p className="text-sm mt-1">{error}</p>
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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-4">
            <Link
              href="/lms/courses"
              className="p-2 hover:bg-gray-100 rounded-lg transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {isEdit ? 'Edit Course' : 'Create New Course'}
              </h1>
              <p className="text-gray-600 mt-1">Fill in the course details below</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Success Message */}
        {success && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-green-600" />
            <p className="text-green-800">Course saved successfully!</p>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm p-6">
          <div className="space-y-6">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Course Title *
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                placeholder="Introduction to Quran Studies"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description *
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                required
                rows={5}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                placeholder="Provide a detailed description of what students will learn..."
              />
            </div>

            {/* Thumbnail URL */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Thumbnail URL
              </label>
              <input
                type="url"
                name="thumbnail_url"
                value={formData.thumbnail_url}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                placeholder="https://example.com/image.jpg"
              />
              <p className="text-sm text-gray-500 mt-1">
                Optional: URL to course thumbnail image
              </p>
            </div>

            {/* Row: Category, Level, Language */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category
                </label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                >
                  <option value="islamic_studies">Islamic Studies</option>
                  <option value="quran">Quran</option>
                  <option value="hadith">Hadith</option>
                  <option value="fiqh">Fiqh</option>
                  <option value="arabic">Arabic Language</option>
                  <option value="seerah">Seerah</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Level
                </label>
                <select
                  name="level"
                  value={formData.level}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Language
                </label>
                <select
                  name="language"
                  value={formData.language}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                >
                  <option value="en">English</option>
                  <option value="ar">Arabic</option>
                  <option value="both">Both</option>
                </select>
              </div>
            </div>

            {/* Row: Estimated Hours, Max Students */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Estimated Hours
                </label>
                <input
                  type="number"
                  name="estimated_hours"
                  value={formData.estimated_hours}
                  onChange={handleChange}
                  min="1"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Max Students
                </label>
                <input
                  type="number"
                  name="max_students"
                  value={formData.max_students}
                  onChange={handleChange}
                  min="1"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Status */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
              <p className="text-sm text-gray-500 mt-1">
                Only published courses are visible to students
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-4 mt-8 pt-6 border-t">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-emerald-600 text-white px-6 py-3 rounded-lg hover:bg-emerald-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Save className="w-5 h-5" />
              {saving ? 'Saving...' : isEdit ? 'Update Course' : 'Create Course'}
            </button>
            <Link
              href="/lms/courses"
              className="px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-center"
            >
              Cancel
            </Link>
          </div>

          {/* Additional Actions for Edit Mode */}
          {isEdit && (
            <div className="mt-6 pt-6 border-t">
              <h3 className="font-semibold text-gray-900 mb-3">Course Content</h3>
              <div className="flex gap-3">
                <Link
                  href={`/lms/courses/${courseId}/lessons`}
                  className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition"
                >
                  Manage Lessons
                </Link>
                <Link
                  href={`/lms/courses/${courseId}/assignments`}
                  className="px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition"
                >
                  Manage Assignments
                </Link>
                <Link
                  href={`/lms/courses/${courseId}/students`}
                  className="px-4 py-2 bg-orange-100 text-orange-700 rounded-lg hover:bg-orange-200 transition"
                >
                  View Students
                </Link>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
