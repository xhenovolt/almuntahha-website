/**
 * Admin Analytics API
 * Generate KPI and performance reports for superadmin dashboard
 */

import { NextResponse } from 'next/server';
import { getCurrentAuthUser } from '@/lib/supabase-auth';
import { supabase } from '@/lib/supabase-client';

/**
 * GET /api/admin/analytics?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
 * Fetch system-wide KPI metrics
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

    // Verify superadmin
    const { data: currentUser } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (currentUser?.role !== 'super_admin') {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate') || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const endDate = searchParams.get('endDate') || new Date().toISOString().split('T')[0];

    // User statistics
    const { data: allUsers, error: usersError } = await supabase
      .from('users')
      .select('id, role, created_at, last_login_at')
      .gte('created_at', startDate)
      .lte('created_at', endDate);

    if (usersError) throw usersError;

    const totalUsers = allUsers?.length || 0;
    const superAdmins = allUsers?.filter(u => u.role === 'super_admin').length || 0;
    const admins = allUsers?.filter(u => u.role === 'admin').length || 0;
    const teachers = allUsers?.filter(u => u.role === 'instructor').length || 0;
    const learners = allUsers?.filter(u => u.role === 'learner').length || 0;

    // Course statistics
    const { data: courses, error: coursesError } = await supabase
      .from('courses')
      .select('id, status, created_at')
      .is('deleted_at', null)
      .gte('created_at', startDate)
      .lte('created_at', endDate);

    if (coursesError) throw coursesError;

    const totalCourses = courses?.length || 0;
    const publishedCourses = courses?.filter(c => c.status === 'published').length || 0;
    const draftCourses = courses?.filter(c => c.status === 'draft').length || 0;

    // Enrollment statistics
    const { data: enrollments, error: enrollmentsError } = await supabase
      .from('enrollments')
      .select('id, status, enrolled_at')
      .gte('enrolled_at', startDate)
      .lte('enrolled_at', endDate);

    if (enrollmentsError) throw enrollmentsError;

    const totalEnrollments = enrollments?.length || 0;
    const completedEnrollments = enrollments?.filter(e => e.status === 'completed').length || 0;

    // Assignment statistics
    const { data: assignments } = await supabase
      .from('assignments')
      .select('id, created_at')
      .is('deleted_at', null)
      .gte('created_at', startDate)
      .lte('created_at', endDate);

    const totalAssignments = assignments?.length || 0;

    // Submission statistics
    const { data: submissions } = await supabase
      .from('submissions')
      .select('id, submitted_at, score')
      .gte('submitted_at', startDate)
      .lte('submitted_at', endDate);

    const totalSubmissions = submissions?.length || 0;
    const avgSubmissionScore = submissions && submissions.length > 0
      ? Math.round(submissions.reduce((sum, s) => sum + (s.score || 0), 0) / submissions.length)
      : 0;

    // Active users (with last_login in date range)
    const activeUsers = allUsers?.filter(u => 
      u.last_login_at && 
      new Date(u.last_login_at) >= new Date(startDate) &&
      new Date(u.last_login_at) <= new Date(endDate)
    ).length || 0;

    // Calculate adoption rate (enrollments / learners)
    const adoptionRate = learners > 0 ? Math.round((totalEnrollments / learners) * 100) : 0;

    // Calculate completion rate
    const completionRate = totalEnrollments > 0 
      ? Math.round((completedEnrollments / totalEnrollments) * 100)
      : 0;

    // Learner performance stats
    const { data: learnerPerf } = await supabase
      .from('learner_performance')
      .select('average_course_score, average_assignment_score, total_study_hours');

    const avgLearnerScore = learnerPerf && learnerPerf.length > 0
      ? Math.round(learnerPerf.reduce((sum, l) => sum + (l.average_course_score || 0), 0) / learnerPerf.length)
      : 0;

    const totalStudyHours = learnerPerf
      ? learnerPerf.reduce((sum, l) => sum + (l.total_study_hours || 0), 0)
      : 0;

    // Teacher performance stats
    const { data: teacherPerf } = await supabase
      .from('teacher_performance')
      .select('average_student_score, average_completion_rate, total_grading_hours');

    const avgTeacherStudentScore = teacherPerf && teacherPerf.length > 0
      ? Math.round(teacherPerf.reduce((sum, t) => sum + (t.average_student_score || 0), 0) / teacherPerf.length)
      : 0;

    const avgTeacherCompletionRate = teacherPerf && teacherPerf.length > 0
      ? Math.round(teacherPerf.reduce((sum, t) => sum + (t.average_completion_rate || 0), 0) / teacherPerf.length)
      : 0;

    return NextResponse.json({
      success: true,
      period: { startDate, endDate },
      users: {
        total: totalUsers,
        superAdmins,
        admins,
        teachers,
        learners,
        activeUsers
      },
      courses: {
        total: totalCourses,
        published: publishedCourses,
        draft: draftCourses
      },
      enrollments: {
        total: totalEnrollments,
        completed: completedEnrollments,
        adoptionRate,
        completionRate
      },
      assignments: {
        total: totalAssignments
      },
      submissions: {
        total: totalSubmissions,
        avgScore: avgSubmissionScore
      },
      learners: {
        avgScore: avgLearnerScore,
        totalStudyHours
      },
      teachers: {
        avgStudentScore: avgTeacherStudentScore,
        avgCompletionRate: avgTeacherCompletionRate
      }
    });
  } catch (error) {
    console.error('GET /api/admin/analytics error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
