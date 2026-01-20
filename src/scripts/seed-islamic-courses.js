#!/usr/bin/env node

/**
 * Islamic Demo Courses Seed
 * Populates database with 7 Islamic courses with full structure
 */

import postgres from 'postgres';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../../.env.local') });

const sql = postgres(process.env.DATABASE_URL, {
  ssl: 'require',
});

// Course definitions
const courses = [
  {
    titleEn: 'Quran Memorization (Hifz)',
    titleAr: 'حفظ القرآن الكريم',
    shortDescriptionEn: 'Complete guide to memorizing the Quran with proper Tajweed',
    shortDescriptionAr: 'دليل شامل لحفظ القرآن الكريم بالتجويد الصحيح',
    descriptionEn: 'This comprehensive course is designed for learners who wish to memorize the Quran with proper pronunciation and Tajweed rules. You will learn memorization techniques used by scholars for centuries and progress at your own pace.',
    descriptionAr: 'هذا المساق الشامل مصمم للمتعلمين الذين يرغبون في حفظ القرآن الكريم بالنطق الصحيح وقواعد التجويد. ستتعلم تقنيات الحفظ التي استخدمها العلماء لقرون وتتقدم بسرعتك الخاصة.',
    slug: 'quran-memorization',
    level: 'beginner',
    estimatedHours: 120,
    language: 'multilingual',
    isPaid: false,
    price: 0,
    modules: 8,
    instructorName: 'Sheikh Abdullah Al-Mansouri',
    featured: true,
    trending: false
  },
  {
    titleEn: 'Tajweed Basics',
    titleAr: 'أساسيات التجويد',
    shortDescriptionEn: 'Master the rules of Quranic recitation',
    shortDescriptionAr: 'أتقن قواعد تلاوة القرآن الكريم',
    descriptionEn: 'Learn the essential rules of Tajweed to recite the Quran beautifully and correctly. This course covers all the major Tajweed rules including letters, vowels, and proper articulation points.',
    descriptionAr: 'تعلم قواعد التجويد الأساسية لتلاوة القرآن الكريم بشكل جميل وصحيح. يغطي هذا المساق جميع قواعد التجويد الرئيسية بما فيها الحروف والحركات ونقاط النطق الصحيحة.',
    slug: 'tajweed-basics',
    level: 'beginner',
    estimatedHours: 40,
    language: 'ar',
    isPaid: true,
    price: 29.99,
    modules: 6,
    instructorName: 'Ustadha Layla Al-Fahri',
    featured: true,
    trending: true
  },
  {
    titleEn: 'Arabic for Beginners',
    titleAr: 'اللغة العربية للمبتدئين',
    shortDescriptionEn: 'Start your Arabic learning journey from scratch',
    shortDescriptionAr: 'ابدأ رحلة تعلم اللغة العربية من الصفر',
    descriptionEn: 'Perfect for complete beginners. Learn Arabic alphabet, basic grammar, essential vocabulary, and conversational phrases. Our native Arabic speakers will guide you through interactive lessons.',
    descriptionAr: 'مثالي للمبتدئين تماماً. تعلم الأبجدية العربية والقواعس الأساسية والمفردات الأساسية والعبارات المحادثة. سيرشدك متحدثونا العرب الأصليون عبر دروس تفاعلية.',
    slug: 'arabic-beginners',
    level: 'beginner',
    estimatedHours: 50,
    language: 'multilingual',
    isPaid: true,
    price: 49.99,
    modules: 8,
    instructorName: 'Dr. Karim Al-Rashid',
    featured: true,
    trending: false
  },
  {
    titleEn: 'Aqeedah Fundamentals',
    titleAr: 'أساسيات العقيدة الإسلامية',
    shortDescriptionEn: 'Understand the core beliefs of Islam',
    shortDescriptionAr: 'فهم العقائد الأساسية للإسلام',
    descriptionEn: 'Study the fundamental Islamic beliefs including Tawheed (Oneness of Allah), Prophethood, the Day of Judgment, and Divine Decree. Build a strong foundation in Islamic theology.',
    descriptionAr: 'ادرس المعتقدات الإسلامية الأساسية بما في ذلك التوحيد والنبوة ويوم القيامة والقدر الإلهي. بناء أساس قوي في علم العقيدة الإسلامية.',
    slug: 'aqeedah-fundamentals',
    level: 'intermediate',
    estimatedHours: 35,
    language: 'ar',
    isPaid: true,
    price: 39.99,
    modules: 6,
    instructorName: 'Sheikh Mohammed Al-Jundi',
    featured: false,
    trending: true
  },
  {
    titleEn: 'Fiqh of Worship',
    titleAr: 'فقه العبادات',
    shortDescriptionEn: 'Learn the Islamic principles of acts of worship',
    shortDescriptionAr: 'تعلم مبادئ العبادات في الإسلام',
    descriptionEn: 'Comprehensive course on Islamic jurisprudence related to worship. Covers Salah, Zakat, Fasting, Hajj, and other acts of worship with their rulings, conditions, and exceptions.',
    descriptionAr: 'مساق شامل عن الفقه الإسلامي المتعلق بالعبادات. يغطي الصلاة والزكاة والصيام والحج والعبادات الأخرى مع أحكامها وشروطها واستثناءاتها.',
    slug: 'fiqh-worship',
    level: 'intermediate',
    estimatedHours: 45,
    language: 'multilingual',
    isPaid: false,
    price: 0,
    modules: 7,
    instructorName: 'Dr. Hassan Al-Azhari',
    featured: true,
    trending: false
  },
  {
    titleEn: 'Islamic History',
    titleAr: 'التاريخ الإسلامي',
    shortDescriptionEn: 'Explore 1400 years of Islamic civilization',
    shortDescriptionAr: 'استكشف 1400 سنة من الحضارة الإسلامية',
    descriptionEn: 'Journey through Islamic history from the time of Prophet Muhammad to the modern era. Learn about significant events, personalities, achievements, and the golden age of Islamic science and scholarship.',
    descriptionAr: 'رحلة عبر التاريخ الإسلامي من زمن النبي محمد إلى العصر الحديث. تعرف على الأحداث المهمة والشخصيات والإنجازات والعصر الذهبي للعلم والعلماء الإسلاميين.',
    slug: 'islamic-history',
    level: 'beginner',
    estimatedHours: 55,
    language: 'multilingual',
    isPaid: true,
    price: 34.99,
    modules: 9,
    instructorName: 'Prof. Fatima Al-Rashid',
    featured: false,
    trending: true
  },
  {
    titleEn: 'Seerah of the Prophet Muhammad ﷺ',
    titleAr: 'سيرة النبي محمد صلى الله عليه وسلم',
    shortDescriptionEn: 'Detailed study of the Prophet\'s life and teachings',
    shortDescriptionAr: 'دراسة مفصلة لحياة النبي وتعاليمه',
    descriptionEn: 'In-depth exploration of the life, character, and teachings of Prophet Muhammad. From his birth to his final sermons, understand the greatest human being who ever lived and his legacy to humanity.',
    descriptionAr: 'استكشاف معمق لحياة النبي محمد وشخصيته وتعاليمه. من ميلاده إلى خطبه الأخيرة، افهم أعظم إنسان عاش على الأرض وإرثه للإنسانية.',
    slug: 'seerah-prophet',
    level: 'intermediate',
    estimatedHours: 60,
    language: 'ar',
    isPaid: true,
    price: 44.99,
    modules: 10,
    instructorName: 'Sheikh Ahmed Al-Hafeez',
    featured: true,
    trending: true
  }
];

