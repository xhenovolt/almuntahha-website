/**
 * GET /api/enrollments/check/[courseId] - Check if user is enrolled in a course
 */

import sql from '@/lib/db.js';
import { successResponse, errorResponse, unauthorizedResponse } from '@/lib/api-response.js';

export async function GET(request, { params }) {
  try {
    const userId = request.headers.get('x-user-id');
    const { courseId } = params;

    if (!userId) {
      return unauthorizedResponse('Authentication required');
    }

    const enrollmentResult = await sql`
      SELECT 
        e.id,
        e.status,
        e.progress_percentage,
        e.enrolled_at,
        e.completed_at,
        COUNT(DISTINCT l.id) as total_lessons,
        COUNT(DISTINCT CASE WHEN lp.status = 'completed' THEN lp.id END) as completed_lessons
      FROM enrollments e
      LEFT JOIN lessons l ON e.course_id = l.course_id AND l.deleted_at IS NULL
      LEFT JOIN lesson_progress lp ON e.user_id = lp.user_id AND l.id = lp.lesson_id
      WHERE e.user_id = ${parseInt(userId)} AND e.course_id = ${courseId}
      GROUP BY e.id
      LIMIT 1
    `;

    if (enrollmentResult.length === 0) {
      return successResponse({ isEnrolled: false }, 'Not enrolled');
    }

    const enrollment = enrollmentResult[0];

    return successResponse({
      isEnrolled: true,
      status: enrollment.status,
      progressPercentage: enrollment.progress_percentage,
      enrolledAt: enrollment.enrolled_at,
      completedAt: enrollment.completed_at,
      totalLessons: enrollment.total_lessons,
      completedLessons: enrollment.completed_lessons
    }, 'Enrollment status retrieved');

  } catch (error) {
    console.error('Error checking enrollment:', error);
    return errorResponse('Failed to check enrollment', 500);
  }
}
