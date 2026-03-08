// src/lib/progress-analytics.js
// Progress Tracking and KPI Calculation System for LMS
// Handles automated KPI calculations, learner grouping, and ranking

import { supabase } from './supabase-client.js';

// ============================================================================
// PROGRESS TRACKING FUNCTIONS
// ============================================================================

/**
 * Calculate and update learner KPIs
 */
export async function updateLearnerKPIs(learnerId) {
  try {
    // Get all lessons for learner
    const { data: progress, error: progressError } = await supabase
      .from('progress')
      .select('*')
      .eq('learner_id', learnerId);

    if (progressError) throw progressError;

    if (!progress || progress.length === 0) {
      return null;
    }

    // Get unique books
    const { data: bookLessons, error: bookError } = await supabase
      .from('lessons')
      .select('id, book_id')
      .in('id', progress.map(p => p.lesson_id));

    if (bookError) throw bookError;

    const bookIds = [...new Set(bookLessons.map(bl => bl.book_id))];

    // Update analytics for each book
    const analyticsUpdates = [];

    for (const bookId of bookIds) {
      const bookProgress = progress.filter(p => 
        bookLessons
          .filter(bl => bl.book_id === bookId)
          .map(bl => bl.id)
          .includes(p.lesson_id)
      );

      const totalLessons = bookProgress.length;
      const completedLessons = bookProgress.filter(p => p.status === 'completed').length;
      const completionPercentage = totalLessons > 0 
        ? (completedLessons / totalLessons) * 100 
        : 0;

      const averageScore = bookProgress.length > 0
        ? bookProgress
            .filter(p => p.manual_score || p.auto_score)
            .reduce((sum, p) => sum + (p.manual_score || p.auto_score || 0), 0) / 
          bookProgress.filter(p => p.manual_score || p.auto_score).length
        : null;

      const totalTimeSpent = bookProgress.reduce((sum, p) => sum + (p.time_spent_seconds || 0), 0);

      analyticsUpdates.push({
        learnerId,
        bookId,
        completedLessons,
        totalLessons,
        completionPercentage,
        averageScore,
        timeSpentHours: totalTimeSpent / 3600,
        proficiencyLevel: calculateProficiencyLevel(completionPercentage, averageScore)
      });
    }

    // Insert/update analytics
    for (const update of analyticsUpdates) {
      const { error } = await supabase
        .from('performance_analytics')
        .upsert({
          learner_id: update.learnerId,
          book_id: update.bookId,
          total_lessons_assigned: update.totalLessons,
          total_lessons_completed: update.completedLessons,
          completion_percentage: update.completionPercentage,
          average_score: update.averageScore,
          time_spent_hours: update.timeSpentHours,
          proficiency_level: update.proficiencyLevel,
          last_updated: new Date().toISOString()
        });

      if (error) throw error;
    }

    return analyticsUpdates;
  } catch (error) {
    console.error('Error updating learner KPIs:', error);
    throw error;
  }
}

/**
 * Update class analytics
 */
export async function updateClassAnalytics(classId) {
  try {
    // Get all learners in class with their progress
    const { data: enrollments, error: enrollError } = await supabase
      .from('class_enrollments')
      .select('learner_id')
      .eq('class_id', classId);

    if (enrollError) throw enrollError;

    const learnerIds = enrollments.map(e => e.learner_id);

    // Update KPIs for all learners
    for (const learnerId of learnerIds) {
      await updateLearnerKPIs(learnerId);
    }

    return true;
  } catch (error) {
    console.error('Error updating class analytics:', error);
    throw error;
  }
}

/**
 * Update book analytics
 */
export async function updateBookAnalytics(bookId) {
  try {
    // Get all lessons in book
    const { data: lessons, error: lessonError } = await supabase
      .from('lessons')
      .select('id')
      .eq('book_id', bookId);

    if (lessonError) throw lessonError;

    const lessonIds = lessons.map(l => l.id);

    // Get all progress entries for book
    const { data: progress, error: progressError } = await supabase
      .from('progress')
      .select('learner_id')
      .in('lesson_id', lessonIds);

    if (progressError) throw progressError;

    // Update KPIs for all learners
    const uniqueLearnerIds = [...new Set(progress.map(p => p.learner_id))];
    for (const learnerId of uniqueLearnerIds) {
      await updateLearnerKPIs(learnerId);
    }

    return true;
  } catch (error) {
    console.error('Error updating book analytics:', error);
    throw error;
  }
}

// ============================================================================
// PROFICIENCY LEVEL CALCULATION
// ============================================================================

/**
 * Calculate proficiency level based on completion and score
 */
export function calculateProficiencyLevel(completionPercentage, averageScore = 0) {
  const score = (completionPercentage * 0.6) + (averageScore * 0.4);

  if (score >= 80) return 'advanced';
  if (score >= 50) return 'intermediate';
  return 'beginner';
}

/**
 * Calculate proficiency score (0-100)
 */
