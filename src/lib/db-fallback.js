/**
 * Database Fallback System
 * Provides mock data when real database is unavailable
 * Ensures website remains functional during database maintenance or outages
 */

// Mock courses matching database schema exactly
const MOCK_COURSES = [
  {
    id: 'mock-course-1',
    slug: 'quran-memorization-basics',
    title_en: 'Quran Memorization Basics',
    title_ar: 'أساسيات حفظ القرآن',
    description_en: 'Foundation course for beginning Quran memorization',
    description_ar: 'دورة أساسية لبدء حفظ القرآن',
    difficulty_level: 'beginner',
    is_paid: false,
    status: 'published',
    instructor: { name: 'Dr. Ssentamu Murshid', email: 'ssentamu@almuntahha.org' }
  },
  {
    id: 'mock-course-2',
    slug: 'introduction-to-quran',
    title_en: 'Introduction to Quran',
    title_ar: 'مقدمة في القرآن',
    description_en: 'Comprehensive introduction to the Holy Quran',
    description_ar: 'مقدمة شاملة إلى القرآن الكريم',
    difficulty_level: 'beginner',
    is_paid: false,
    status: 'published',
    instructor: { name: 'Dr. Ssentamu Murshid', email: 'ssentamu@almuntahha.org' }
  },
  {
    id: 'mock-course-3',
    slug: 'ultimate-quran-course-advanced',
    title_en: 'Ultimate Quran Course Advanced',
    title_ar: 'دورة القرآن المتقدمة',
    description_en: 'Advanced Quranic studies for experienced learners',
    description_ar: 'دراسات قرآنية متقدمة',
    difficulty_level: 'advanced',
    is_paid: true,
    status: 'published',
    instructor: { name: 'Sheikh Abdul Fattaha Makubugu', email: 'abdul@almuntahha.org' }
  },
  {
    id: 'mock-course-4',
    slug: 'tajwid-for-beginners',
    title_en: 'Tajweed for Beginners',
    title_ar: 'التجويد للمبتدئين',
    description_en: 'Learn proper Quranic recitation (Tajweed) from scratch',
    description_ar: 'تعلم التجويد الصحيح من الصفر',
    difficulty_level: 'beginner',
    is_paid: true,
    status: 'published',
    instructor: { name: 'Sheikh Abdul Fattaha Makubugu', email: 'abdul@almuntahha.org' }
  },
  {
    id: 'mock-course-5',
    slug: 'ict-for-the-muslim-community',
    title_en: 'ICT for the Muslim Community',
    title_ar: 'تكنولوجيا المعلومات للمجتمع الإسلامي',
    description_en: 'Technology skills for community development',
    description_ar: 'مهارات التكنولوجيا لتطوير المجتمع',
    difficulty_level: 'intermediate',
    is_paid: true,
    status: 'published',
    instructor: { name: 'Sheikh Hamza Ibrahim', email: 'hamza@almuntahha.org' }
  },
  {
    id: 'mock-course-6',
    slug: 'quran-lessons-intermediate',
    title_en: 'Quran Lessons - Intermediate',
    title_ar: 'دروس القرآن - المستوى المتوسط',
    description_en: 'Intermediate level Quran studies and recitation',
    description_ar: 'دراسات قرآنية بمستوى متوسط',
    difficulty_level: 'intermediate',
    is_paid: true,
    status: 'published',
    instructor: { name: 'Sheikh Hamza Ibrahim', email: 'hamza@almuntahha.org' }
  }
];

// Mock users for fallback
const MOCK_USERS = {
  'admin@almuntahha.org': {
    id: 'mock-admin-1',
    email: 'admin@almuntahha.org',
    first_name: 'Admin',
    last_name: 'User',
    role: 'super_admin',
    status: 'active'
  },
  'ssentamu@almuntahha.org': {
    id: 'mock-instructor-1',
    email: 'ssentamu@almuntahha.org',
    first_name: 'Dr. Ssentamu',
    last_name: 'Murshid',
    role: 'instructor',
    status: 'active'
  }
};

/**
 * Get courses from fallback when database is unavailable
 */
export function getFallbackCourses() {
  console.log('[Fallback] Using mock course data');
  return MOCK_COURSES;
}

/**
 * Get single course from fallback
 */
export function getFallbackCourseBySlug(slug) {
  console.log(`[Fallback] Getting mock course: ${slug}`);
  const course = MOCK_COURSES.find(c => c.slug === slug);
  return course || null;
}

/**
 * Get user from fallback
 */
export function getFallbackUser(email) {
  console.log(`[Fallback] Getting mock user: ${email}`);
  return MOCK_USERS[email] || null;
}

/**
 * Check if we should use fallback (for development/demo mode)
 */
export function shouldUseFallback(useFallbackEnv = false) {
  if (useFallbackEnv) return true;
  // Could check environment variable like FORCE_MOCK_DATA
  return process.env.FORCE_MOCK_DATA === 'true';
}
