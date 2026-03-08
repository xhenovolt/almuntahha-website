// src/lib/supabase-client.js
// Supabase Client for LMS
// Handles all database operations for the Learning Management System
// NOTE: Supabase transaction pooler does NOT support PREPARE statements
// All transactions must be brief and isolated.

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Create client for browser operations
export const supabase = createClient(supabaseUrl, supabaseKey);

// Check if service role key is valid (not a placeholder)
const isValidServiceRoleKey = supabaseServiceRoleKey && 
  !supabaseServiceRoleKey.includes('YOUR_SERVICE_ROLE_KEY') &&
  supabaseServiceRoleKey.length > 50;

// Create service client for server-side operations (if service role key is available)
export const supabaseAdmin = isValidServiceRoleKey
  ? createClient(supabaseUrl, supabaseServiceRoleKey)
  : supabase;

// ============================================================================
// HELPER FUNCTIONS FOR COMMON DATABASE OPERATIONS
// ============================================================================

/**
 * Get current authenticated user
 */
export async function getCurrentUser() {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    return user;
  } catch (error) {
    console.error('Error getting current user:', error);
    return null;
  }
}

/**
 * Get user profile by ID
 */
export async function getUserProfile(userId) {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching user profile:', error);
    return null;
  }
}

/**
 * Get learner profile with related data
 */
export async function getLearnerProfile(userId) {
  try {
    const { data, error } = await supabase
      .from('learners')
      .select(`
        *,
        user:users(*),
        classes:class_enrollments(class:classes(*)),
        progress:progress(*)
      `)
      .eq('user_id', userId)
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching learner profile:', error);
    return null;
  }
}

/**
 * Get teacher profile with related data
 */
export async function getTeacherProfile(userId) {
  try {
    const { data, error } = await supabase
      .from('teachers')
      .select(`
        *,
        user:users(*),
        classes:classes(*)
      `)
      .eq('user_id', userId)
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching teacher profile:', error);
    return null;
  }
}

/**
 * Get all classes for a teacher
 */
export async function getTeacherClasses(teacherId) {
  try {
    const { data, error } = await supabase
      .from('classes')
      .select(`
        *,
        enrollments:class_enrollments(count)
      `)
      .eq('teacher_id', teacherId)
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching teacher classes:', error);
    return [];
  }
}

/**
 * Get class details with enrollments
 */
export async function getClassDetails(classId) {
  try {
    const { data, error } = await supabase
      .from('classes')
      .select(`
        *,
        teacher:teachers(*),
        enrollments:class_enrollments(
          learner:learners(*)
        )
      `)
      .eq('id', classId)
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching class details:', error);
    return null;
  }
}

/**
 * Get lessons for a book with progress for a learner
 */
export async function getBookLessons(bookId, learnerId = null) {
  try {
    let query = supabase
      .from('lessons')
      .select(`
        *,
        progress:progress(*)
      `)
      .eq('book_id', bookId)
      .eq('is_published', true)
      .order('sequence_order', { ascending: true });
    
    if (learnerId) {
      query = query.eq('progress.learner_id', learnerId);
    }
    
    const { data, error } = await query;
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching book lessons:', error);
    return [];
  }
}

/**
 * Get learner progress for a lesson
 */
export async function getLessonProgress(learnerId, lessonId) {
  try {
    const { data, error } = await supabase
      .from('progress')
      .select('*')
      .eq('learner_id', learnerId)
      .eq('lesson_id', lessonId)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows
    return data || null;
  } catch (error) {
    console.error('Error fetching lesson progress:', error);
    return null;
  }
}

/**
 * Update lesson progress
 */
