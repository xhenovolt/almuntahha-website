// src/app/api/lms/analytics/route.js
// LMS Analytics and KPI endpoints

import { getCurrentUser, getLearnerAnalytics, getClassPerformance } from '@/lib/supabase-client.js';
import { supabaseAdmin } from '@/lib/supabase-client.js';

// GET /api/lms/analytics
export async function GET(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // 'learner', 'class', 'book', 'teacher'
    const targetId = searchParams.get('id');

    if (!type || !targetId) {
      return Response.json({
        error: 'type and id parameters required'
      }, { status: 400 });
    }

    let data;

    switch (type) {
      case 'learner':
        const { data: learnerData } = await supabaseAdmin
          .from('learner_dashboard_summary')
          .select('*')
          .eq('learner_id', targetId)
          .single();
        data = learnerData;
        break;

      case 'class':
        const { data: classData } = await supabaseAdmin
          .from('class_performance_summary')
          .select('*')
          .eq('class_id', targetId)
          .single();
        data = classData;
        break;

      case 'book':
        const { data: bookData } = await supabaseAdmin
          .from('book_completion_stats')
          .select('*')
          .eq('book_id', targetId)
          .single();
        data = bookData;
        break;

      case 'teacher':
        // Get all classes for teacher and their aggregate stats
        const { data: teacherClasses } = await supabaseAdmin
          .from('class_performance_summary')
          .select('*')
          .eq('teacher_id', targetId);
        
        const aggregateStats = {
          totalClasses: teacherClasses?.length || 0,
          totalLearners: teacherClasses?.reduce((sum, c) => sum + (c.total_learners || 0), 0) || 0,
          avgCompletionPercentage: teacherClasses?.length 
            ? (teacherClasses.reduce((sum, c) => sum + (c.avg_completion_percentage || 0), 0) / teacherClasses.length).toFixed(2)
            : 0,
          avgScore: teacherClasses?.length
            ? (teacherClasses.reduce((sum, c) => sum + (c.avg_score || 0), 0) / teacherClasses.length).toFixed(2)
            : 0,
          classes: teacherClasses || []
        };
        data = aggregateStats;
        break;

      default:
        return Response.json({
          error: 'Invalid type. Must be: learner, class, book, or teacher'
        }, { status: 400 });
    }

    return Response.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/lms/analytics/learner-groups
// Auto-group learners by proficiency level
export async function POST(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { classId, bookId } = body;

    if (!classId && !bookId) {
      return Response.json({
        error: 'Either classId or bookId is required'
      }, { status: 400 });
    }

    // Get learners and their proficiency levels
    const { data: learners } = await supabaseAdmin
      .from('learners')
      .select(`
        *,
        performance:performance_analytics(proficiency_level)
      `)
      .eq(classId ? 'primary_class_id' : 'book_id', classId || bookId);

    if (!learners) {
      return Response.json({ success: true, data: [] });
    }

    // Group by proficiency
    const groups = {};
    learners.forEach(learner => {
      const proficiency = learner.performance?.[0]?.proficiency_level || 'beginner';
      if (!groups[proficiency]) {
        groups[proficiency] = [];
      }
      groups[proficiency].push(learner);
    });

    // Create groups in database
    const createdGroups = [];
    for (const [proficiency, learnersInGroup] of Object.entries(groups)) {
      const { data: group } = await supabaseAdmin
        .from('learner_groups')
        .insert({
          group_name: `${proficiency.charAt(0).toUpperCase() + proficiency.slice(1)} Learners`,
          class_id: classId || null,
          book_id: bookId || null,
          proficiency_level: proficiency,
          description: `Auto-grouped ${proficiency} learners`,
          is_active: true
        })
        .select()
        .single();

      // Add members to group
      if (group) {
        for (const learner of learnersInGroup) {
          await supabaseAdmin
            .from('learner_group_members')
            .insert({
              group_id: group.id,
              learner_id: learner.id
            });
        }
        createdGroups.push({
          ...group,
          memberCount: learnersInGroup.length
        });
      }
    }

    return Response.json({
      success: true,
      message: 'Learner groups created automatically',
      data: createdGroups
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating learner groups:', error);
    return Response.json({ error: error.message }, { status: 400 });
  }
}
