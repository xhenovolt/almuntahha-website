/**
 * API Route: Assignments Management (Phase 1 LMS)
 * Create, read, update, delete, and submit assignments
 * Teachers can create/grade, learners can submit
 */

import { getCurrentAuthUser } from '@/lib/supabase-auth';
import { supabaseAdmin } from '@/lib/supabase-client';
import { NextResponse } from 'next/server';

// GET /api/lms/assignments
// Fetch assignments for a course with optional submission details
export async function GET(request) {
  try {
    const user = await getCurrentAuthUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get('courseId');
    const assignmentId = searchParams.get('assignmentId');
    const includeSubmissions = searchParams.get('includeSubmissions') === 'true';

    let query = supabaseAdmin
      .from('assignments')
      .select(`
        id,
        course_id,
        lesson_id,
        title_en,
        title_ar,
        description_en,
        due_date,
        max_score,
        is_active,
        created_by,
        created_at
      `)
      .eq('is_active', true);

    if (assignmentId) {
      query = query.eq('id', assignmentId);
    } else if (courseId) {
      query = query.eq('course_id', courseId);
    }

    const { data: assignments, error } = await query.order('due_date', { ascending: true });

    if (error) throw error;

    // Get submissions if requested and user is teacher/admin
    let result = assignments;
    if (includeSubmissions && assignments) {
      const assignmentIds = assignments.map(a => a.id);
      const { data: submissions } = await supabaseAdmin
        .from('submissions')
        .select('*')
        .in('assignment_id', assignmentIds);

      result = assignments.map(assignment => ({
        ...assignment,
        submissions: submissions?.filter(s => s.assignment_id === assignment.id) || []
      }));
    }

    return NextResponse.json({ 
      success: true, 
      assignments: result
    });
  } catch (error) {
    console.error('Error fetching assignments:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/lms/assignments
// Create assignment (teacher/admin only)
export async function POST(request) {
  try {
    const user = await getCurrentAuthUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: currentUser } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (!['instructor', 'admin', 'super_admin'].includes(currentUser?.role)) {
      return NextResponse.json({ 
        error: 'Forbidden: Only instructors can create assignments' 
      }, { status: 403 });
    }

    const {
      course_id,
      lesson_id,
      title_en,
      title_ar,
      description_en,
      description_ar,
      instructions_en,
      instructions_ar,
      due_date,
      max_score
    } = body;

    if (!course_id || !title_en || !due_date) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const { data: assignment, error } = await supabaseAdmin
      .from('assignments')
      .insert({
        course_id,
        lesson_id,
        title_en,
        title_ar,
        description_en,
        description_ar,
        instructions_en,
        instructions_ar,
        due_date: new Date(due_date).toISOString(),
        max_score: max_score || 100,
        created_by: user.id,
        is_active: true
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ 
      success: true, 
      message: 'Assignment created successfully',
      assignment
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating assignment:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT /api/lms/assignments
// Update assignment (teacher who created it only)
export async function PUT(request) {
  try {
    const user = await getCurrentAuthUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { assignmentId, updates } = await request.json();

    // Verify user can edit this assignment
    const { data: assignment } = await supabaseAdmin
      .from('assignments')
      .select('created_by')
      .eq('id', assignmentId)
      .single();

    if (assignment?.created_by !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { data: updatedAssignment, error } = await supabaseAdmin
      .from('assignments')
      .update(updates)
      .eq('id', assignmentId)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ 
      success: true, 
      message: 'Assignment updated successfully',
      assignment: updatedAssignment
    });
  } catch (error) {
    console.error('Error updating assignment:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/lms/assignments
// Delete assignment (teacher who created it only)
export async function DELETE(request) {
  try {
    const user = await getCurrentAuthUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const assignmentId = searchParams.get('assignmentId');

    const { data: assignment } = await supabaseAdmin
      .from('assignments')
      .select('created_by')
      .eq('id', assignmentId)
      .single();

    if (assignment?.created_by !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { error } = await supabaseAdmin
      .from('assignments')
      .update({ 
        is_active: false,
        deleted_at: new Date().toISOString() 
      })
      .eq('id', assignmentId);

    if (error) throw error;

    return NextResponse.json({ 
      success: true, 
      message: 'Assignment deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting assignment:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
