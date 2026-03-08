/**
 * Lessons API Route
 * Teachers manage lessons within their courses
 * Learners fetch lessons for courses they're enrolled in
 */

import { NextResponse } from 'next/server';
import { getCurrentAuthUser } from '@/lib/supabase-auth';
import { supabaseAdmin } from '@/lib/supabase-client';

/**
 * GET /api/lms/lessons?courseId=XXX&includeContent=true
 * Fetch lessons for a course
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get('courseId');
    const lessonId = searchParams.get('lessonId');
    const includeContent = searchParams.get('includeContent') === 'true';

    if (!courseId && !lessonId) {
      return NextResponse.json(
        { error: 'courseId or lessonId is required' },
        { status: 400 }
      );
    }

    let query = supabaseAdmin
      .from('lessons')
      .select(includeContent ? '*' : 'id, title_en, title_ar, order, status, created_at');

    if (lessonId) {
      query = query.eq('id', lessonId);
    } else if (courseId) {
      query = query
        .eq('course_id', courseId)
        .order('order', { ascending: true });
    }

    const { data: lessons, error } = await query;

    if (error) throw error;

    return NextResponse.json({
      success: true,
      lessons
    });
  } catch (error) {
    console.error('GET /api/lms/lessons error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

/**
 * POST /api/lms/lessons
 * Create a new lesson (teacher only)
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
    const { courseId, titleEn, titleAr, content, order, estimatedMinutes } = body;

    if (!courseId || !titleEn) {
      return NextResponse.json(
        { error: 'courseId and titleEn are required' },
        { status: 400 }
      );
    }

    // Verify user is teacher of this course
    const { data: course } = await supabaseAdmin
      .from('courses')
      .select('id, primary_instructor_id')
      .eq('id', courseId)
      .single();

    if (!course) {
      return NextResponse.json(
        { error: 'Course not found' },
        { status: 404 }
      );
    }

    // Get user role
    const { data: userRole } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    const isTeacher = ['instructor', 'admin', 'super_admin', 'teacher'].includes(userRole?.role);
    const isOwner = course.primary_instructor_id === user.id;

    if (!isTeacher || !isOwner) {
      return NextResponse.json(
        { error: 'Only the course instructor can create lessons' },
        { status: 403 }
      );
    }

    // Get next order if not provided
    let nextOrder = order;
    if (!nextOrder) {
      const { data: lastLesson } = await supabaseAdmin
        .from('lessons')
        .select('order')
        .eq('course_id', courseId)
        .order('order', { ascending: false })
        .limit(1)
        .single();

      nextOrder = (lastLesson?.order || 0) + 1;
    }

    // Create lesson
    const { data: lesson, error } = await supabaseAdmin
      .from('lessons')
      .insert({
        course_id: courseId,
        title_en: titleEn,
        title_ar: titleAr,
        content,
        order: nextOrder,
        status: 'published',
        estimated_minutes: estimatedMinutes || 30,
        created_by: user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({
      success: true,
      message: 'Lesson created successfully',
      lesson
    }, { status: 201 });
  } catch (error) {
    console.error('POST /api/lms/lessons error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/lms/lessons?lessonId=XXX
 * Update a lesson (teacher/creator only)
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
    const lessonId = searchParams.get('lessonId');

    if (!lessonId) {
      return NextResponse.json(
        { error: 'lessonId is required' },
        { status: 400 }
      );
    }

    const body = await request.json();

    // Verify lesson belongs to user
    const { data: lesson } = await supabaseAdmin
      .from('lessons')
      .select('id, created_by, course_id')
      .eq('id', lessonId)
      .single();

    if (!lesson) {
      return NextResponse.json(
        { error: 'Lesson not found' },
        { status: 404 }
      );
    }

    // Get user role
    const { data: userRole } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    const isAdmin = ['admin', 'super_admin'].includes(userRole?.role);
    const isCreator = lesson.created_by === user.id;

    if (!isAdmin && !isCreator) {
      return NextResponse.json(
        { error: 'You can only update your own lessons' },
        { status: 403 }
      );
    }

    // Update lesson
    const { data: updated, error } = await supabaseAdmin
      .from('lessons')
      .update({
        ...body,
        updated_at: new Date().toISOString()
      })
      .eq('id', lessonId)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({
      success: true,
      message: 'Lesson updated successfully',
      lesson: updated
    });
  } catch (error) {
    console.error('PUT /api/lms/lessons error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/lms/lessons?lessonId=XXX
 * Soft delete a lesson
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
    const lessonId = searchParams.get('lessonId');

    if (!lessonId) {
      return NextResponse.json(
        { error: 'lessonId is required' },
        { status: 400 }
      );
    }

    // Verify lesson and get creator
    const { data: lesson } = await supabaseAdmin
      .from('lessons')
      .select('id, created_by')
      .eq('id', lessonId)
      .single();

    if (!lesson) {
      return NextResponse.json(
        { error: 'Lesson not found' },
        { status: 404 }
      );
    }

    // Get user role
    const { data: userRole } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    const isAdmin = ['admin', 'super_admin'].includes(userRole?.role);
    const isCreator = lesson.created_by === user.id;

    if (!isAdmin && !isCreator) {
      return NextResponse.json(
        { error: 'You can only delete your own lessons' },
        { status: 403 }
      );
    }

    // Soft delete
    const { error } = await supabaseAdmin
      .from('lessons')
      .update({
        deleted_at: new Date().toISOString()
      })
      .eq('id', lessonId);

    if (error) throw error;

    return NextResponse.json({
      success: true,
      message: 'Lesson deleted successfully'
    });
  } catch (error) {
    console.error('DELETE /api/lms/lessons error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
