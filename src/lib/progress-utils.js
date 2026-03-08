/**
 * Progress Utilities
 * Calculate and update learner and teacher progress/KPI metrics
 */

import { supabase } from './supabase-client';

/**
 * Update course progress for a learner
 * Call this whenever a lesson is marked complete
 */
export async function updateCourseProgress(userId, courseId) {
  try {
    // Get total and completed lessons for this course
    const { data: lessons, error: lessonsError } = await supabase
      .from('lessons')
      .select('id')
      .eq('course_id', courseId)
      .is('deleted_at', null);

    if (lessonsError) throw lessonsError;

    const totalLessons = lessons?.length || 0;

    // Get completed lessons for this user
    const { data: progress, error: progressError } = await supabase
      .from('lesson_progress')
      .select('id')
      .eq('learner_id', userId)
      .eq('status', 'completed')
      .in('lesson_id', lessons?.map(l => l.id) || []);

    if (progressError) throw progressError;

    const completedLessons = progress?.length || 0;
    const progressPercentage = totalLessons > 0 
      ? Math.round((completedLessons / totalLessons) * 100)
      : 0;

    // Get total study time for this course
    const { data: timeData } = await supabase
      .from('lesson_progress')
      .select('time_spent_minutes')
      .eq('learner_id', userId)
      .in('lesson_id', lessons?.map(l => l.id) || []);

    const timeSpent = timeData?.reduce((sum, t) => sum + (t.time_spent_minutes || 0), 0) || 0;

    // Get average score for assignments in this course
    const { data: assignments } = await supabase
      .from('assignments')
      .select('id')
      .eq('course_id', courseId)
      .is('deleted_at', null);

    let avgScore = 0;
    if (assignments && assignments.length > 0) {
      const { data: submissions } = await supabase
        .from('submissions')
        .select('score')
        .eq('learner_id', userId)
        .in('assignment_id', assignments.map(a => a.id))
        .not('score', 'is', null);

      if (submissions && submissions.length > 0) {
        avgScore = Math.round(
          submissions.reduce((sum, s) => sum + (s.score || 0), 0) / submissions.length
        );
      }
    }

    // Get last accessed lesson
    const { data: lastLesson } = await supabase
      .from('lesson_progress')
      .select('lesson_id, updated_at')
      .eq('learner_id', userId)
      .in('lesson_id', lessons?.map(l => l.id) || [])
      .order('updated_at', { ascending: false })
      .limit(1)
      .single();

    // Determine status
    let status = 'enrolled';
    if (progressPercentage === 100) {
      status = 'completed';
    } else if (progressPercentage > 0) {
      status = 'in_progress';
    }

    // Update or create course_progress record
    const { data: existing } = await supabase
      .from('course_progress')
      .select('id')
      .eq('learner_id', userId)
      .eq('course_id', courseId)
      .single();

    const progressData = {
      learner_id: userId,
      course_id: courseId,
      total_lessons: totalLessons,
      completed_lessons: completedLessons,
      current_lesson_id: lastLesson?.lesson_id,
      overall_progress_percentage: progressPercentage,
      time_spent_minutes: timeSpent,
      average_score: avgScore,
      status,
      updated_at: new Date().toISOString()
    };

    let result;
    if (existing) {
      const { data, error } = await supabase
        .from('course_progress')
        .update(progressData)
        .eq('learner_id', userId)
        .eq('course_id', courseId)
        .select()
        .single();

      if (error) throw error;
      result = data;
    } else {
      const { data, error } = await supabase
        .from('course_progress')
        .insert({
          ...progressData,
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;
      result = data;
    }

    // If course completed, update completion_date
    if (status === 'completed' && !existing?.completion_date) {
      await supabase
        .from('course_progress')
        .update({ completion_date: new Date().toISOString() })
        .eq('learner_id', userId)
        .eq('course_id', courseId);
    }

    return result;
  } catch (error) {
    console.error('Error updating course progress:', error);
    throw error;
  }
}

/**
 * Calculate and update learner KPI metrics
 * Call this when learner completes a course or assignment
 */
export async function calculateLearnerKPI(userId) {
  try {
    // Get enrollments
    const { data: enrollments } = await supabase
      .from('enrollments')
      .select('id, status')
      .eq('user_id', userId);

    const totalEnrolled = enrollments?.length || 0;
    const completed = enrollments?.filter(e => e.status === 'completed').length || 0;
    const inProgress = enrollments?.filter(e => e.status === 'in_progress').length || 0;

    // Get course performance
    const { data: courseProgress } = await supabase
      .from('course_progress')
      .select('average_score')
      .eq('learner_id', userId)
      .not('average_score', 'is', null);

    const avgCourseScore = courseProgress && courseProgress.length > 0
      ? Math.round(courseProgress.reduce((sum, c) => sum + c.average_score, 0) / courseProgress.length)
      : 0;

    // Get assignment performance
    const { data: submissions } = await supabase
      .from('submissions')
      .select('score')
      .eq('learner_id', userId)
      .not('score', 'is', null);

    const totalAssignments = submissions?.length || 0;
    const completedAssignments = totalAssignments; // All have scores = completed
    const avgAssignmentScore = submissions && submissions.length > 0
      ? Math.round(submissions.reduce((sum, s) => sum + (s.score || 0), 0) / submissions.length)
      : 0;

    // Get study hours (from lesson_progress)
    const { data: lessonTime } = await supabase
      .from('lesson_progress')
      .select('time_spent_minutes')
      .eq('learner_id', userId);

    const totalHours = lessonTime
      ? Math.round(lessonTime.reduce((sum, t) => sum + (t.time_spent_minutes || 0), 0) / 60)
      : 0;

    // Get last activity
    const { data: lastActivity } = await supabase
      .from('lesson_progress')
      .select('updated_at')
      .eq('learner_id', userId)
      .order('updated_at', { ascending: false })
      .limit(1)
      .single();

    // Update or create learner_performance record
    const { data: existing } = await supabase
      .from('learner_performance')
      .select('id')
      .eq('learner_id', userId)
      .single();

    const perfData = {
      learner_id: userId,
      total_courses_enrolled: totalEnrolled,
      completed_courses: completed,
      in_progress_courses: inProgress,
      average_course_score: avgCourseScore,
      total_study_hours: totalHours,
      total_assignments: totalAssignments,
      completed_assignments: completedAssignments,
      average_assignment_score: avgAssignmentScore,
      last_activity: lastActivity?.updated_at,
      updated_at: new Date().toISOString()
    };

    if (existing) {
      const { data, error } = await supabase
        .from('learner_performance')
        .update(perfData)
        .eq('learner_id', userId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } else {
      const { data, error } = await supabase
        .from('learner_performance')
        .insert({
          ...perfData,
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    }
  } catch (error) {
    console.error('Error calculating learner KPI:', error);
    throw error;
  }
}

/**
 * Calculate and update teacher KPI metrics
 * Call this when teacher's courses or student performance changes
 */
export async function calculateTeacherKPI(teacherId) {
  try {
    // Get teacher's courses
    const { data: courses } = await supabase
      .from('courses')
      .select('id')
      .eq('primary_instructor_id', teacherId)
      .is('deleted_at', null);

    const totalCourses = courses?.length || 0;
    const courseIds = courses?.map(c => c.id) || [];

    // Get total students (unique learners enrolled)
    const { data: enrollments } = await supabase
      .from('enrollments')
      .select('user_id')
      .in('course_id', courseIds);

    const uniqueStudents = enrollments ? [...new Set(enrollments.map(e => e.user_id))].length : 0;

    // Get assignments
    const { data: assignments } = await supabase
      .from('assignments')
      .select('id')
      .in('course_id', courseIds)
      .is('deleted_at', null);

    const totalAssignments = assignments?.length || 0;

    // Get graded submissions
    const { data: submissions } = await supabase
      .from('submissions')
      .select('score')
      .in('assignment_id', assignments?.map(a => a.id) || [])
      .not('score', 'is', null)
      .not('graded_by', 'is', null);

    const gradedAssignments = submissions?.length || 0;

    // Calculate average student score
    const avgStudentScore = submissions && submissions.length > 0
      ? Math.round(submissions.reduce((sum, s) => sum + (s.score || 0), 0) / submissions.length)
      : 0;

    // Calculate completion rate
    const { data: courseProgress } = await supabase
      .from('course_progress')
      .select('overall_progress_percentage')
      .in('course_id', courseIds);

    const avgCompletionRate = courseProgress && courseProgress.length > 0
      ? Math.round(courseProgress.reduce((sum, c) => sum + c.overall_progress_percentage, 0) / courseProgress.length)
      : 0;

    // Calculate grading time (sum of grading_hours if available)
    const totalGradingHours = 0; // TODO: Add grading_hours to submissions table if needed

    // Get last activity
    const { data: lastActivity } = await supabase
      .from('submissions')
      .select('graded_at')
      .in('assignment_id', assignments?.map(a => a.id) || [])
      .not('graded_at', 'is', null)
      .order('graded_at', { ascending: false })
      .limit(1)
      .single();

    // Update or create teacher_performance record
    const { data: existing } = await supabase
      .from('teacher_performance')
      .select('id')
      .eq('teacher_id', teacherId)
      .single();

    const perfData = {
      teacher_id: teacherId,
      total_courses: totalCourses,
      total_students: uniqueStudents,
      assignments_assigned: totalAssignments,
      assignments_graded: gradedAssignments,
      average_student_score: avgStudentScore,
      average_completion_rate: avgCompletionRate,
      total_grading_hours: totalGradingHours,
      last_activity: lastActivity?.graded_at,
      updated_at: new Date().toISOString()
    };

    if (existing) {
      const { data, error } = await supabase
        .from('teacher_performance')
        .update(perfData)
        .eq('teacher_id', teacherId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } else {
      const { data, error } = await supabase
        .from('teacher_performance')
        .insert({
          ...perfData,
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    }
  } catch (error) {
    console.error('Error calculating teacher KPI:', error);
    throw error;
  }
}

/**
 * Mark a lesson as complete for a learner
 * Updates lesson_progress and cascades to course_progress
 */
export async function markLessonComplete(userId, lessonId, timeSpentMinutes = 0) {
  try {
    // Get lesson to find course
    const { data: lesson } = await supabase
      .from('lessons')
      .select('course_id')
      .eq('id', lessonId)
      .single();

    if (!lesson) {
      throw new Error('Lesson not found');
    }

    // Update or create lesson_progress
    const { data: existing } = await supabase
      .from('lesson_progress')
      .select('id')
      .eq('learner_id', userId)
      .eq('lesson_id', lessonId)
      .single();

    if (existing) {
      await supabase
        .from('lesson_progress')
        .update({
          status: 'completed',
          completed_at: new Date().toISOString(),
          time_spent_minutes: timeSpentMinutes,
          updated_at: new Date().toISOString()
        })
        .eq('learner_id', userId)
        .eq('lesson_id', lessonId);
    } else {
      await supabase
        .from('lesson_progress')
        .insert({
          learner_id: userId,
          lesson_id: lessonId,
          status: 'completed',
          completed_at: new Date().toISOString(),
          time_spent_minutes: timeSpentMinutes,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
    }

    // Update course progress
    return await updateCourseProgress(userId, lesson.course_id);
  } catch (error) {
    console.error('Error marking lesson complete:', error);
    throw error;
  }
}
