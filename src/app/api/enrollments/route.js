/**
 * POST /api/enrollments - Enroll user in a course
 * GET /api/enrollments/check/:courseId - Check if user is enrolled in a course
 */

import sql from '@/lib/db.js';
import { successResponse, errorResponse, unauthorizedResponse, forbiddenResponse, createdResponse, validationErrorResponse } from '@/lib/api-response.js';
import { logAuditAction } from '@/lib/rbac.js';

export async function POST(request) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return unauthorizedResponse('Authentication required');
    }

    const body = await request.json();
    const { courseId, pricingPlanId } = body;

    if (!courseId) {
      return validationErrorResponse({ courseId: 'Required' });
    }

    // Check if course exists and is published
    const courseResult = await sql`
      SELECT id, title_en, is_paid, enrollment_limit, current_enrollment_count
      FROM courses
      WHERE id = ${courseId} AND status = 'published' AND deleted_at IS NULL
      LIMIT 1
    `;

    if (courseResult.length === 0) {
      return errorResponse('Course not found', 404);
    }

    const course = courseResult[0];

    // Check enrollment limit
    if (course.enrollment_limit && course.current_enrollment_count >= course.enrollment_limit) {
      return forbiddenResponse('Course enrollment limit reached');
    }

    // Check if already enrolled
    const existingEnrollment = await sql`
      SELECT id FROM enrollments
      WHERE user_id = ${parseInt(userId)} AND course_id = ${courseId}
      LIMIT 1
    `;

    if (existingEnrollment.length > 0) {
      return errorResponse('Already enrolled in this course', 409);
    }

    // If course is paid, verify pricing plan exists
    if (course.is_paid && pricingPlanId) {
      const pricingPlan = await sql`
        SELECT id, price FROM pricing_plans
        WHERE id = ${pricingPlanId} AND course_id = ${courseId} AND is_active = true
        LIMIT 1
      `;

      if (pricingPlan.length === 0) {
        return errorResponse('Invalid pricing plan', 400);
      }
    }

    // Create enrollment
    const enrollmentResult = await sql`
      INSERT INTO enrollments (
        user_id, course_id, pricing_plan_id, status, 
        enrolled_at, started_at, progress_percentage, created_at, updated_at
      )
      VALUES (
        ${parseInt(userId)}, ${courseId}, ${pricingPlanId || null}, 'enrolled',
        NOW(), NOW(), 0, NOW(), NOW()
      )
      RETURNING id, user_id, course_id, status, enrolled_at, progress_percentage
    `;

    if (enrollmentResult.length === 0) {
      throw new Error('Failed to create enrollment');
    }

    const enrollment = enrollmentResult[0];

    // Update course enrollment count
    await sql`
      UPDATE courses 
      SET current_enrollment_count = current_enrollment_count + 1,
          updated_at = NOW()
      WHERE id = ${courseId}
    `;

    // Log action
    await logAuditAction(parseInt(userId), 'ENROLL_COURSE', 'courses', courseId, {
      courseTitle: course.title_en,
      pricingPlan: pricingPlanId || 'free'
    });

    return createdResponse(enrollment, 'Enrolled successfully');

  } catch (error) {
    console.error('Error enrolling in course:', error);
    return errorResponse(
      process.env.NODE_ENV === 'development' ? error.message : 'Failed to enroll',
      500
    );
  }
}
