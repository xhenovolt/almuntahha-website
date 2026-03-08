// src/app/api/lms/progress/route.js
// LMS Progress tracking endpoints

import { getCurrentUser, updateLessonProgress, getLessonProgress } from '@/lib/supabase-client.js';
import { supabaseAdmin } from '@/lib/supabase-client.js';

// GET /api/lms/progress
export async function GET(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const learnerId = searchParams.get('learnerId');
    const lessonId = searchParams.get('lessonId');
    const bookId = searchParams.get('bookId');

    let query = supabaseAdmin
      .from('progress')
      .select('*');

    if (learnerId) query = query.eq('learner_id', learnerId);
    if (lessonId) query = query.eq('lesson_id', lessonId);

    if (bookId) {
      // Join with lessons to filter by book
      query = await supabaseAdmin
        .from('progress')
        .select(`
          *,
          lesson:lessons(book_id)
        `)
        .eq('lesson:lessons.book_id', bookId);
    }

    const { data, error } = await query;

    if (error) throw error;

    return Response.json({ success: true, data: data || [] });
  } catch (error) {
    console.error('Error fetching progress:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/lms/progress
// Mark lesson progress for learner
export async function POST(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      learnerId,
      lessonId,
      status,
      completionPercentage = 0,
      manualScore,
      timeSpentSeconds = 0
    } = body;

    if (!learnerId || !lessonId || !status) {
      return Response.json({
        error: 'Missing required fields: learnerId, lessonId, status'
      }, { status: 400 });
    }

    const progressData = {
      status,
      completion_percentage: completionPercentage,
      manual_score: manualScore || null,
      time_spent_seconds: (timeSpentSeconds || 0)
    };

    if (status === 'started') {
      progressData.started_at = new Date().toISOString();
    } else if (status === 'completed') {
      progressData.completed_at = new Date().toISOString();
      progressData.completion_percentage = 100;
    }

    const data = await updateLessonProgress(learnerId, lessonId, progressData);

    return Response.json({ success: true, data });
  } catch (error) {
    console.error('Error updating progress:', error);
    return Response.json({ error: error.message }, { status: 400 });
  }
}

// PUT /api/lms/progress
// Update progress manually (teacher scoring)
export async function PUT(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      learnerId,
      lessonId,
      manualScore
    } = body;

    if (!learnerId || !lessonId) {
      return Response.json({
        error: 'Missing required fields: learnerId, lessonId'
      }, { status: 400 });
    }

    const data = await updateLessonProgress(learnerId, lessonId, {
      manual_score: manualScore
    });

    return Response.json({ success: true, data });
  } catch (error) {
    console.error('Error updating progress:', error);
    return Response.json({ error: error.message }, { status: 400 });
  }
}