export function calculateProficiencyScore(completionPercentage, averageScore = 0) {
  return (completionPercentage * 0.6) + (averageScore * 0.4);
}

// ============================================================================
// LEARNER GROUPING & CLUSTERING
// ============================================================================

/**
 * Automatically group learners by proficiency level
 */
export async function autoGroupLearners(classId = null, bookId = null) {
  try {
    if (!classId && !bookId) {
      throw new Error('Either classId or bookId is required');
    }

    let learnerQuery = supabase.from('learners').select('id,proficiency_level');

    if (classId) {
      learnerQuery = learnerQuery.eq('primary_class_id', classId);
    }
    if (bookId) {
      // This would require joining with progress, handled differently
      // For now, filter by learners with progress in this book
      const { data: progressData } = await supabase
        .from('progress')
        .select('learner_id')
        .in('lesson_id', 
          (await supabase
            .from('lessons')
            .select('id')
            .eq('book_id', bookId)
          ).data.map(l => l.id)
        );

      const learnerIds = [...new Set(progressData.map(p => p.learner_id))];
      learnerQuery = supabase
        .from('learners')
        .select('id,proficiency_level')
        .in('id', learnerIds);
    }

    const { data: learners, error: learnerError } = await learnerQuery;

    if (learnerError) throw learnerError;

    // Group by proficiency level
    const groups = {
      beginner: [],
      intermediate: [],
      advanced: []
    };

    for (const learner of learners) {
      const proficiency = learner.proficiency_level || 'beginner';
      groups[proficiency].push(learner.id);
    }

    // Create or update groups
    const createdGroups = [];

    for (const [proficiency, learnerIds] of Object.entries(groups)) {
      if (learnerIds.length === 0) continue;

      // Check if group already exists
      let groupQuery = supabase
        .from('learner_groups')
        .select('id')
        .eq('proficiency_level', proficiency)
        .eq('is_active', true);

      if (classId) {
        groupQuery = groupQuery.eq('class_id', classId);
      } else {
        groupQuery = groupQuery.eq('book_id', bookId);
      }

      const { data: existingGroup } = await groupQuery.single();

      let groupId;

      if (existingGroup) {
        groupId = existingGroup.id;

        // Clear existing members
        await supabase
          .from('learner_group_members')
          .delete()
          .eq('group_id', groupId);
      } else {
        // Create new group
        const groupName = `${proficiency.charAt(0).toUpperCase() + proficiency.slice(1)} Learners`;
        const { data: newGroup, error: createError } = await supabase
          .from('learner_groups')
          .insert({
            group_name: groupName,
            class_id: classId || null,
            book_id: bookId || null,
            proficiency_level: proficiency,
            description: `Auto-grouped ${proficiency} learners`,
            is_active: true
          })
          .select()
          .single();

        if (createError) throw createError;
        groupId = newGroup.id;
      }

      // Add members to group
      const memberInserts = learnerIds.map(learnerId => ({
        group_id: groupId,
        learner_id: learnerId
      }));

      const { error: memberError } = await supabase
        .from('learner_group_members')
        .insert(memberInserts);

      if (memberError && memberError.code !== '23505') { // 23505 = unique violation, ignore
        throw memberError;
      }

      createdGroups.push({
        id: groupId,
        proficiencyLevel: proficiency,
        memberCount: learnerIds.length
      });
    }

    return createdGroups;
  } catch (error) {
    console.error('Error auto-grouping learners:', error);
    throw error;
  }
}

// ============================================================================
// RANKING & LEADERBOARDS
// ============================================================================

/**
 * Calculate learner ranking within a class
 */
export async function calculateClassRanking(classId) {
  try {
    const { data: analytics, error } = await supabase
      .from('performance_analytics')
      .select(`
        learner_id,
        completion_percentage,
        average_score
      `)
      .in('book_id', 
        (await supabase
          .from('lessons')
          .select('book_id')
          .in('id',
            (await supabase
              .from('lesson_assignments')
              .select('lesson_id')
              .eq('class_id', classId)
            ).data.map(la => la.lesson_id)
          )
        ).data.map(l => l.book_id)
      );

    if (error) throw error;

    // Sort by completion and score
    const ranked = analytics
      .sort((a, b) => {
        const scoreDiff = calculateProficiencyScore(b.completion_percentage, b.average_score) -
                         calculateProficiencyScore(a.completion_percentage, a.average_score);
        return scoreDiff;
      })
      .map((item, index) => ({
        learner_id: item.learner_id,
        rank: index + 1,
        score: calculateProficiencyScore(item.completion_percentage, item.average_score)
      }));

    // Update rankings in database
    for (const ranking of ranked) {
      await supabase
        .from('performance_analytics')
        .update({ class_ranking: ranking.rank })
        .eq('learner_id', ranking.learner_id);
    }

    return ranked;
  } catch (error) {
    console.error('Error calculating class ranking:', error);
    throw error;
  }
}

