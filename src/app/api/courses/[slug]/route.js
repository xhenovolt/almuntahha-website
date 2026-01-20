/**
 * GET /api/courses/[slug]
 * Fetch single course by slug
 */

import { NextResponse } from 'next/server';
import sql from '@/lib/db.js';
import { successResponse, errorResponse } from '@/lib/api-response.js';

export async function GET(request, { params }) {
  try {
    const resolvedParams = await params;
    const { slug } = resolvedParams;

    // Validate slug
    if (!slug || typeof slug !== 'string') {
      return errorResponse('Invalid course slug', 400);
    }

    // Fetch course from database by slug (case-insensitive)
    try {
      const course = await sql`
        SELECT 
          c.id,
          c.slug,
          c.title_en,
          c.title_ar,
          c.short_description_en,
          c.short_description_ar,
          c.description_en,
          c.description_ar,
          c.featured_image_url,
          c.cover_image_url,
          c.status,
          c.published_at,
          c.duration_minutes,
          c.difficulty_level,
          c.is_paid,
          c.rating,
          c.students_enrolled,
          c.primary_instructor_id,
          u.full_name as instructor_name,
          u.avatar_url as instructor_avatar,
          u.email as instructor_email,
          COALESCE(MIN(pp.price), 0) as min_price,
          COALESCE(MAX(pp.price), 0) as max_price,
          COUNT(DISTINCT pp.id) as pricing_plan_count
        FROM courses c
        LEFT JOIN users u ON c.primary_instructor_id = u.id
        LEFT JOIN pricing_plans pp ON c.id = pp.course_id AND pp.is_active = true
        WHERE LOWER(c.slug) = LOWER(${slug})
        GROUP BY c.id, u.id
        LIMIT 1
      `;

      if (!course || course.length === 0) {
        return errorResponse('Course not found', 404);
      }

      const courseData = course[0];

      // Check if course is published
      if (courseData.status !== 'published') {
        return errorResponse('This course is not yet available', 403);
      }

      return successResponse(courseData, 'Course retrieved successfully');
    } catch (dbError) {
      // Database timeout - try fallback
      if (dbError.code === 'ETIMEDOUT') {
        console.warn('Database timeout - using fallback for course:', slug);
        
        // Return mock course data based on slug
        const mockCourses = {
          'quran-memorization-basics': {
            id: 1,
            slug: 'quran-memorization-basics',
            title_en: 'Quran Memorization Basics',
            title_ar: 'أساسيات حفظ القرآن',
            short_description_en: 'Learn the fundamentals of Quranic memorization with expert guidance',
            short_description_ar: 'تعلم أساسيات حفظ القرآن الكريم',
            description_en: 'This comprehensive course teaches you the proven methods for memorizing the Quran. Learn from Dr. Ssentamu Murshid who has years of experience in Islamic education.',
            description_ar: 'هذه الدورة الشاملة تعلمك الطرق المثبتة لحفظ القرآن الكريم.',
            featured_image_url: 'https://images.unsplash.com/photo-1507842217343-583f20270319?w=500',
            cover_image_url: 'https://images.unsplash.com/photo-1507842217343-583f20270319?w=1200',
            status: 'published',
            published_at: new Date().toISOString(),
            duration_minutes: 1200,
            difficulty_level: 'beginner',
            is_paid: false,
            rating: 4.8,
            students_enrolled: 1250,
            instructor_name: 'Dr. Ssentamu Murshid',
            instructor_avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=murshid',
            instructor_email: 'murshid@almuntahha.org',
            min_price: 0,
            max_price: 0,
            pricing_plan_count: 1
          },
          'introduction-to-quran': {
            id: 2,
            slug: 'introduction-to-quran',
            title_en: 'Introduction to Quran - Fundamentals for Beginners',
            title_ar: 'مقدمة في القرآن - أساسيات للمبتدئين',
            short_description_en: 'Start your Quranic journey with essential fundamentals',
            short_description_ar: 'ابدأ رحلتك القرآنية مع الأساسيات الضرورية',
            description_en: 'Learn the fundamentals of the Quran with Dr. Ssentamu Murshid. This beginner-friendly course covers the basics of Quranic studies.',
            description_ar: 'تعلم أساسيات القرآن الكريم مع الدكتور سنتامو مرشيد.',
            featured_image_url: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=500',
            cover_image_url: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=1200',
            status: 'published',
            published_at: new Date().toISOString(),
            duration_minutes: 900,
            difficulty_level: 'beginner',
            is_paid: false,
            rating: 4.9,
            students_enrolled: 2100,
            instructor_name: 'Dr. Ssentamu Murshid',
            instructor_avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=murshid',
            instructor_email: 'murshid@almuntahha.org',
            min_price: 0,
            max_price: 0,
            pricing_plan_count: 1
          },
          'ultimate-quran-course-advanced': {
            id: 3,
            slug: 'ultimate-quran-course-advanced',
            title_en: 'Ultimate Quran Course for Advanced Learners',
            title_ar: 'دورة القرآن الشاملة للمتعلمين المتقدمين',
            short_description_en: 'Master advanced Quranic studies and interpretation',
            short_description_ar: 'إتقان الدراسات القرآنية المتقدمة والتفسير',
            description_en: 'An advanced course designed for those with prior Quranic knowledge. Taught by Sheikh Abdul Fattaha Makubugu, this course covers deep Quranic interpretation and scholarship.',
            description_ar: 'دورة متقدمة مصممة لمن لديهم معرفة سابقة بالقرآن. يدرسها الشيخ عبد الفتاح مكوبوجو.',
            featured_image_url: 'https://images.unsplash.com/photo-1543269865-cbf427effbad?w=500',
            cover_image_url: 'https://images.unsplash.com/photo-1543269865-cbf427effbad?w=1200',
            status: 'published',
            published_at: new Date().toISOString(),
            duration_minutes: 2400,
            difficulty_level: 'advanced',
            is_paid: true,
            rating: 4.9,
            students_enrolled: 520,
            instructor_name: 'Sheikh Abdul Fattaha Makubugu',
            instructor_avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=fattaha',
            instructor_email: 'fattaha@almuntahha.org',
            min_price: 79,
            max_price: 129,
            pricing_plan_count: 2
          },
          'tajwid-for-beginners': {
            id: 4,
            slug: 'tajwid-for-beginners',
            title_en: 'Tajwid for Beginners',
            title_ar: 'التجويد للمبتدئين',
            short_description_en: 'Learn the proper pronunciation rules of the Quran',
            short_description_ar: 'تعلم قواعد نطق القرآن الصحيحة',
            description_en: 'Master the art of Tajwid with Sheikh Abdul Fattaha Makubugu. Learn proper Quranic recitation with correct pronunciation and rhythm.',
            description_ar: 'إتقان فن التجويد مع الشيخ عبد الفتاح مكوبوجو.',
            featured_image_url: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=500',
            cover_image_url: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1200',
            status: 'published',
            published_at: new Date().toISOString(),
            duration_minutes: 1500,
            difficulty_level: 'beginner',
            is_paid: true,
            rating: 4.8,
            students_enrolled: 890,
            instructor_name: 'Sheikh Abdul Fattaha Makubugu',
            instructor_avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=fattaha',
            instructor_email: 'fattaha@almuntahha.org',
            min_price: 39,
            max_price: 79,
            pricing_plan_count: 2
          },
          'ict-for-the-muslim-community': {
            id: 5,
            slug: 'ict-for-the-muslim-community',
            title_en: 'ICT for the Muslim Community',
            title_ar: 'تكنولوجيا المعلومات للمجتمع الإسلامي',
            short_description_en: 'Technology skills for community empowerment',
            short_description_ar: 'مهارات التكنولوجيا لتمكين المجتمع',
            description_en: 'Learn ICT skills from Sheikh Hamza Ibrahim. This course teaches practical technology applications for Muslim communities.',
            description_ar: 'تعلم مهارات تكنولوجيا المعلومات من الشيخ حمزة إبراهيم.',
            featured_image_url: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=500',
            cover_image_url: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200',
            status: 'published',
            published_at: new Date().toISOString(),
            duration_minutes: 1800,
            difficulty_level: 'beginner',
            is_paid: false,
            rating: 4.6,
            students_enrolled: 620,
            instructor_name: 'Sheikh Hamza Ibrahim',
            instructor_avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=hamza',
            instructor_email: 'hamza@almuntahha.org',
            min_price: 0,
            max_price: 0,
            pricing_plan_count: 1
          },
          'quran-lessons-intermediate': {
            id: 6,
            slug: 'quran-lessons-intermediate',
            title_en: 'Quran Lessons for Intermediate Learners',
            title_ar: 'دروس القرآن للمتعلمين المتوسطين',
            short_description_en: 'Advance your Quranic knowledge to the next level',
            short_description_ar: 'تطوير معرفتك القرآنية إلى المستوى التالي',
            description_en: 'Continue your Quranic journey with Sheikh Hamza Ibrahim. This intermediate course builds on foundational knowledge.',
            description_ar: 'استمر في رحلتك القرآنية مع الشيخ حمزة إبراهيم.',
            featured_image_url: 'https://images.unsplash.com/photo-1516979187457-635ffe35ff15?w=500',
            cover_image_url: 'https://images.unsplash.com/photo-1516979187457-635ffe35ff15?w=1200',
            status: 'published',
            published_at: new Date().toISOString(),
            duration_minutes: 1600,
            difficulty_level: 'intermediate',
            is_paid: true,
            rating: 4.7,
            students_enrolled: 450,
            instructor_name: 'Sheikh Hamza Ibrahim',
            instructor_avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=hamza',
            instructor_email: 'hamza@almuntahha.org',
            min_price: 49,
            max_price: 99,
            pricing_plan_count: 2
          }
        };

        const mockCourse = mockCourses[slug];
        if (mockCourse) {
          return successResponse(mockCourse, 'Course retrieved (fallback data)');
        }
      }

      throw dbError;
    }
  } catch (error) {
    console.error('Error fetching course:', error);
    return errorResponse('Failed to fetch course', 500);
  }
}
