/**
 * GET /api/learner/enrollments - Get user's enrolled courses with progress
 */

import sql from '@/lib/db.js';
import { successResponse, errorResponse, unauthorizedResponse } from '@/lib/api-response.js';

export async function GET(request) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return unauthorizedResponse('Authentication required');
    }

    // Get user's enrollments with course info and progress
    const enrollmentsQuery = `
      SELECT 
        e.id,
        e.course_id,
        e.status,
        e.enrolled_at,
        e.started_at,
        e.completed_at,
        e.progress_percentage,
        c.id as course_id,
        c.slug,
        c.title_en,
        c.title_ar,
        c.short_description_en,
        c.featured_image_url,
        c.estimated_hours,
        c.difficulty_level,
        u.full_name as instructor_name,
        COUNT(DISTINCT l.id) as total_lessons,
        COUNT(DISTINCT CASE WHEN lp.status = 'completed' THEN lp.id END) as completed_lessons,
        MAX(lp.updated_at) as last_accessed_at
      FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      LEFT JOIN users u ON c.primary_instructor_id = u.id
      LEFT JOIN lessons l ON c.id = l.course_id AND l.deleted_at IS NULL
      LEFT JOIN lesson_progress lp ON e.user_id = lp.user_id AND l.id = lp.lesson_id
      WHERE e.user_id = $1 
        AND e.status IN ('enrolled', 'in_progress')
        AND c.status = 'published'
        AND c.deleted_at IS NULL
      GROUP BY e.id, c.id, u.id
      ORDER BY e.updated_at DESC
    `;

    const enrollments = await sql.unsafe(enrollmentsQuery, [userId]);

    return successResponse({
      items: enrollments || []
    }, 'Enrollments retrieved successfully');

  } catch (error) {
    console.error('Error fetching enrollments:', error);
    return errorResponse('Failed to fetch enrollments', 500);
  }
}
