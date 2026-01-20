#!/usr/bin/env node

/**
 * Database Seed Script for Al-Muntahha Website
 * Creates complete schema and populates with realistic data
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

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seed...\n');

    // ========================================================================
    // 1. CREATE SETTINGS TABLE
    // ========================================================================
    console.log('📋 Creating settings table...');
    await sql`
      CREATE TABLE IF NOT EXISTS settings (
        id SERIAL PRIMARY KEY,
        key VARCHAR(255) UNIQUE NOT NULL,
        value TEXT,
        type VARCHAR(50),
        deleted_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `;

    // ========================================================================
    // 2. INSERT ORGANIZATION SETTINGS
    // ========================================================================
    console.log('🏢 Inserting organization settings...');
    await sql`
      DELETE FROM settings WHERE deleted_at IS NULL
    `;

    await sql`
      INSERT INTO settings (key, value, type) VALUES 
        ('org_name_en', 'Al-Muntahha', 'string'),
        ('org_name_ar', 'المنتهى', 'string'),
        ('org_description_en', 'Islamic Non-Profit Organization Dedicated to Community Development', 'string'),
        ('org_description_ar', 'منظمة خيرية إسلامية مكرسة لتطوير المجتمع', 'string'),
        ('phone', '+1-555-123-4567', 'string'),
        ('email', 'info@almuntahha.org', 'string'),
        ('address_en', '123 Islamic Center Way, Community City, ST 12345, USA', 'string'),
        ('address_ar', '123 طريق المركز الإسلامي', 'string'),
        ('whatsapp_number', '+1-555-123-4567', 'string'),
        ('facebook_url', 'https://facebook.com/almuntahha', 'string'),
        ('instagram_url', 'https://instagram.com/almuntahha', 'string'),
        ('youtube_url', 'https://youtube.com/@almuntahha', 'string'),
        ('twitter_url', 'https://twitter.com/almuntahha', 'string'),
        ('bank_account_en', 'Account: 1234567890 | Routing: 021000021', 'string'),
        ('bank_account_ar', 'الحساب: 1234567890', 'string'),
        ('paypal_email', 'donate@almuntahha.org', 'string'),
        ('stripe_public_key', 'pk_live_almuntahha', 'string')
    `;

    // ========================================================================
    // 3. CREATE CMS_CONTENT TABLE (Pages & Programs)
    // ========================================================================
    console.log('📄 Creating cms_content table...');
    await sql`
      CREATE TABLE IF NOT EXISTS cms_content (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        slug VARCHAR(255) UNIQUE,
        description TEXT,
        content TEXT,
        type VARCHAR(50),
        status VARCHAR(50) DEFAULT 'published',
        image_url VARCHAR(500),
        featured BOOLEAN DEFAULT FALSE,
        author VARCHAR(255),
        views INTEGER DEFAULT 0,
        deleted_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `;

    // Delete existing content
    await sql`DELETE FROM cms_content`;

    // ========================================================================
    // 4. INSERT PAGES
    // ========================================================================
    console.log('📖 Inserting pages...');
    await sql`
      INSERT INTO cms_content (title, slug, description, content, type, status, featured) VALUES
        (
          'Home',
          'home',
          'Welcome to Al-Muntahha',
          'Al-Muntahha is a leading Islamic organization dedicated to providing quality education, spiritual guidance, and community services. We serve thousands of members through our comprehensive programs and initiatives.',
          'page',
          'published',
          TRUE
        ),
        (
          'About Us',
          'about',
          'About Al-Muntahha Islamic Organization',
          'Founded in 2015, Al-Muntahha has grown to become a trusted institution in the community. Our mission is to promote Islamic education, foster community unity, and provide social services. We believe in the power of education and community to transform lives.',
          'page',
          'published',
          TRUE
        ),
        (
          'Contact',
          'contact',
          'Get in Touch with Al-Muntahha',
          'We would love to hear from you. Please reach out with any questions or to learn more about our programs.',
          'page',
          'published',
          FALSE
        ),
        (
          'Privacy Policy',
          'privacy',
          'Our Privacy Policy',
          'We respect your privacy and are committed to protecting your personal information.',
          'page',
          'published',
          FALSE
        )
    `;

    // ========================================================================
    // 5. CREATE COURSES TABLE
    // ========================================================================
    console.log('📚 Creating courses table...');
    await sql`
      CREATE TABLE IF NOT EXISTS courses (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        slug VARCHAR(255) UNIQUE,
        description TEXT,
        content TEXT,
        instructor VARCHAR(255),
        duration_weeks INTEGER,
        level VARCHAR(50),
        image_url VARCHAR(500),
        status VARCHAR(50) DEFAULT 'active',
        featured BOOLEAN DEFAULT FALSE,
        enrolled INTEGER DEFAULT 0,
        deleted_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `;

    await sql`DELETE FROM courses`;

    // ========================================================================
    // 6. INSERT COURSES
    // ========================================================================
    console.log('🎓 Inserting courses...');
    await sql`
      INSERT INTO courses (title, slug, description, content, instructor, duration_weeks, level, status, featured, enrolled) VALUES
        (
          'Quranic Studies Fundamentals',
          'quranic-studies',
          'Learn the basics of Quranic recitation and interpretation',
          'This comprehensive course covers the fundamentals of Quranic studies including proper recitation techniques (Tajweed), basic Quranic Arabic vocabulary, and introduction to Tafsir (interpretation).',
          'Sheikh Abdullah Al-Mansouri',
          12,
          'Beginner',
          'active',
          TRUE,
          234
        ),
        (
          'Islamic History & Civilization',
          'islamic-history',
          'Explore the rich history of Islamic civilization',
          'Journey through 1400 years of Islamic history. Learn about the life of the Prophet Muhammad, the Golden Age of Islam, and the contributions of Islamic scholars to science, mathematics, and philosophy.',
          'Dr. Fatima Al-Rashid',
          10,
          'Beginner',
          'active',
          TRUE,
          189
        ),
        (
          'Islamic Finance 101',
          'islamic-finance',
          'Understanding Sharia-compliant banking and investments',
          'Understand the principles of Islamic finance, including Zakat, Riba, Halal investments, and how Islamic banking works. Perfect for both personal finance and business applications.',
          'Prof. Omar Al-Nasser',
          8,
          'Intermediate',
          'active',
          FALSE,
          67
        ),
        (
          'Arabic Language Basics',
          'arabic-language',
          'Begin your journey learning Modern Standard Arabic',
          'Start from scratch and learn the Arabic alphabet, basic grammar, common phrases, and conversational skills. Classes are interactive with native Arabic speakers.',
          'Ustadha Aisha Al-Mansouri',
          16,
          'Beginner',
          'active',
          TRUE,
          156
        ),
        (
          'Islamic Ethics & Values',
          'islamic-ethics',
          'Build strong moral and ethical foundations',
          'Explore Islamic principles of ethics, character development, and moral decision-making in modern society. Learn how Islamic values apply to contemporary challenges.',
          'Sheikh Mohamed Al-Jundi',
          6,
          'All Levels',
          'active',
          FALSE,
          98
        ),
        (
          'Hadith Studies & Methodology',
          'hadith-studies',
          'Master the science of Hadith collection and verification',
          'Deep dive into the science of Hadith (Ilm al-Hadith), authentication methods, and the methodology used by Islamic scholars to preserve the Sunnah.',
          'Dr. Hassan Al-Azhari',
          14,
          'Advanced',
          'active',
          FALSE,
          45
        )
    `;

    // ========================================================================
    // 7. CREATE PRICING_PLANS TABLE
    // ========================================================================
    console.log('💰 Creating pricing_plans table...');
    await sql`
      CREATE TABLE IF NOT EXISTS pricing_plans (
        id SERIAL PRIMARY KEY,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        name VARCHAR(255),
        price DECIMAL(10, 2),
        billing_cycle VARCHAR(50),
        status VARCHAR(50) DEFAULT 'active',
        deleted_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `;

    await sql`DELETE FROM pricing_plans`;

    // ========================================================================
    // 8. INSERT PRICING PLANS
    // ========================================================================
    console.log('💳 Inserting pricing plans...');
    const coursePricing = [
      { course_id: 1, name: 'Full Course Access', price: 99.99, billing_cycle: 'once' },
      { course_id: 2, name: 'Full Course Access', price: 79.99, billing_cycle: 'once' },
      { course_id: 3, name: 'Full Course Access', price: 129.99, billing_cycle: 'once' },
      { course_id: 4, name: 'Full Course Access', price: 89.99, billing_cycle: 'once' },
      { course_id: 5, name: 'Full Course Access', price: 49.99, billing_cycle: 'once' },
      { course_id: 6, name: 'Full Course Access', price: 149.99, billing_cycle: 'once' },
    ];

    for (const pricing of coursePricing) {
      await sql`
        INSERT INTO pricing_plans (course_id, name, price, billing_cycle, status) VALUES
          (${pricing.course_id}, ${pricing.name}, ${pricing.price}, ${pricing.billing_cycle}, 'active')
      `;
    }

    // ========================================================================
    // 9. CREATE PROGRAMS TABLE (Services/Initiatives)
    // ========================================================================
    console.log('🎯 Creating programs table...');
    await sql`
      CREATE TABLE IF NOT EXISTS programs (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        slug VARCHAR(255) UNIQUE,
        description TEXT,
        content TEXT,
        image_url VARCHAR(500),
        status VARCHAR(50) DEFAULT 'active',
        featured BOOLEAN DEFAULT FALSE,
        participants INTEGER DEFAULT 0,
        deleted_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `;

    await sql`DELETE FROM programs`;

    // ========================================================================
    // 10. INSERT PROGRAMS
    // ========================================================================
    console.log('📋 Inserting programs...');
    await sql`
      INSERT INTO programs (title, slug, description, content, status, featured, participants) VALUES
        (
          'Community Education Initiative',
          'community-education',
          'Providing free Islamic education to underserved communities',
          'Our Community Education Initiative aims to provide high-quality Islamic education to families who cannot afford formal instruction. We operate free classes every weekend.',
          'active',
          TRUE,
          450
        ),
        (
          'Youth Development Program',
          'youth-development',
          'Empowering Muslim youth through education and mentorship',
          'We provide mentorship, career guidance, and Islamic education to Muslim youth aged 13-25. Our goal is to help them succeed academically and spiritually.',
          'active',
          TRUE,
          320
        ),
        (
          'Interfaith Dialogue Forum',
          'interfaith-dialogue',
          'Building bridges between different faith communities',
          'We regularly host interfaith discussions and collaborative community service projects to promote understanding and cooperation between different religious communities.',
          'active',
          FALSE,
          180
        ),
        (
          'Social Services & Charity',
          'social-services',
          'Supporting families in crisis through our charitable programs',
          'We provide emergency assistance, food banks, medical aid, and emergency housing support. Our goal is to ensure no family in our community goes without basic needs.',
          'active',
          TRUE,
          600
        ),
        (
          'Women Empowerment Initiative',
          'women-empowerment',
          'Supporting Muslim women through education and professional development',
          'We run business skills workshops, professional development seminars, and mentorship programs specifically designed for Muslim women entrepreneurs and professionals.',
          'active',
          FALSE,
          210
        ),
        (
          'Islamic Counseling Services',
          'counseling-services',
          'Professional counseling services from an Islamic perspective',
          'Our trained Islamic counselors provide mental health support, marriage counseling, and family mediation services within an Islamic framework.',
          'active',
          TRUE,
          95
        ),
        (
          'Masjid Maintenance & Sustainability',
          'masjid-maintenance',
          'Managing and maintaining our beautiful mosque facility',
          'We maintain and develop our mosque facility to provide a welcoming space for worship, learning, and community gathering.',
          'active',
          FALSE,
          280
        ),
        (
          'Online Learning Platform',
          'online-learning',
          'Accessible Islamic education for the digital age',
          'Our comprehensive online platform provides video lectures, interactive courses, and live streaming of classes for students worldwide.',
          'active',
          TRUE,
          1200
        )
    `;

    // ========================================================================
    // 11. CREATE DONATIONS TABLE
    // ========================================================================
    console.log('💝 Creating donations table...');
    await sql`
      CREATE TABLE IF NOT EXISTS donations (
        id SERIAL PRIMARY KEY,
        amount DECIMAL(10, 2) NOT NULL,
        currency VARCHAR(3) DEFAULT 'USD',
        donor_email VARCHAR(255),
        donor_name VARCHAR(255),
        payment_id VARCHAR(255) UNIQUE,
        status VARCHAR(50) DEFAULT 'completed',
        processed_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `;

    // ========================================================================
    // 12. CREATE COURSE_ENROLLMENTS TABLE
    // ========================================================================
    console.log('✅ Creating course_enrollments table...');
    await sql`
      CREATE TABLE IF NOT EXISTS course_enrollments (
        id SERIAL PRIMARY KEY,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        user_email VARCHAR(255) NOT NULL,
        payment_id VARCHAR(255),
        status VARCHAR(50) DEFAULT 'active',
        enrolled_at TIMESTAMP DEFAULT NOW(),
        created_at TIMESTAMP DEFAULT NOW()
      )
    `;

    // ========================================================================
    // 13. CREATE TESTIMONIALS TABLE
    // ========================================================================
    console.log('⭐ Creating testimonials table...');
    await sql`
      CREATE TABLE IF NOT EXISTS testimonials (
        id SERIAL PRIMARY KEY,
        author_name VARCHAR(255) NOT NULL,
        author_email VARCHAR(255),
        rating INTEGER,
        comment TEXT,
        course_id INTEGER REFERENCES courses(id),
        program_id INTEGER REFERENCES programs(id),
        status VARCHAR(50) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT NOW()
      )
    `;

    await sql`DELETE FROM testimonials`;

    console.log('💬 Inserting testimonials...');
    await sql`
      INSERT INTO testimonials (author_name, author_email, rating, comment, course_id, status) VALUES
        (
          'Ahmad Hassan',
          'ahmad@example.com',
          5,
          'The Quranic Studies course was life-changing. The instructor is knowledgeable and the curriculum is well-structured. Highly recommended!',
          1,
          'approved'
        ),
        (
          'Fatima Al-Rashid',
          'fatima@example.com',
          5,
          'I learned so much from the Islamic History course. The lessons are engaging and thought-provoking.',
          2,
          'approved'
        ),
        (
          'Mohammed Al-Mansouri',
          'mohammed@example.com',
          5,
          'The Arabic Language course made learning the language fun and accessible. I recommend it to everyone!',
          4,
          'approved'
        )
    `;

    console.log('\n✅ Database seeded successfully!\n');
    console.log('📊 Summary:');
    console.log('   ✓ Settings table populated');
    console.log('   ✓ 4 Pages created');
    console.log('   ✓ 6 Courses created with pricing');
    console.log('   ✓ 8 Programs created');
    console.log('   ✓ 3 Testimonials added');
    console.log('\n🚀 Your website is now ready to display live data!\n');

    await sql.end();
  } catch (error) {
    console.error('\n❌ Error seeding database:');
    console.error(error);
    console.log('\n⚠️  Troubleshooting tips:');
    console.log('   1. Check your DATABASE_URL in .env.local');
    console.log('   2. Verify your database is accessible');
    console.log('   3. Check your network connection');
    console.log('   4. Ensure PostgreSQL is running\n');
    process.exit(1);
  }
}

// Run the seed function
seedDatabase();
