/**
 * API Route: Courses Management
 * Create, read, update, delete courses
 * Only instructors/admins can create/edit their courses
 */

import { getCurrentAuthUser } from '@/lib/supabase-auth';
import { supabaseAdmin } from '@/lib/supabase-client';
import { NextResponse } from 'next/server';

// Get courses (with role-based filtering)
export async function GET(request) {
  try {
    const user = await getCurrentAuthUser();
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit')) || 20;
    const offset = parseInt(searchParams.get('offset')) || 0;
    const userId = searchParams.get('userId');

    let query;
    let countQuery;

    if (userId && user?.id === userId) {
      // Get teacher's own courses (all statuses)
      query = supabaseAdmin
        .from('courses')
        .select(`
          *,
          instructor:users!primary_instructor_id(first_name, last_name)
        `)
        .eq('primary_instructor_id', userId)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      countQuery = supabaseAdmin
        .from('courses')
        .select('id', { count: 'exact', head: true })
        .eq('primary_instructor_id', userId)
        .is('deleted_at', null);
    } else {
      // Get published courses for everyone
      query = supabaseAdmin
        .from('courses')
        .select(`
          id, slug, title_en, title_ar, description_en,
          featured_image_url, status, difficulty_level,
          estimated_hours, primary_instructor_id, current_enrollment_count,
          rating, total_ratings, created_at,
          instructor:users!primary_instructor_id(first_name, last_name)
        `)
        .eq('status', 'published')
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      countQuery = supabaseAdmin
        .from('courses')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'published')
        .is('deleted_at', null);
    }

    const [{ data: courses, error }, { count, error: countError }] = await Promise.all([
      query,
      countQuery
    ]);

    if (error) throw error;
    if (countError) console.error('Count error:', countError);

    // Transform instructor data to flat format
    const formattedCourses = courses?.map(c => ({
      ...c,
      instructor_first_name: c.instructor?.first_name,
      instructor_last_name: c.instructor?.last_name,
      instructor: undefined
    })) || [];

    return NextResponse.json({ 
      success: true, 
      courses: formattedCourses,
      count: count || 0,
      limit,
      offset
    });
  } catch (error) {
    console.error('Error fetching courses:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Create new course (instructor/admin only)
export async function POST(request) {
  try {
    const user = await getCurrentAuthUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check user role from database
    const { data: currentUser, error: userError } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userError) throw userError;

    if (!['instructor', 'admin', 'super_admin', 'teacher'].includes(currentUser?.role)) {
      return NextResponse.json({ error: 'Forbidden: Only instructors can create courses' }, { status: 403 });
    }

    const {
      title_en,
      title_ar,
      description_en,
      description_ar,
      short_description_en,
      short_description_ar,
      difficulty_level,
      estimated_hours,
      is_paid,
      enrollment_limit
    } = await request.json();

    // Validate required fields
    if (!title_en || !description_en) {
      return NextResponse.json({ error: 'Missing required fields: title_en, description_en' }, { status: 400 });
    }

    // Create slug from title
    const slug = title_en
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') + '-' + Date.now();

    // Insert course into database
    const { data: course, error } = await supabaseAdmin
      .from('courses')
      .insert({
        title_en,
        title_ar: title_ar || '',
        description_en,
        description_ar: description_ar || '',
        short_description_en: short_description_en || '',
        short_description_ar: short_description_ar || '',
        difficulty_level: difficulty_level || 'beginner',
        estimated_hours: estimated_hours || 10,
        is_paid: is_paid || false,
        enrollment_limit: enrollment_limit || null,
        primary_instructor_id: user.id,
        slug,
        status: 'draft'
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ 
      success: true, 
      message: 'Course created successfully',
      course
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating course:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Update course (instructor/admin only)
export async function PUT(request) {
  try {
    const user = await getCurrentAuthUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { courseId, updates } = await request.json();

    // Verify user owns the course
    const { data: course, error: checkError } = await supabaseAdmin
      .from('courses')
      .select('primary_instructor_id')
      .eq('id', courseId)
      .single();

    if (checkError) throw checkError;

    if (course?.primary_instructor_id !== user.id) {
      return NextResponse.json({ error: 'Forbidden: You can only edit your own courses' }, { status: 403 });
    }

    // Build update object
    const allowedFields = ['title_en', 'title_ar', 'description_en', 'description_ar', 
                           'short_description_en', 'short_description_ar', 'difficulty_level',
                           'estimated_hours', 'is_paid', 'enrollment_limit', 'status', 'featured_image_url'];
    
    const updateData = { updated_at: new Date().toISOString() };
    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        updateData[field] = updates[field];
      }
    }

    const { data: updatedCourse, error } = await supabaseAdmin
      .from('courses')
      .update(updateData)
      .eq('id', courseId)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ 
      success: true, 
      message: 'Course updated successfully',
      course: updatedCourse
    });
  } catch (error) {
    console.error('Error updating course:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Delete course (instructor/admin only)
export async function DELETE(request) {
  try {
    const user = await getCurrentAuthUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get('courseId');

    // Verify user owns the course
    const { data: course, error: checkError } = await supabaseAdmin
      .from('courses')
      .select('primary_instructor_id')
      .eq('id', courseId)
      .single();

    if (checkError) throw checkError;

    if (course?.primary_instructor_id !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Soft delete the course
    const { error } = await supabaseAdmin
      .from('courses')
      .update({ deleted_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq('id', courseId);

    if (error) throw error;

    return NextResponse.json({ 
      success: true, 
      message: 'Course deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting course:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
