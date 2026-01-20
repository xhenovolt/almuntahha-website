/**
 * GET /api/learner/last-lesson - Get user's last accessed lesson for resume functionality
 */

import sql from '@/lib/db.js';
import { successResponse, errorResponse, unauthorizedResponse } from '@/lib/api-response.js';

export async function GET(request) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return unauthorizedResponse('Authentication required');
    }

    // Get last accessed lesson with course info
    const lastLessonQuery = `
      SELECT 
        lp.id as progress_id,
        lp.lesson_id,
        lp.course_id,
        lp.status,
        lp.updated_at as last_accessed,
        l.title_en,
        l.title_ar,
        l.lesson_type,
        l.duration_minutes,
        c.slug,
        c.title_en as course_title_en,
        c.title_ar as course_title_ar,
        c.featured_image_url,
        m.id as module_id,
        m.title_en as module_title_en,
        m.order_index as module_order,
        l.order_index as lesson_order,
        e.progress_percentage as course_progress
      FROM lesson_progress lp
      JOIN lessons l ON lp.lesson_id = l.id
      JOIN modules m ON l.module_id = m.id
      JOIN courses c ON lp.course_id = c.id
      JOIN enrollments e ON lp.user_id = e.user_id AND lp.course_id = e.course_id
      WHERE lp.user_id = $1 
        AND e.status IN ('enrolled', 'in_progress')
        AND c.status = 'published'
        AND c.deleted_at IS NULL
        AND lp.status IN ('in_progress', 'completed')
      ORDER BY lp.updated_at DESC
      LIMIT 1
    `;

    const lastLessonResult = await sql.unsafe(lastLessonQuery, [userId]);

    if (lastLessonResult.length === 0) {
      // Return null if no last lesson found
      return successResponse(null, 'No last lesson found');
    }

    return successResponse(lastLessonResult[0], 'Last lesson retrieved successfully');

  } catch (error) {
    console.error('Error fetching last lesson:', error);
    return errorResponse('Failed to fetch last lesson', 500);
  }
}
