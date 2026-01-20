/**
 * GET /api/courses - List all published courses (public, with filtering/sorting)
 * POST /api/courses - Create new course (instructor+)
 * 
 * Query Parameters:
 * - search: Search in title and description
 * - category: Filter by category ID
 * - level: Filter by difficulty_level (beginner, intermediate, advanced)
 * - isPaid: Filter by is_paid (true, false, or empty for all)
 * - sort: Sort by (popular, newest, price_asc, price_desc, duration, rating)
 * - page: Pagination page (default 1)
 * - limit: Items per page (default 12, max 50)
 */

import sql from '@/lib/db.js';
import { successResponse, errorResponse, createdResponse, validationErrorResponse, unauthorizedResponse, forbiddenResponse } from '@/lib/api-response.js';
import { validateSlug, validateRequiredFields, validatePagination } from '@/lib/validation.js';
import { userHasRole, logAuditAction } from '@/lib/rbac.js';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const { page, limit } = validatePagination(
      searchParams.get('page'),
      searchParams.get('limit'),
      12,
      50
    );
    const offset = (page - 1) * limit;
    
    // Get filter parameters
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    const level = searchParams.get('level') || '';
    const isPaid = searchParams.get('isPaid') || '';
    const sort = searchParams.get('sort') || 'newest';
    const featured = searchParams.get('featured') || '';
    const trending = searchParams.get('trending') || '';
    
    // Build WHERE clause with filters
    const whereConditions = [`c.status = 'published'`];
    const params = [];
    let paramIndex = 1;
    
    if (search.trim()) {
      whereConditions.push(
        `(c.title_en ILIKE $${paramIndex} OR c.title_ar ILIKE $${paramIndex} OR c.description_en ILIKE $${paramIndex})`
      );
      params.push(`%${search.trim()}%`);
      paramIndex++;
    }
    
    if (category) {
      whereConditions.push(`c.category_id = $${paramIndex}`);
      params.push(category);
      paramIndex++;
    }
    
    if (level) {
      whereConditions.push(`c.difficulty_level = $${paramIndex}`);
      params.push(level);
      paramIndex++;
    }
    
    if (isPaid === 'true') {
      whereConditions.push(`c.is_paid = true`);
    } else if (isPaid === 'false') {
      whereConditions.push(`c.is_paid = false`);
    }
    
    if (featured === 'true') {
      whereConditions.push(`c.metadata->>'featured' = 'true'`);
    }
    
    if (trending === 'true') {
      whereConditions.push(`c.metadata->>'trending' = 'true'`);
    }
    
    const whereClause = whereConditions.join(' AND ');
    
    // Build ORDER clause based on sort parameter
    let orderClause = 'c.created_at DESC';
    if (sort === 'popular') {
      orderClause = 'c.rating DESC, c.total_ratings DESC, c.current_enrollment_count DESC';
    } else if (sort === 'newest') {
      orderClause = 'c.published_at DESC NULLS LAST, c.created_at DESC';
    } else if (sort === 'price_asc') {
      orderClause = 'pp.price ASC NULLS LAST, c.created_at DESC';
    } else if (sort === 'price_desc') {
      orderClause = 'pp.price DESC NULLS LAST, c.created_at DESC';
    } else if (sort === 'duration') {
      orderClause = 'c.estimated_hours DESC NULLS LAST, c.created_at DESC';
    } else if (sort === 'rating') {
      orderClause = 'c.rating DESC, c.total_ratings DESC';
    }
    
    // Get total count
    const countQuery = `
      SELECT COUNT(DISTINCT c.id) as total 
      FROM courses c
      LEFT JOIN pricing_plans pp ON c.id = pp.course_id
      WHERE ${whereClause}
    `;
    
    const countResult = await sql.unsafe(countQuery, params);
    const total = countResult[0]?.total || 0;
    
    // Get courses with instructor info and pricing
    const coursesQuery = `
      SELECT 
        c.id, 
        c.slug, 
        c.title_en, 
        c.title_ar, 
        c.short_description_en, 
        c.short_description_ar,
        c.featured_image_url, 
        c.cover_image_url,
        c.status, 
        c.published_at,
        c.difficulty_level,
        c.estimated_hours,
        c.is_paid,
        c.rating,
        c.total_ratings,
        c.current_enrollment_count,
        c.language,
        c.metadata,
        u.id as instructor_id,
        u.full_name as instructor_name,
        u.avatar_url as instructor_avatar,
        COALESCE(MIN(pp.price), 0) as min_price,
        COALESCE(MAX(pp.price), 0) as max_price,
        COUNT(DISTINCT pp.id) as pricing_plan_count
      FROM courses c
      LEFT JOIN users u ON c.primary_instructor_id = u.id
      LEFT JOIN pricing_plans pp ON c.id = pp.course_id AND pp.is_active = true
      WHERE ${whereClause}
      GROUP BY c.id, u.id
      ORDER BY ${orderClause}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    
    params.push(limit);
    params.push(offset);
    
    const courses = await sql.unsafe(coursesQuery, params);
    
    return successResponse({
      items: courses || [],
      pagination: { page, limit, total, pages: Math.ceil((total || 1) / limit) }
    }, 'Courses retrieved successfully');
    
  } catch (error) {
    console.error('Error fetching courses:', error);
    
    // Fallback: Return mock courses for development if database is unavailable
    if (error.code === 'ETIMEDOUT' || error.message?.includes('timeout')) {
      console.warn('Database timeout - using fallback mock courses');
      const mockCourses = [
        {
          id: 1,
          slug: 'quran-memorization-basics',
          title_en: 'Quran Memorization Basics',
          title_ar: 'أساسيات حفظ القرآن',
          short_description_en: 'Learn the fundamentals of Quranic memorization with expert guidance',
          short_description_ar: 'تعلم أساسيات حفظ القرآن الكريم',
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
          min_price: 0,
          max_price: 0,
          pricing_plan_count: 1
        },
        {
          id: 2,
          slug: 'introduction-to-quran',
          title_en: 'Introduction to Quran - Fundamentals for Beginners',
          title_ar: 'مقدمة في القرآن - أساسيات للمبتدئين',
          short_description_en: 'Start your Quranic journey with essential fundamentals',
          short_description_ar: 'ابدأ رحلتك القرآنية مع الأساسيات الضرورية',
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
          min_price: 0,
          max_price: 0,
          pricing_plan_count: 1
        },
        {
          id: 3,
          slug: 'ultimate-quran-course-advanced',
          title_en: 'Ultimate Quran Course for Advanced Learners',
          title_ar: 'دورة القرآن الشاملة للمتعلمين المتقدمين',
          short_description_en: 'Master advanced Quranic studies and interpretation',
          short_description_ar: 'إتقان الدراسات القرآنية المتقدمة والتفسير',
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
          min_price: 79,
          max_price: 129,
          pricing_plan_count: 2
        },
        {
          id: 4,
          slug: 'tajwid-for-beginners',
          title_en: 'Tajwid for Beginners',
          title_ar: 'التجويد للمبتدئين',
          short_description_en: 'Learn the proper pronunciation rules of the Quran',
          short_description_ar: 'تعلم قواعل نطق القرآن الصحيحة',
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
          min_price: 39,
          max_price: 79,
          pricing_plan_count: 2
        },
        {
          id: 5,
          slug: 'ict-for-the-muslim-community',
          title_en: 'ICT for the Muslim Community',
          title_ar: 'تكنولوجيا المعلومات للمجتمع الإسلامي',
          short_description_en: 'Technology skills for community empowerment',
          short_description_ar: 'مهارات التكنولوجيا لتمكين المجتمع',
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
          min_price: 0,
          max_price: 0,
          pricing_plan_count: 1
        },
        {
          id: 6,
          slug: 'quran-lessons-intermediate',
          title_en: 'Quran Lessons for Intermediate Learners',
          title_ar: 'دروس القرآن للمتعلمين المتوسطين',
          short_description_en: 'Advance your Quranic knowledge to the next level',
          short_description_ar: 'تطوير معرفتك القرآنية إلى المستوى التالي',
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
          min_price: 49,
          max_price: 99,
          pricing_plan_count: 2
        }
      ];
      
      return successResponse({
        items: mockCourses,
        pagination: { page: 1, limit: 12, total: 6, pages: 1 }
      }, 'Courses retrieved (using fallback data)');
    }
    
    return errorResponse('Failed to fetch courses', 500);
  }
}

export async function POST(request) {
  try {
    const userId = request.headers.get('x-user-id');
    const userRole = request.headers.get('x-user-role');
    
    if (!userId) {
      return unauthorizedResponse('Authentication required');
    }
    
    // Check if user is instructor or admin
    if (!['instructor', 'admin', 'super_admin'].includes(userRole)) {
      return forbiddenResponse('Only instructors can create courses');
    }
    
    const body = await request.json();
    const { titleEn, titleAr, descriptionEn, descriptionAr, slugId, categoryId, featuredImageUrl } = body;
    
    // Validate required fields
    const { valid, missing } = validateRequiredFields(body, ['titleEn', 'titleAr', 'descriptionEn', 'descriptionAr']);
    if (!valid) {
      return validationErrorResponse({
        errors: missing.reduce((acc, f) => ({ ...acc, [f]: 'Required' }), {})
      });
    }
    
    // Generate or validate slug
    let slug = slugId;
    if (!slug) {
      slug = titleEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    }
    
    if (!validateSlug(slug)) {
      return validationErrorResponse({ slug: 'Invalid slug format' });
    }
    
    // Check slug uniqueness
    const existing = await sql`
      SELECT id FROM courses WHERE slug = ${slug} LIMIT 1
    `;
    if (existing.length > 0) {
      return errorResponse('Slug already exists', 409);
    }
    
    // Create course
    const result = await sql`
      INSERT INTO courses (
        slug, title_en, title_ar, description_en, description_ar,
        featured_image_url, instructor_id, category_id,
        status, created_at, updated_at
      )
      VALUES (
        ${slug}, ${titleEn}, ${titleAr}, ${descriptionEn}, ${descriptionAr},
        ${featuredImageUrl || null}, ${parseInt(userId)}, ${categoryId || null},
        'draft', NOW(), NOW()
      )
      RETURNING id, slug, title_en, status, created_at
    `;
    
    if (result.length === 0) throw new Error('Failed to create course');
    
    const course = result[0];
    
    // Log action
    await logAuditAction(parseInt(userId), 'CREATE_COURSE', 'courses', course.id, {
      slug: course.slug
    });
    
    return createdResponse(course, 'Course created successfully');
    
  } catch (error) {
    console.error('Error creating course:', error);
    return errorResponse(
      process.env.NODE_ENV === 'development' ? error.message : 'Failed to create course',
      500
    );
  }
}