export async function updateLessonProgress(learnerId, lessonId, progressData) {
  try {
    const { data, error } = await supabase
      .from('progress')
      .upsert({
        learner_id: learnerId,
        lesson_id: lessonId,
        ...progressData,
        updated_at: new Date().toISOString()
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error updating lesson progress:', error);
    throw error;
  }
}

/**
 * Get learner's performance analytics
 */
export async function getLearnerAnalytics(learnerId, bookId = null) {
  try {
    let query = supabase
      .from('performance_analytics')
      .select('*')
      .eq('learner_id', learnerId);
    
    if (bookId) {
      query = query.eq('book_id', bookId);
    }
    
    const { data, error } = await query;
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching learner analytics:', error);
    return [];
  }
}

/**
 * Get class performance summary
 */
export async function getClassPerformance(classId) {
  try {
    const { data, error } = await supabase
      .from('class_performance_summary')
      .select('*')
      .eq('class_id', classId)
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching class performance:', error);
    return null;
  }
}

/**
 * Get learner's assignments
 */
export async function getLearnerAssignments(learnerId) {
  try {
    const { data, error } = await supabase
      .from('assignments')
      .select(`
        *,
        lesson:lessons(title, assignment_title)
      `)
      .eq('learner_id', learnerId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching learner assignments:', error);
    return [];
  }
}

/**
 * Submit an assignment
 */
export async function submitAssignment(assignmentData) {
  try {
    const { data, error } = await supabase
      .from('assignments')
      .insert(assignmentData)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error submitting assignment:', error);
    throw error;
  }
}

/**
 * Grade an assignment
 */
export async function gradeAssignment(assignmentId, gradeData) {
  try {
    const { data, error } = await supabase
      .from('assignments')
      .update({
        ...gradeData,
        is_graded: true,
        graded_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', assignmentId)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error grading assignment:', error);
    throw error;
  }
}

/**
 * Get unread notifications for user
 */
export async function getUserNotifications(userId, unreadOnly = false) {
  try {
    let query = supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId);
    
    if (unreadOnly) {
      query = query.eq('is_read', false);
    }
    
    const { data, error } = await query.order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return [];
  }
}

/**
 * Mark notification as read
 */
export async function markNotificationAsRead(notificationId) {
  try {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('id', notificationId);
    
    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return false;
  }
}

/**
 * Create notification
 */
export async function createNotification(notificationData) {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .insert(notificationData)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error;
  }
}

/**
 * Get messages for user
 */
export async function getUserMessages(userId, conversation = null) {
  try {
    let query = supabase
      .from('messages')
      .select(`
        *,
        sender:sender_id(first_name, last_name, profile_photo_url)
      `)
      .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`);
    
    if (conversation) {
      // conversation can be a userId for direct messages or groupId for group messages
      if (conversation.type === 'direct') {
        query = query.or(`and(sender_id.eq.${userId},recipient_id.eq.${conversation.id}),and(sender_id.eq.${conversation.id},recipient_id.eq.${userId})`);
      } else if (conversation.type === 'group') {
        query = query.eq('group_id', conversation.id);
      }
    }
    
    const { data, error } = await query.order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching messages:', error);
    return [];
  }
}

/**
 * Send message
 */
export async function sendMessage(messageData) {
  try {
    const { data, error } = await supabase
      .from('messages')
      .insert(messageData)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error sending message:', error);
    throw error;
  }
}

/**
 * Get books
 */
export async function getBooks(filters = {}) {
  try {
    let query = supabase
      .from('books')
      .select('*')
      .eq('is_active', true);
    
    if (filters.type) {
      query = query.eq('book_type', filters.type);
    }
    
    if (filters.language) {
      query = query.eq('language', filters.language);
    }
    
    const { data, error } = await query.order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching books:', error);
    return [];
  }
}

/**
 * Get book details with chapters and lessons
 */
export async function getBookDetails(bookId) {
  try {
    const { data, error } = await supabase
      .from('books')
      .select(`
        *,
        chapters:chapters(
          *,
          lessons:lessons(*)
        )
      `)
      .eq('id', bookId)
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching book details:', error);
    return null;
  }
}

/**
 * Get payment status for learner
 */
export async function getLearnerPaymentStatus(learnerId) {
  try {
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .eq('learner_id', learnerId)
      .order('payment_date', { ascending: false })
      .limit(1)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows
    return data || null;
  } catch (error) {
    console.error('Error fetching payment status:', error);
    return null;
  }
}

/**
 * Record payment
 */
export async function recordPayment(paymentData) {
  try {
    const { data, error } = await supabase
      .from('payments')
      .insert(paymentData)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error recording payment:', error);
    throw error;
  }
}

/**
 * Get learner groups
 */
export async function getLearnerGroups(classId = null, bookId = null) {
  try {
    let query = supabase
      .from('learner_groups')
      .select('*')
      .eq('is_active', true);
    
    if (classId) {
      query = query.eq('class_id', classId);
    }
    
    if (bookId) {
      query = query.eq('book_id', bookId);
    }
    
    const { data, error } = await query;
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching learner groups:', error);
    return [];
  }
}

/**
 * Get group members
 */
export async function getGroupMembers(groupId) {
  try {
    const { data, error } = await supabase
      .from('learner_group_members')
      .select(`
        *,
        learner:learners(
          user:users(*)
        )
      `)
      .eq('group_id', groupId);
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching group members:', error);
    return [];
  }
}

/**
 * Create learner group
 */
export async function createLearnerGroup(groupData) {
  try {
    const { data, error } = await supabase
      .from('learner_groups')
      .insert(groupData)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error creating learner group:', error);
    throw error;
  }
}

/**
 * Add member to group
 */
export async function addGroupMember(groupId, learnerId) {
  try {
    const { data, error } = await supabase
      .from('learner_group_members')
      .insert({ group_id: groupId, learner_id: learnerId })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error adding group member:', error);
    throw error;
  }
}

/**
 * Get system settings
 */
export async function getSystemSettings() {
  try {
    const { data, error } = await supabase
      .from('system_settings')
      .select('*');
    
    if (error) throw error;
    
    // Convert array to object for easier access
    const settings = {};
    data.forEach(setting => {
      settings[setting.setting_key] = setting.setting_value;
    });
    return settings;
  } catch (error) {
    console.error('Error fetching system settings:', error);
    return {};
  }
}

/**
 * Update system setting
 */
export async function updateSystemSetting(settingKey, settingValue) {
  try {
    const { data, error } = await supabase
      .from('system_settings')
      .update({ setting_value: settingValue, updated_at: new Date().toISOString() })
      .eq('setting_key', settingKey)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error updating system setting:', error);
    throw error;
  }
}

/**
 * Record audio/voice note
 */
export async function recordVoiceNote(voiceNoteData) {
  try {
    const { data, error } = await supabase
      .from('voice_notes')
      .insert(voiceNoteData)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error recording voice note:', error);
    throw error;
  }
}

/**
 * Get media for lesson or book
 */
export async function getMedia(lessonId = null, bookId = null) {
  try {
    let query = supabase
      .from('media')
      .select('*');
    
    if (lessonId) {
      query = query.eq('lesson_id', lessonId);
    } else if (bookId) {
      query = query.eq('book_id', bookId);
    }
    
    const { data, error } = await query;
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching media:', error);
    return [];
  }
}

/**
 * Track media upload
 */
export async function trackMediaUpload(mediaData) {
  try {
    const { data, error } = await supabase
      .from('media')
      .insert(mediaData)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error tracking media upload:', error);
    throw error;
  }
}

export default supabase;