/**
 * Calculate learner ranking for a specific book
 */
export async function calculateBookRanking(bookId) {
  try {
    const { data: analytics, error } = await supabase
      .from('performance_analytics')
      .select('*')
      .eq('book_id', bookId)
      .order('completion_percentage', { ascending: false })
      .order('average_score', { ascending: false });

    if (error) throw error;

    // Update rankings
    for (let i = 0; i < analytics.length; i++) {
      await supabase
        .from('performance_analytics')
        .update({ book_ranking: i + 1 })
        .eq('id', analytics[i].id);
    }

    return analytics.map((item, index) => ({
      learner_id: item.learner_id,
      rank: index + 1,
      completionPercentage: item.completion_percentage,
      averageScore: item.average_score
    }));
  } catch (error) {
    console.error('Error calculating book ranking:', error);
    throw error;
  }
}

/**
 * Get top performers
 */
export async function getTopPerformers(limit = 10, bookId = null, classId = null) {
  try {
    let query = supabase
      .from('performance_analytics')
      .select(`
        learner_id,
        completion_percentage,
        average_score,
        proficiency_level,
        learner:learners(
          user:users(first_name, last_name, profile_photo_url)
        )
      `)
      .order('completion_percentage', { ascending: false })
      .order('average_score', { ascending: false })
      .limit(limit);

    if (bookId) {
      query = query.eq('book_id', bookId);
    }

    const { data, error } = await query;

    if (error) throw error;

    return data;
  } catch (error) {
    console.error('Error fetching top performers:', error);
    return [];
  }
}

// ============================================================================
// PERFORMANCE REPORTS
// ============================================================================

/**
 * Generate learner progress report
 */
export async function generateLearnerReport(learnerId) {
  try {
    const [learner, analytics, progress, assignments] = await Promise.all([
      supabase.from('learners').select('*, user:users(*)').eq('id', learnerId).single(),
      supabase.from('performance_analytics').select('*').eq('learner_id', learnerId),
      supabase.from('progress').select('*').eq('learner_id', learnerId),
      supabase.from('assignments').select('*').eq('learner_id', learnerId)
    ]);

    return {
      learner: learner.data,
      analytics: analytics.data,
      progress: progress.data,
      assignments: assignments.data,
      summary: {
        totalBooksStarted: new Set(analytics.data.map(a => a.book_id)).size,
        avgCompletionPercentage: analytics.data.length > 0
          ? analytics.data.reduce((sum, a) => sum + a.completion_percentage, 0) / analytics.data.length
          : 0,
        avgScore: analytics.data.length > 0
          ? analytics.data.filter(a => a.average_score).reduce((sum, a) => sum + a.average_score, 0) / analytics.data.filter(a => a.average_score).length
          : 0,
        assignmentsSubmitted: assignments.data.length,
        assignmentsGraded: assignments.data.filter(a => a.is_graded).length,
        totalTimeSpentHours: analytics.data.length > 0
          ? analytics.data.reduce((sum, a) => sum + (a.time_spent_hours || 0), 0)
          : 0
      }
    };
  } catch (error) {
    console.error('Error generating learner report:', error);
    throw error;
  }
}

/**
 * Generate class performance report
 */
export async function generateClassReport(classId) {
  try {
    const { data: enrollments } = await supabase
      .from('class_enrollments')
      .select('learner_id')
      .eq('class_id', classId);

    const learnerIds = enrollments.map(e => e.learner_id);

    const { data: analytics } = await supabase
      .from('performance_analytics')
      .select('*')
      .in('learner_id', learnerIds);

    return {
      classId,
      totalLearners: learnerIds.length,
      avgCompletionPercentage: analytics.length > 0
        ? analytics.reduce((sum, a) => sum + a.completion_percentage, 0) / analytics.length
        : 0,
      avgScore: analytics.filter(a => a.average_score).length > 0
        ? analytics.filter(a => a.average_score).reduce((sum, a) => sum + a.average_score, 0) / analytics.filter(a => a.average_score).length
        : 0,
      proficiencyDistribution: {
        beginner: analytics.filter(a => a.proficiency_level === 'beginner').length,
        intermediate: analytics.filter(a => a.proficiency_level === 'intermediate').length,
        advanced: analytics.filter(a => a.proficiency_level === 'advanced').length
      },
      topPerformers: analytics
        .sort((a, b) => (b.completion_percentage * 0.6 + (b.average_score || 0) * 0.4) - (a.completion_percentage * 0.6 + (a.average_score || 0) * 0.4))
        .slice(0, 5)
    };
  } catch (error) {
    console.error('Error generating class report:', error);
    throw error;
  }
}

export default {
  updateLearnerKPIs,
  updateClassAnalytics,
  updateBookAnalytics,
  calculateProficiencyLevel,
  calculateProficiencyScore,
  autoGroupLearners,
  calculateClassRanking,
  calculateBookRanking,
  getTopPerformers,
  generateLearnerReport,
  generateClassReport
};
