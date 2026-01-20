import postgres from 'postgres';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../../.env.local') });

const sql = postgres(process.env.DATABASE_URL, {
  ssl: 'require',
});

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seed...');

    // ============================================================================
    // 1. INSERT ORGANIZATION INFO
    // ============================================================================
    console.log('📝 Creating organization...');
    await sql`
      INSERT INTO settings (setting_key, setting_value, value_type, category)
      VALUES 
        ('org_name_en', 'Al-Muntahha', 'string', 'organization'),
        ('org_name_ar', 'المنتهى', 'string', 'organization'),
        ('org_description_en', 'Islamic Non-Profit Organization Dedicated to Community Development', 'string', 'organization'),
        ('org_description_ar', 'منظمة خيرية إسلامية مكرسة لتطوير المجتمع', 'string', 'organization'),
        ('org_phone', '+1-555-ALMUNTAHHA', 'string', 'organization'),
        ('org_email', 'info@almuntahha.org', 'string', 'organization'),
        ('org_address_en', '123 Islamic Center Way, Community City, ST 12345, USA', 'string', 'organization'),
        ('org_address_ar', '123 طريق المركز الإسلامي، مدينة المجتمع، ولاية 12345، الولايات المتحدة', 'string', 'organization'),
        ('whatsapp_number', '+1-555-ALMUNTAHHA', 'string', 'contact'),
        ('social_facebook', 'https://facebook.com/almuntahha', 'string', 'social'),
        ('social_instagram', 'https://instagram.com/almuntahha', 'string', 'social'),
        ('social_youtube', 'https://youtube.com/@almuntahha', 'string', 'social'),
        ('social_twitter', 'https://twitter.com/almuntahha', 'string', 'social'),
        ('donation_bank_account', 'Account: 1234567890 | Routing: 021000021', 'string', 'payment'),
        ('donation_paypal', 'https://paypal.me/almuntahha', 'string', 'payment'),
        ('donation_stripe', 'pk_live_almuntahha_donation', 'string', 'payment')
      ON CONFLICT DO NOTHING;
    `;

    // ============================================================================
    // 2. INSERT PAGES (HOME, ABOUT, CONTACT, ETC.)
    // ============================================================================
    console.log('📄 Creating pages...');

    const adminUserId = (await sql`SELECT id FROM users WHERE role = 'admin' LIMIT 1`)[0]?.id;
    if (!adminUserId) {
      console.warn('⚠️  No admin user found. Creating one...');
      const newAdmin = await sql`
        INSERT INTO users (
          username, email, password_hash, first_name, last_name,
          role, preferred_language, status, created_at, updated_at
        ) VALUES (
          'admin', 'admin@almuntahha.org', 'hashed_password', 'Admin', 'User',
          'admin', 'en', 'active', NOW(), NOW()
        ) RETURNING id
      `;
      adminUserId = newAdmin[0].id;
    }

    await sql`
      INSERT INTO cms_content (
        type, slug, title_en, title_ar, excerpt_en, excerpt_ar,
        content_en, content_ar, author_id, status, visibility,
        published_at, created_at, updated_at
      ) VALUES
        (
          'page', 'home', 'Home', 'الرئيسية',
          'Welcome to Al-Muntahha', 'مرحبا بك في المنتهى',
          '<h1>Welcome to Al-Muntahha</h1><p>Your trusted Islamic community partner for learning, growth, and community development.</p>',
          '<h1>مرحبا بك في المنتهى</h1><p>شريكك الموثوق في المجتمع الإسلامي للتعلم والنمو وتطوير المجتمع</p>',
          '${adminUserId}', 'published', 'public', NOW(), NOW(), NOW()
        ),
        (
          'page', 'about', 'About Us', 'من نحن',
          'Learn about Al-Muntahha\'s mission and vision', 'تعرف على رسالة المنتهى ورؤيتها',
          '<h1>About Al-Muntahha</h1><p>Founded in 2020, Al-Muntahha is dedicated to serving the Islamic community through education, outreach, and charitable programs.</p>',
          '<h1>عن المنتهى</h1><p>تأسس المنتهى في عام 2020، مكرس لخدمة المجتمع الإسلامي من خلال التعليم والتوعية والبرامج الخيرية</p>',
          '${adminUserId}', 'published', 'public', NOW(), NOW(), NOW()
        ),
        (
          'page', 'programs', 'Our Programs', 'برامجنا',
          'Islamic programs for community development', 'برامج إسلامية لتطوير المجتمع',
          '<h1>Community Programs</h1><p>Explore our diverse programs designed to strengthen Islamic education and community bonds.</p>',
          '<h1>برامج المجتمع</h1><p>استكشف برامجنا المتنوعة المصممة لتعزيز التعليم الإسلامي والتماسك المجتمعي</p>',
          '${adminUserId}', 'published', 'public', NOW(), NOW(), NOW()
        ),
        (
          'page', 'courses', 'Online Courses', 'الدورات الإلكترونية',
          'Learn Islamic knowledge from qualified instructors', 'تعلم العلوم الإسلامية من معلمين مؤهلين',
          '<h1>Quranic and Islamic Studies</h1><p>Enroll in our comprehensive online courses covering Quran, Hadith, Islamic jurisprudence, and more.</p>',
          '<h1>دراسات قرآنية وإسلامية</h1><p>التحق بدوراتنا الشاملة عبر الإنترنت التي تغطي القرآن والحديث والفقه الإسلامي والمزيد</p>',
          '${adminUserId}', 'published', 'public', NOW(), NOW(), NOW()
        ),
        (
          'page', 'donate', 'Donate', 'تبرع',
          'Support our mission with your generous donation', 'ادعم مهمتنا بتبرعك الكريم',
          '<h1>Support Al-Muntahha</h1><p>Your donation helps us continue our mission of serving the Islamic community. 100% of your donation goes to programs and charitable work.</p>',
          '<h1>ادعم المنتهى</h1><p>يساعدك تبرعك على مواصلة مهمتنا في خدمة المجتمع الإسلامي. 100٪ من تبرعك يذهب إلى البرامج والعمل الخيري</p>',
          '${adminUserId}', 'published', 'public', NOW(), NOW(), NOW()
        ),
        (
          'page', 'contact', 'Contact Us', 'اتصل بنا',
          'Get in touch with us', 'تواصل معنا',
          '<h1>Contact Information</h1><p>We would love to hear from you. Reach out to us through any of our communication channels.</p>',
          '<h1>معلومات الاتصال</h1><p>نود أن نسمع منك. تواصل معنا من خلال أي من قنوات الاتصال الخاصة بنا</p>',
          '${adminUserId}', 'published', 'public', NOW(), NOW(), NOW()
        )
      ON CONFLICT DO NOTHING;
    `;

    // ============================================================================
    // 3. INSERT PROGRAMS
    // ============================================================================
    console.log('🎯 Creating programs...');

    const programs = [
      {
        name_en: 'Ramadhan Program',
        name_ar: 'برنامج رمضان',
        desc_en: 'Special Ramadhan activities including Tarawih prayers, Quran recitation circles, and community Iftars',
        desc_ar: 'أنشطة خاصة بشهر رمضان تشمل صلاة التراويح وحلقات تلاوة القرآن والإفطار الجماعي',
        image: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800',
      },
      {
        name_en: 'Qurbani (Animal Sacrifice)',
        name_ar: 'القربان (الأضحية)',
        desc_en: 'Facilitate Qurbani donations and distribution to those in need during Eid Al-Adha',
        desc_ar: 'تسهيل تبرعات الأضحية وتوزيعها على المحتاجين في عيد الأضحى',
        image: 'https://images.unsplash.com/photo-1609518176506-92c62fe8b115?w=800',
      },
      {
        name_en: 'Iftar & Charity',
        name_ar: 'الإفطار والخيرية',
        desc_en: 'Daily community Iftar gatherings and meals for those fasting',
        desc_ar: 'تجمعات الإفطار الجماعية اليومية والوجبات للصائمين',
        image: 'https://images.unsplash.com/photo-1504674900152-b8b9368dd606?w=800',
      },
      {
        name_en: 'Mosque Building Fund',
        name_ar: 'صندوق بناء المسجد',
        desc_en: 'Support for building new mosques and Islamic centers in underserved areas',
        desc_ar: 'دعم بناء المساجد والمراكز الإسلامية الجديدة في المناطق المحرومة',
        image: 'https://images.unsplash.com/photo-1554531173-27281c500d90?w=800',
      },
      {
        name_en: 'Water Well Project',
        name_ar: 'مشروع بئر المياه',
        desc_en: 'Provide clean water access to communities without safe drinking water',
        desc_ar: 'توفير إمكانية الوصول إلى المياه النظيفة للمجتمعات التي لا تتمتع بمياه صالحة للشرب',
        image: 'https://images.unsplash.com/photo-1559027615-cd2628902d4a?w=800',
      },
      {
        name_en: 'Islamic Education Initiative',
        name_ar: 'مبادرة التعليم الإسلامي',
        desc_en: 'Scholarships and educational support for Muslim students',
        desc_ar: 'المنح الدراسية والدعم التعليمي للطلاب المسلمين',
        image: 'https://images.unsplash.com/photo-1503676260728-1c00da068326?w=800',
      },
      {
        name_en: 'Orphan Care Program',
        name_ar: 'برنامج رعاية الأيتام',
        desc_en: 'Support and care for orphaned children in our community',
        desc_ar: 'دعم ورعاية الأطفال الأيتام في مجتمعنا',
        image: 'https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?w=800',
      },
      {
        name_en: 'Women Empowerment Program',
        name_ar: 'برنامج تمكين المرأة',
        desc_en: 'Training and support for women in our Islamic community',
        desc_ar: 'التدريب والدعم للنساء في مجتمعنا الإسلامي',
        image: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800',
      },
    ];

    for (const prog of programs) {
      await sql`
        INSERT INTO cms_content (
          type, slug, title_en, title_ar, excerpt_en, excerpt_ar,
          content_en, content_ar, featured_image_url, author_id,
          status, visibility, published_at, created_at, updated_at
        ) VALUES (
          'post', 
          ${prog.name_en.toLowerCase().replace(/\s+/g, '-')},
          ${prog.name_en}, ${prog.name_ar},
          ${prog.desc_en}, ${prog.desc_ar},
          ${prog.desc_en}, ${prog.desc_ar},
          ${prog.image},
          '${adminUserId}',
          'published', 'public', NOW(), NOW(), NOW()
        )
        ON CONFLICT DO NOTHING
      `;
    }

    // ============================================================================
    // 4. INSERT COURSES
    // ============================================================================
    console.log('🎓 Creating courses...');

    const courses = [
      {
        title_en: 'Quran Memorization (Hafiz Program)',
        title_ar: 'حفظ القرآن (برنامج الحافظ)',
        desc_en: 'Complete Quran memorization course with professional Hafiz instructors',
        desc_ar: 'دورة حفظ القرآن الكامل مع معلمي حفاظ محترفين',
        price: 49.99,
      },
      {
        title_en: 'Islamic Jurisprudence (Fiqh)',
        title_ar: 'الفقه الإسلامي',
        desc_en: 'Comprehensive Islamic jurisprudence based on Quran and Sunnah',
        desc_ar: 'فقه إسلامي شامل بناءً على القرآن والسنة',
        price: 39.99,
      },
      {
        title_en: 'Hadith Studies',
        title_ar: 'دراسة الحديث',
        desc_en: 'Learn and authenticate Islamic hadith with scholarly analysis',
        desc_ar: 'تعلم التحقق من أحاديث الإسلام مع التحليل العلمي',
        price: 34.99,
      },
      {
        title_en: 'Arabic Language for Beginners',
        title_ar: 'اللغة العربية للمبتدئين',
        desc_en: 'Learn Modern Standard Arabic and Arabic grammar',
        desc_ar: 'تعلم اللغة العربية الفصحى وقواعد اللغة العربية',
        price: 29.99,
      },
      {
        title_en: 'Islamic History',
        title_ar: 'التاريخ الإسلامي',
        desc_en: 'Complete Islamic history from the time of Prophet Muhammad',
        desc_ar: 'التاريخ الإسلامي الكامل منذ زمن النبي محمد',
        price: 24.99,
      },
      {
        title_en: 'Islamic Parenting',
        title_ar: 'الأبوة الإسلامية',
        desc_en: 'Parenting skills based on Islamic principles and modern psychology',
        desc_ar: 'مهارات الأبوة بناءً على المبادئ الإسلامية وعلم النفس الحديث',
        price: 19.99,
      },
    ];

    for (const course of courses) {
      const slug = course.title_en.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const newCourse = await sql`
        INSERT INTO courses (
          slug, title_en, title_ar, description_en, description_ar,
          primary_instructor_id, status, difficulty_level,
          language, is_paid, created_at, updated_at, published_at
        ) VALUES (
          ${slug},
          ${course.title_en}, ${course.title_ar},
          ${course.desc_en}, ${course.desc_ar},
          '${adminUserId}',
          'published', 'beginner',
          'multilingual', true, NOW(), NOW(), NOW()
        ) RETURNING id
      `;

      const courseId = newCourse[0].id;

      // Create pricing plan for course
      await sql`
        INSERT INTO pricing_plans (
          course_id, name_en, name_ar, type, price, currency,
          billing_cycle, is_active, created_at, updated_at
        ) VALUES (
          ${courseId},
          'Monthly Access', 'الوصول الشهري',
          'monthly', ${course.price}, 'USD',
          'monthly', true, NOW(), NOW()
        )
      `;

      // Create a module for the course
      const moduleResult = await sql`
        INSERT INTO modules (
          course_id, title_en, title_ar, order_index, status,
          created_at, updated_at
        ) VALUES (
          ${courseId},
          'Module 1: Introduction', 'الوحدة 1: مقدمة',
          1, 'published', NOW(), NOW()
        ) RETURNING id
      `;

      const moduleId = moduleResult[0].id;

      // Create lessons for the module
      const lessons = [
        {
          title_en: 'Getting Started',
          title_ar: 'البدء',
          content_en: 'Welcome to the course! In this lesson, we introduce the course structure and learning objectives.',
          content_ar: 'مرحبا بك في الدورة! في هذا الدرس، نقدم هيكل الدورة والأهداف التعليمية',
          duration: 10,
        },
        {
          title_en: 'Lesson 1: Foundations',
          title_ar: 'الدرس 1: الأساسيات',
          content_en: 'This lesson covers the fundamental concepts needed to succeed in this course.',
          content_ar: 'يغطي هذا الدرس المفاهيم الأساسية اللازمة للنجاح في هذه الدورة',
          duration: 20,
        },
        {
          title_en: 'Lesson 2: Core Concepts',
          title_ar: 'الدرس 2: المفاهيم الأساسية',
          content_en: 'Deep dive into the core concepts with practical examples.',
          content_ar: 'تعمق في المفاهيم الأساسية مع أمثلة عملية',
          duration: 25,
        },
      ];

      for (let i = 0; i < lessons.length; i++) {
        const lesson = lessons[i];
        await sql`
          INSERT INTO lessons (
            module_id, course_id, title_en, title_ar,
            content_en, content_ar, lesson_type, duration_minutes,
            order_index, status, created_at, updated_at
          ) VALUES (
            ${moduleId}, ${courseId},
            ${lesson.title_en}, ${lesson.title_ar},
            ${lesson.content_en}, ${lesson.content_ar},
            'video', ${lesson.duration},
            ${i + 1}, 'published', NOW(), NOW()
          )
        `;
      }
    }

    // ============================================================================
    // 5. INSERT MEDIA SAMPLES
    // ============================================================================
    console.log('🖼️  Creating media...');

    const mediaItems = [
      {
        name: 'Islamic Calligraphy - Bismillah',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1579783902614-e3fb628b3eca?w=600',
        alt_en: 'Beautiful Islamic calligraphy',
        alt_ar: 'خط عربي إسلامي جميل',
      },
      {
        name: 'Quran Study Circle',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1503676260728-1c00da068326?w=600',
        alt_en: 'Group studying Islamic texts',
        alt_ar: 'مجموعة تدرس النصوص الإسلامية',
      },
      {
        name: 'Community Mosque',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1554531173-27281c500d90?w=600',
        alt_en: 'Beautiful mosque architecture',
        alt_ar: 'هندسة معمارية جميلة للمسجد',
      },
      {
        name: 'Children Learning',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1427504494785-405a6e29dcfd?w=600',
        alt_en: 'Children in Islamic education class',
        alt_ar: 'أطفال في فصل التعليم الإسلامي',
      },
    ];

    for (const mediaItem of mediaItems) {
      await sql`
        INSERT INTO media (
          name, type, url, alt_text_en, alt_text_ar,
          uploader_id, created_at, updated_at
        ) VALUES (
          ${mediaItem.name}, ${mediaItem.type}, ${mediaItem.url},
          ${mediaItem.alt_en}, ${mediaItem.alt_ar},
          '${adminUserId}', NOW(), NOW()
        )
        ON CONFLICT DO NOTHING
      `;
    }

    console.log('✅ Database seed completed successfully!');
    console.log('📊 Summary:');
    console.log('   ✓ Organization info created');
    console.log('   ✓ 6 Pages created (Home, About, Programs, Courses, Donate, Contact)');
    console.log('   ✓ 8 Programs created');
    console.log('   ✓ 6 Courses with modules and lessons created');
    console.log('   ✓ Sample media added');

    await sql.end();
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
}

seedDatabase();
