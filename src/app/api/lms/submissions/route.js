/**
 * Submissions API Route
 * Handle student submissions and teacher grading
 */

import { NextResponse } from 'next/server';
import { getCurrentAuthUser } from '@/lib/supabase-auth';
import { supabaseAdmin } from '@/lib/supabase-client';

/**
 * GET /api/lms/submissions?assignmentId=XXX&courseId=XXX
 * Fetch submissions (teacher can see all, learner can see own)
 */
export async function GET(request) {
  try {
    const user = await getCurrentAuthUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const assignmentId = searchParams.get('assignmentId');
    const courseId = searchParams.get('courseId');
    const submissionId = searchParams.get('submissionId');

    let query = supabaseAdminAdmin.from('submissions').select(`
      *,
      assignments(id, title_en, max_score),
      users:learner_id(id, first_name, last_name, email)
    `);

    // Single submission
    if (submissionId) {
      query = query.eq('id', submissionId);
    } else if (assignmentId) {
      query = query.eq('assignment_id', assignmentId);
    } else if (courseId) {
      query = query.in('assignment_id', 
        await supabaseAdminAdmin
          .from('assignments')
          .select('id')
          .eq('course_id', courseId)
      );
    } else {
      return NextResponse.json(
        { error: 'assignmentId, courseId, or submissionId required' },
        { status: 400 }
      );
    }

    // Learner can only see their own submissions
    const { data: userRole } = await supabaseAdminAdmin
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userRole?.role === 'learner') {
      query = query.eq('learner_id', user.id);
    }

    const { data: submissions, error } = await query.order('submitted_at', { ascending: false });

    if (error) throw error;

    return NextResponse.json({
      success: true,
      submissions
    });
  } catch (error) {
    console.error('GET /api/lms/submissions error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

/**
 * POST /api/lms/submissions
 * Student submits work (text or file)
 */
export async function POST(request) {
  try {
    const user = await getCurrentAuthUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { assignmentId, submissionText, fileUrl, fileName } = body;

    if (!assignmentId || (!submissionText && !fileUrl)) {
      return NextResponse.json(
        { error: 'assignmentId and (submissionText or fileUrl) are required' },
        { status: 400 }
      );
    }

    // Verify assignment exists
    const { data: assignment } = await supabaseAdmin
      .from('assignments')
      .select('id, due_date, course_id')
      .eq('id', assignmentId)
      .single();

    if (!assignment) {
      return NextResponse.json(
        { error: 'Assignment not found' },
        { status: 404 }
      );
    }

    // Check if already submitted
    const { data: existing } = await supabaseAdmin
      .from('submissions')
      .select('id')
      .eq('assignment_id', assignmentId)
      .eq('learner_id', user.id)
      .single();

    if (existing) {
      return NextResponse.json(
        { error: 'You have already submitted this assignment' },
        { status: 400 }
      );
    }

    // Check if late
    const isLate = new Date() > new Date(assignment.due_date);

    // Create submission
    const { data: submission, error } = await supabaseAdmin
      .from('submissions')
      .insert({
        assignment_id: assignmentId,
        learner_id: user.id,
        submission_text: submissionText,
        file_url: fileUrl,
        file_name: fileName,
        submitted_at: new Date().toISOString(),
        is_late: isLate,
        created_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({
      success: true,
      message: 'Submission received' + (isLate ? ' (marked as late)' : ''),
      submission
    }, { status: 201 });
  } catch (error) {
    console.error('POST /api/lms/submissions error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/lms/submissions?submissionId=XXX
 * Teacher grades a submission
 */
export async function PUT(request) {
  try {
    const user = await getCurrentAuthUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const submissionId = searchParams.get('submissionId');

    if (!submissionId) {
      return NextResponse.json(
        { error: 'submissionId is required' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { score, feedbackEn, feedbackAr } = body;

    // Verify submission exists
    const { data: submission } = await supabaseAdmin
      .from('submissions')
      .select('id, assignment_id')
      .eq('id', submissionId)
      .single();

    if (!submission) {
      return NextResponse.json(
        { error: 'Submission not found' },
        { status: 404 }
      );
    }

    // Verify teacher is instructor of the course
    const { data: assignment } = await supabaseAdmin
      .from('assignments')
      .select('course_id')
      .eq('id', submission.assignment_id)
      .single();

    const { data: course } = await supabaseAdmin
      .from('courses')
      .select('primary_instructor_id')
      .eq('id', assignment.course_id)
      .single();

    // Get user role
    const { data: userRole } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    const isTeacher = ['instructor', 'admin', 'super_admin'].includes(userRole?.role);
    const isInstructor = course.primary_instructor_id === user.id;

    if (!isTeacher || !isInstructor) {
      return NextResponse.json(
        { error: 'Only the course instructor can grade submissions' },
        { status: 403 }
      );
    }

    // Update submission with grade
    const { data: updated, error } = await supabaseAdmin
      .from('submissions')
      .update({
        score,
        feedback_en: feedbackEn,
        feedback_ar: feedbackAr,
        graded_by: user.id,
        graded_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', submissionId)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({
      success: true,
      message: 'Submission graded successfully',
      submission: updated
    });
  } catch (error) {
    console.error('PUT /api/lms/submissions error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/lms/submissions?submissionId=XXX
 * Delete a submission (before grading only)
 */
export async function DELETE(request) {
  try {
    const user = await getCurrentAuthUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const submissionId = searchParams.get('submissionId');

    if (!submissionId) {
      return NextResponse.json(
        { error: 'submissionId is required' },
        { status: 400 }
      );
    }

    // Verify submission
    const { data: submission } = await supabaseAdmin
      .from('submissions')
      .select('id, learner_id, graded_by')
      .eq('id', submissionId)
      .single();

    if (!submission) {
      return NextResponse.json(
        { error: 'Submission not found' },
        { status: 404 }
      );
    }

    // Learner can delete own submission before grading
    if (submission.learner_id === user.id && !submission.graded_by) {
      const { error } = await supabaseAdmin
        .from('submissions')
        .delete()
        .eq('id', submissionId);

      if (error) throw error;

      return NextResponse.json({
        success: true,
        message: 'Submission deleted'
      });
    }

    return NextResponse.json(
      { error: 'You cannot delete this submission' },
      { status: 403 }
    );
  } catch (error) {
    console.error('DELETE /api/lms/submissions error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