async function seedDemoCourses() {
  try {
    console.log('🌱 Seeding Islamic Demo Courses...\n');

    // Get or create instructors
    console.log('👨‍🏫 Setting up instructors...');
    const instructorNames = [
      'Sheikh Abdullah Al-Mansouri',
      'Ustadha Layla Al-Fahri',
      'Dr. Karim Al-Rashid',
      'Sheikh Mohammed Al-Jundi',
      'Dr. Hassan Al-Azhari',
      'Prof. Fatima Al-Rashid',
      'Sheikh Ahmed Al-Hafeez'
    ];

    const instructors = [];
    for (const name of instructorNames) {
      const email = name.toLowerCase().replace(/\s+/g, '.') + '@almuntahha.org';
      const result = await sql`
        SELECT id FROM users WHERE email = ${email} LIMIT 1
      `;
      
      if (result.length > 0) {
        instructors.push({ id: result[0].id, name });
      } else {
        const newInstructor = await sql`
          INSERT INTO users (
            email, full_name, role_id, bio, avatar_url, is_active, email_verified,
            created_at, updated_at
          )
          SELECT 
            ${email}, ${name}, r.id, 
            'Professional Islamic educator and scholar',
            'https://api.dicebear.com/7.x/avataaars/svg?seed=' || $1,
            true, true, NOW(), NOW()
          FROM roles r WHERE r.slug = 'instructor'
          RETURNING id
        `;
        if (newInstructor.length > 0) {
          instructors.push({ id: newInstructor[0].id, name });
        }
      }
    }

    console.log(`✅ Set up ${instructors.length} instructors\n`);

    // Create courses
    console.log('📚 Creating demo courses...');
    const createdCourses = [];

    for (let i = 0; i < courses.length; i++) {
      const course = courses[i];
      const instructor = instructors[i];

      if (!instructor) {
        console.log(`⚠️  Skipping ${course.titleEn} - no instructor available`);
        continue;
      }

      const courseResult = await sql`
        INSERT INTO courses (
          slug, title_en, title_ar, short_description_en, short_description_ar,
          description_en, description_ar, featured_image_url, cover_image_url,
          status, difficulty_level, estimated_hours, language, is_paid,
          primary_instructor_id, current_enrollment_count, rating, total_ratings,
          created_at, updated_at, published_at, metadata
        )
        VALUES (
          ${course.slug},
          ${course.titleEn},
          ${course.titleAr},
          ${course.shortDescriptionEn},
          ${course.shortDescriptionAr},
          ${course.descriptionEn},
          ${course.descriptionAr},
          ${'https://images.unsplash.com/photo-1507842217343-583b8b13dd3d?w=800&h=400&fit=crop'},
          ${'https://images.unsplash.com/photo-1507842217343-583b8b13dd3d?w=1200&h=600&fit=crop'},
          'published',
          ${course.level},
          ${course.estimatedHours},
          ${course.language},
          ${course.isPaid},
          ${instructor.id},
          0,
          4.8,
          ${Math.floor(Math.random() * 50) + 20},
          NOW(),
          NOW(),
          NOW(),
          jsonb_build_object(
            'featured', ${course.featured},
            'trending', ${course.trending},
            'learningOutcomes', json_build_array(
              'Understand core Islamic principles and teachings',
              'Apply knowledge to daily life and practice',
              'Deepen spiritual connection and understanding',
              'Interact with a supportive Islamic community',
              'Access lifetime course materials and updates'
            )
          )
        )
        RETURNING id, slug
      `;

      if (courseResult.length > 0) {
        const courseId = courseResult[0].id;
        createdCourses.push(courseId);
        console.log(`✅ Created: ${course.titleEn}`);

        // Create pricing plan
        if (course.isPaid) {
          await sql`
            INSERT INTO pricing_plans (
              course_id, name_en, name_ar, type, price, currency, 
              billing_cycle, is_active, created_at, updated_at
            )
            VALUES (
              ${courseId},
              'Full Course Access',
              'الوصول الكامل للمساق',
              'lifetime',
              ${course.price},
              'USD',
              'one-time',
              true,
              NOW(),
              NOW()
            )
          `;
        } else {
          await sql`
            INSERT INTO pricing_plans (
              course_id, name_en, name_ar, type, price, currency,
              is_active, created_at, updated_at
            )
            VALUES (
              ${courseId},
              'Free Access',
              'الوصول المجاني',
              'free',
              0,
              'USD',
              true,
              NOW(),
              NOW()
            )
          `;
        }

        // Create modules
        const moduleCount = course.modules;
        for (let m = 0; m < moduleCount; m++) {
          const moduleNum = m + 1;
          const moduleResult = await sql`
            INSERT INTO modules (
              course_id, title_en, title_ar, description_en, description_ar,
              order_index, status, created_at, updated_at
            )
            VALUES (
              ${courseId},
              ${'Module ' + moduleNum + ': ' + course.titleEn.split(' ')[0]},
              ${'الوحدة ' + moduleNum},
              'Learn the fundamentals in this module',
              'تعلم الأساسيات في هذه الوحدة',
              ${moduleNum},
              'published',
              NOW(),
              NOW()
            )
            RETURNING id
          `;

          if (moduleResult.length > 0) {
            const moduleId = moduleResult[0].id;

            // Create 3-4 lessons per module
            const lessonCount = Math.floor(Math.random() * 2) + 3;
            for (let l = 0; l < lessonCount; l++) {
              const lessonNum = l + 1;
              const lessonTypes = ['video', 'text', 'mixed', 'quiz'];
              const lessonType = lessonTypes[Math.floor(Math.random() * lessonTypes.length)];
              const durationMinutes = Math.floor(Math.random() * 30) + 15;

              await sql`
                INSERT INTO lessons (
                  module_id, course_id, title_en, title_ar,
                  description_en, description_ar, content_en, content_ar,
                  lesson_type, duration_minutes, order_index, status,
                  is_preview, requires_completion, created_at, updated_at
                )
                VALUES (
                  ${moduleId},
                  ${courseId},
                  ${'Lesson ' + lessonNum + ': Key Concepts'},
                  ${'الدرس ' + lessonNum},
                  'In this lesson we cover important concepts and principles',
                  'في هذا الدرس نغطي المفاهيم والمبادئ المهمة',
                  '<p>Comprehensive lesson content with detailed explanations</p>',
                  '<p>محتوى الدرس الشامل مع شروحات مفصلة</p>',
                  ${lessonType},
                  ${durationMinutes},
                  ${lessonNum},
                  'published',
                  ${lessonNum === 1},
                  true,
                  NOW(),
                  NOW()
                )
              `;
            }
          }
        }
      }
    }

    console.log(`\n✅ Successfully created ${createdCourses.length} Islamic demo courses!`);
    console.log('📊 Demo courses are ready for learners to enroll.\n');

    // Get final counts
    const courseCount = await sql`SELECT COUNT(*) as count FROM courses WHERE status = 'published'`;
    const moduleCount = await sql`SELECT COUNT(*) as count FROM modules`;
    const lessonCount = await sql`SELECT COUNT(*) as count FROM lessons`;

    console.log('📈 Database Summary:');
    console.log(`   Courses: ${courseCount[0].count}`);
    console.log(`   Modules: ${moduleCount[0].count}`);
    console.log(`   Lessons: ${lessonCount[0].count}`);
    console.log('\n🎉 Seeding complete!');

  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  } finally {
    await sql.end();
  }
}

seedDemoCourses();
