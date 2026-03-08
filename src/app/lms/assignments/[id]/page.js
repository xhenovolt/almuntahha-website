/**
 * Assignment Submission Page
 * Submit or view assignment details
 */

'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  Upload, FileText, AlertCircle, CheckCircle, 
  ArrowLeft, Send, Download 
} from 'lucide-react';
import { getCurrentAuthUser } from '@/lib/supabase-auth';
import { supabase } from '@/lib/supabase-client';
import Link from 'next/link';

export default function AssignmentSubmissionPage() {
  const params = useParams();
  const router = useRouter();
  const assignmentId = params.id;

  const [user, setUser] = useState(null);
  const [assignment, setAssignment] = useState(null);
  const [course, setCourse] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    content: '',
    file_url: ''
  });

  useEffect(() => {
    if (assignmentId) {
      checkAuthAndLoad();
    }
  }, [assignmentId]);

  const checkAuthAndLoad = async () => {
    try {
      const authUser = await getCurrentAuthUser();
      
      if (!authUser) {
        window.location.href = '/lms/auth/login';
        return;
      }

      setUser(authUser);
      await loadAssignment(authUser);
    } catch (err) {
      console.error('Auth/load error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadAssignment = async (authUser) => {
    try {
      // Load assignment
      const { data: assignmentData, error: assignmentError } = await supabase
        .from('assignments')
        .select('*')
        .eq('id', assignmentId)
        .single();

      if (assignmentError) throw assignmentError;
      setAssignment(assignmentData);

      // Load course
      const { data: courseData } = await supabase
        .from('courses')
        .select('*')
        .eq('id', assignmentData.course_id)
        .single();

      setCourse(courseData);

      // Load existing submission (for learners)
      if (authUser.role === 'learner') {
        const { data: submissionData } = await supabase
          .from('submissions')
          .select('*')
          .eq('assignment_id', assignmentId)
          .eq('user_id', authUser.id)
          .single();

        if (submissionData) {
          setSubmission(submissionData);
          setFormData({
            content: submissionData.content || '',
            file_url: submissionData.file_url || ''
          });
        }
      }

    } catch (err) {
      console.error('Error loading assignment:', err);
      setError(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const submissionData = {
        assignment_id: assignmentId,
        user_id: user.id,
        content: formData.content,
        file_url: formData.file_url,
        status: 'submitted',
        submitted_at: new Date().toISOString()
      };

      if (submission) {
        // Update existing submission
        const { error: updateError } = await supabase
          .from('submissions')
          .update(submissionData)
          .eq('id', submission.id);

        if (updateError) throw updateError;
      } else {
        // Create new submission
        const { error: createError } = await supabase
          .from('submissions')
          .insert([submissionData]);

        if (createError) throw createError;
      }

      setSuccess(true);
      setTimeout(() => {
        router.push(`/lms/courses/${assignment.course_id}`);
      }, 2000);
    } catch (err) {
      console.error('Error submitting:', err);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading assignment...</p>
        </div>
      </div>
    );
  }

  if (error && !assignment) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md">
          <div className="flex items-center gap-3 text-red-800">
            <AlertCircle className="w-6 h-6" />
            <div>
              <h3 className="font-semibold">Error Loading Assignment</h3>
              <p className="text-sm mt-1">{error}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isPastDue = assignment?.due_date && new Date(assignment.due_date) < new Date();
  const isGraded = submission?.status === 'graded';

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Link
            href={`/lms/courses/${assignment?.course_id}`}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Course
          </Link>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Success Message */}
        {success && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <p className="text-green-800">Assignment submitted successfully! Redirecting...</p>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* Assignment Details */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">{assignment?.title}</h1>
          <p className="text-gray-600 mb-4">{assignment?.description}</p>
          
          <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg text-sm">
            <div>
              <span className="text-gray-600">Course:</span>
              <span className="ml-2 font-medium">{course?.title}</span>
            </div>
            <div>
              <span className="text-gray-600">Due Date:</span>
              <span className={`ml-2 font-medium ${isPastDue ? 'text-red-600' : ''}`}>
                {assignment?.due_date ? new Date(assignment.due_date).toLocaleDateString() : 'No deadline'}
                {isPastDue && ' (Past Due)'}
              </span>
            </div>
            <div>
              <span className="text-gray-600">Max Points:</span>
              <span className="ml-2 font-medium">{assignment?.max_points || 100}</span>
            </div>
            {submission && (
              <div>
                <span className="text-gray-600">Status:</span>
                <span className={`ml-2 font-medium ${
                  submission.status === 'graded' ? 'text-green-600' : 'text-orange-600'
                }`}>
                  {submission.status}
                </span>
              </div>
            )}
          </div>

          {assignment?.instructions && (
            <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="font-semibold text-blue-900 mb-2">Instructions:</h3>
              <div className="text-blue-800 text-sm whitespace-pre-wrap">{assignment.instructions}</div>
            </div>
          )}
        </div>

        {/* Grading (if graded) */}
        {isGraded && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-6">
            <h2 className="text-xl font-semibold text-green-900 mb-4">Grade</h2>
            <div className="text-3xl font-bold text-green-600 mb-2">
              {submission.points_earned || 0} / {assignment.max_points || 100}
            </div>
            {submission.feedback && (
              <div className="mt-4">
                <h3 className="font-semibold text-green-900 mb-2">Feedback:</h3>
                <p className="text-green-800">{submission.feedback}</p>
              </div>
            )}
          </div>
        )}

        {/* Submission Form (for learners) */}
        {user?.role === 'learner' && !isGraded && (
          <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-semibold mb-4">
              {submission ? 'Update Submission' : 'Submit Assignment'}
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Your Answer
                </label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  required
                  rows={8}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder="Write your answer here..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  File URL (Optional)
                </label>
                <input
                  type="url"
                  value={formData.file_url}
                  onChange={(e) => setFormData({ ...formData, file_url: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder="https://example.com/your-file.pdf"
                />
                <p className="text-sm text-gray-500 mt-1">
                  Upload your file to cloud storage and paste the URL here
                </p>
              </div>
            </div>

            <div className="flex gap-4 mt-6">
              <button
                type="submit"
                disabled={submitting || isPastDue}
                className="flex-1 bg-emerald-600 text-white px-6 py-3 rounded-lg hover:bg-emerald-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Send className="w-5 h-5" />
                {submitting ? 'Submitting...' : submission ? 'Update Submission' : 'Submit'}
              </button>
            </div>

            {isPastDue && (
              <p className="text-sm text-red-600 mt-2 text-center">
                This assignment is past due. Late submissions may not be accepted.
              </p>
            )}
          </form>
        )}

        {/* View Submission (for teacher) */}
        {['teacher', 'instructor', 'admin', 'super_admin'].includes(user?.role) && (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-semibold mb-4">Assignment Management</h2>
            <Link
              href={`/lms/assignments/${assignmentId}/submissions`}
              className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition"
            >
              <FileText className="w-5 h-5" />
              View All Submissions
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
