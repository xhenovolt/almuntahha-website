// src/app/api/lms/classes/route.js
// LMS Classes endpoints

import { supabaseAdmin } from '@/lib/supabase-client.js';
import { requireRole } from '@/lib/auth-rbac.js';
import { getCurrentUser } from '@/lib/supabase-client.js';

// GET /api/lms/classes
export async function GET(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role');

    let query = supabaseAdmin
      .from('classes')
      .select(`
        *,
        teacher:teachers(user:users(*)),
        enrollments:class_enrollments(count)
      `)
      .eq('is_active', true);

    if (role === 'teacher') {
      const { data: teacher } = await supabaseAdmin
        .from('teachers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (teacher) {
        query = query.eq('teacher_id', teacher.id);
      }
    }

    const { data, error } = await query;

    if (error) throw error;

    return Response.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching classes:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/lms/classes
export async function POST(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      name,
      description,
      level,
      teacherId,
      maxStudents = 30,
      startDate,
      endDate,
      scheduleJson
    } = body;

    if (!name || !level || !teacherId) {
      return Response.json({
        error: 'Missing required fields: name, level, teacherId'
      }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from('classes')
      .insert({
        name,
        description: description || '',
        level,
        teacher_id: teacherId,
        max_students: maxStudents,
        start_date: startDate || new Date().toISOString().split('T')[0],
        end_date: endDate || null,
        schedule_json: scheduleJson || {},
        is_active: true
      })
      .select()
      .single();

    if (error) throw error;

    return Response.json({ success: true, data }, { status: 201 });
  } catch (error) {
    console.error('Error creating class:', error);
    return Response.json({ error: error.message }, { status: 400 });
  }
}
