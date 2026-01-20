-- ============================================================================
-- AL-MUNTAHHA: Comprehensive PostgreSQL Database Schema
-- Website CMS + Online Learning Management System (LMS)
-- ============================================================================
-- PostgreSQL Version: 14+
-- Neon Compatible: Yes
-- Character Set: UTF-8 (Full Arabic & English Support)
-- ============================================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For full-text search optimization

-- ============================================================================
-- ENUMS & CUSTOM TYPES
-- ============================================================================

-- User role enumeration
CREATE TYPE user_role_enum AS ENUM (
    'super_admin',
    'admin',
    'editor',
    'instructor',
    'content_manager',
    'site_visitor',
    'learner'
);

-- Content status enumeration
CREATE TYPE content_status_enum AS ENUM (
    'draft',
    'published',
    'scheduled',
    'archived',
    'pending_review'
);

-- Content visibility enumeration
CREATE TYPE content_visibility_enum AS ENUM (
    'public',
    'private',
    'members_only',
    'restricted'
);

-- Content type enumeration
CREATE TYPE content_type_enum AS ENUM (
    'page',
    'post',
    'blog',
    'announcement',
    'document'
);

-- Media type enumeration
CREATE TYPE media_type_enum AS ENUM (
    'image',
    'video',
    'audio',
    'document',
    'pdf',
    'archive'
);

-- Course status enumeration
CREATE TYPE course_status_enum AS ENUM (
    'draft',
    'published',
    'archived',
    'maintenance'
);

-- Lesson type enumeration
CREATE TYPE lesson_type_enum AS ENUM (
    'video',
    'text',
    'quiz',
    'assignment',
    'discussion',
    'live_session',
    'mixed'
);

-- Enrollment status enumeration
CREATE TYPE enrollment_status_enum AS ENUM (
    'enrolled',
    'completed',
    'dropped',
    'paused',
    'pending'
);

-- Progress status enumeration
CREATE TYPE progress_status_enum AS ENUM (
    'not_started',
    'in_progress',
    'completed',
    'failed'
);

-- Payment status enumeration
CREATE TYPE payment_status_enum AS ENUM (
    'pending',
    'completed',
    'failed',
    'refunded',
    'cancelled'
);

-- Payment method enumeration
CREATE TYPE payment_method_enum AS ENUM (
    'credit_card',
    'debit_card',
    'paypal',
    'stripe',
    'bank_transfer',
    'free'
);

-- Notification type enumeration
CREATE TYPE notification_type_enum AS ENUM (
    'course_announcement',
    'lesson_available',
    'assignment_deadline',
    'course_completion',
    'forum_reply',
    'message',
    'system_alert',
    'enrollment_confirmation'
);

-- Pricing plan type enumeration
CREATE TYPE pricing_plan_type_enum AS ENUM (
    'free',
    'monthly',
    'yearly',
    'lifetime',
    'custom'
);

-- ============================================================================
-- CORE TABLES: USERS & AUTHENTICATION
-- ============================================================================

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    email_verified BOOLEAN DEFAULT FALSE,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(255),
    last_name VARCHAR(255),
    phone_number VARCHAR(20),
    avatar_url VARCHAR(2048),
    bio TEXT,
    role user_role_enum NOT NULL DEFAULT 'site_visitor',
    status VARCHAR(50) DEFAULT 'active', -- active, inactive, suspended, deleted
    preferred_language VARCHAR(10) DEFAULT 'en', -- en, ar
    timezone VARCHAR(100) DEFAULT 'UTC',
    last_login_at TIMESTAMP WITH TIME ZONE,
    two_factor_enabled BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE,
    metadata JSONB DEFAULT '{}'::jsonb, -- Store extra user data (Arabic name variants, preferences, etc.)
    
    CONSTRAINT check_email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}$'),
    CONSTRAINT check_status CHECK (status IN ('active', 'inactive', 'suspended', 'deleted'))
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_users_created_at ON users(created_at);
CREATE INDEX idx_users_deleted_at ON users(deleted_at) WHERE deleted_at IS NULL;

-- User sessions for authentication tracking
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    ip_address INET,
    user_agent TEXT,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    revoked_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    CONSTRAINT check_expiry CHECK (expires_at > created_at)
);

CREATE INDEX idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_expires_at ON user_sessions(expires_at);

-- ============================================================================
-- RBAC: ROLES & PERMISSIONS
-- ============================================================================

CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    level INTEGER NOT NULL DEFAULT 0, -- 0=admin, 1=editor, 2=user, etc.
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

INSERT INTO roles (name, description, level) VALUES
    ('super_admin', 'Full system access', 0),
    ('admin', 'Administrative access to CMS and LMS', 1),
    ('editor', 'Content editing and publishing', 2),
    ('instructor', 'Manage courses and learners', 3),
    ('content_manager', 'Manage CMS content only', 4),
    ('site_visitor', 'View public content', 5),
    ('learner', 'Enroll in courses and learn', 6);

CREATE TABLE permissions (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    category VARCHAR(50), -- cms, lms, admin, user_management
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE role_permissions (
    role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id INTEGER NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

CREATE INDEX idx_role_permissions_role_id ON role_permissions(role_id);

-- ============================================================================
-- CMS TABLES: CONTENT MANAGEMENT SYSTEM
-- ============================================================================

-- Content categories
CREATE TABLE content_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug VARCHAR(255) UNIQUE NOT NULL,
    name_en VARCHAR(255) NOT NULL,
    name_ar VARCHAR(255) NOT NULL,
    description_en TEXT,
    description_ar TEXT,
    icon_url VARCHAR(2048),
    color_hex VARCHAR(7),
    parent_id UUID REFERENCES content_categories(id) ON DELETE SET NULL,
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_content_categories_slug ON content_categories(slug);
CREATE INDEX idx_content_categories_parent_id ON content_categories(parent_id);

-- CMS Content (Pages, Posts, Blogs, Announcements)
CREATE TABLE cms_content (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type content_type_enum NOT NULL,
    slug VARCHAR(255) NOT NULL,
    title_en VARCHAR(500) NOT NULL,
    title_ar VARCHAR(500) NOT NULL,
    excerpt_en TEXT,
    excerpt_ar TEXT,
    content_en TEXT,
    content_ar TEXT,
    featured_image_url VARCHAR(2048),
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
    category_id UUID REFERENCES content_categories(id) ON DELETE SET NULL,
    status content_status_enum NOT NULL DEFAULT 'draft',
    visibility content_visibility_enum NOT NULL DEFAULT 'public',
    published_at TIMESTAMP WITH TIME ZONE,
    scheduled_publish_at TIMESTAMP WITH TIME ZONE,
    seo_title_en VARCHAR(255),
    seo_title_ar VARCHAR(255),
    seo_description_en VARCHAR(500),
    seo_description_ar VARCHAR(500),
    seo_keywords_en VARCHAR(500),
    seo_keywords_ar VARCHAR(500),
    view_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE,
    metadata JSONB DEFAULT '{}'::jsonb, -- Additional multilingual content, custom fields
    
    CONSTRAINT unique_slug_type CHECK (true)
);

-- Compound unique constraint for slug per type
CREATE UNIQUE INDEX idx_cms_content_slug_type ON cms_content(slug, type) WHERE deleted_at IS NULL;
CREATE INDEX idx_cms_content_type ON cms_content(type);
CREATE INDEX idx_cms_content_status ON cms_content(status);
CREATE INDEX idx_cms_content_visibility ON cms_content(visibility);
CREATE INDEX idx_cms_content_author_id ON cms_content(author_id);
CREATE INDEX idx_cms_content_category_id ON cms_content(category_id);
CREATE INDEX idx_cms_content_published_at ON cms_content(published_at) WHERE status = 'published';
CREATE INDEX idx_cms_content_created_at ON cms_content(created_at);
CREATE INDEX idx_cms_content_deleted_at ON cms_content(deleted_at) WHERE deleted_at IS NULL;
-- Full-text search indexes for Arabic and English
CREATE INDEX idx_cms_content_title_en_fts ON cms_content USING GIN (to_tsvector('english', title_en));
CREATE INDEX idx_cms_content_title_ar_trgm ON cms_content USING GIN (title_ar gin_trgm_ops);
CREATE INDEX idx_cms_content_content_en_fts ON cms_content USING GIN (to_tsvector('english', content_en));

-- Content versioning for audit trail and rollback
CREATE TABLE cms_content_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    content_id UUID NOT NULL REFERENCES cms_content(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    title_en VARCHAR(500),
    title_ar VARCHAR(500),
    content_en TEXT,
    content_ar TEXT,
    excerpt_en TEXT,
    excerpt_ar TEXT,
    changed_by UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
    change_description TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    CONSTRAINT unique_content_version UNIQUE (content_id, version_number)
);

CREATE INDEX idx_cms_content_versions_content_id ON cms_content_versions(content_id);

-- Content tags
CREATE TABLE tags (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug VARCHAR(255) UNIQUE NOT NULL,
    name_en VARCHAR(255) NOT NULL,
    name_ar VARCHAR(255) NOT NULL,
    description_en TEXT,
    description_ar TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tags_slug ON tags(slug);

-- Content-Tag relationships
CREATE TABLE cms_content_tags (
    content_id UUID NOT NULL REFERENCES cms_content(id) ON DELETE CASCADE,
    tag_id UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (content_id, tag_id)
);

CREATE INDEX idx_cms_content_tags_tag_id ON cms_content_tags(tag_id);

-- ============================================================================
-- MEDIA MANAGEMENT
-- ============================================================================

CREATE TABLE media (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(500) NOT NULL,
    type media_type_enum NOT NULL,
    url VARCHAR(2048) NOT NULL, -- Cloudinary URL or S3 URL
    cloudinary_public_id VARCHAR(500), -- For easy Cloudinary management
    mime_type VARCHAR(100),
    file_size BIGINT, -- Size in bytes
    width INTEGER, -- For images/videos
    height INTEGER, -- For images/videos
    duration DECIMAL(10, 2), -- For videos/audio in seconds
    alt_text_en VARCHAR(500),
    alt_text_ar VARCHAR(500),
    description_en TEXT,
    description_ar TEXT,
    uploader_id UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE,
    metadata JSONB DEFAULT '{}'::jsonb -- Thumbnail URLs, transformations, etc.
);

CREATE INDEX idx_media_type ON media(type);
CREATE INDEX idx_media_uploader_id ON media(uploader_id);
CREATE INDEX idx_media_created_at ON media(created_at);
CREATE INDEX idx_media_deleted_at ON media(deleted_at) WHERE deleted_at IS NULL;

-- Media-to-Content relationships
CREATE TABLE media_relations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    media_id UUID NOT NULL REFERENCES media(id) ON DELETE CASCADE,
    content_id UUID REFERENCES cms_content(id) ON DELETE CASCADE,
    lesson_id UUID, -- Will reference lessons table
    usage_type VARCHAR(100), -- featured_image, thumbnail, body_content, etc.
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_media_relations_media_id ON media_relations(media_id);
CREATE INDEX idx_media_relations_content_id ON media_relations(content_id);
CREATE INDEX idx_media_relations_lesson_id ON media_relations(lesson_id);

-- ============================================================================
-- LMS TABLES: LEARNING MANAGEMENT SYSTEM
-- ============================================================================

-- Courses
CREATE TABLE courses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug VARCHAR(255) UNIQUE NOT NULL,
    title_en VARCHAR(500) NOT NULL,
    title_ar VARCHAR(500) NOT NULL,
    description_en TEXT,
    description_ar TEXT,
    short_description_en VARCHAR(500),
    short_description_ar VARCHAR(500),
    featured_image_url VARCHAR(2048),
    cover_image_url VARCHAR(2048),
    status course_status_enum NOT NULL DEFAULT 'draft',
    difficulty_level VARCHAR(50), -- beginner, intermediate, advanced
    category_id UUID REFERENCES content_categories(id) ON DELETE SET NULL,
    primary_instructor_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    estimated_hours DECIMAL(10, 2), -- Course duration in hours
    language VARCHAR(10) DEFAULT 'multilingual', -- en, ar, multilingual
    is_paid BOOLEAN DEFAULT FALSE,
    enrollment_limit INTEGER, -- NULL = unlimited
    current_enrollment_count INTEGER DEFAULT 0,
    rating DECIMAL(3, 2) DEFAULT 0.00,
    total_ratings INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    published_at TIMESTAMP WITH TIME ZONE,
    deleted_at TIMESTAMP WITH TIME ZONE,
    metadata JSONB DEFAULT '{}'::jsonb, -- Certifications, prerequisites, learning outcomes
    
    CONSTRAINT check_rating CHECK (rating >= 0 AND rating <= 5)
);

CREATE INDEX idx_courses_slug ON courses(slug);
CREATE INDEX idx_courses_status ON courses(status);
CREATE INDEX idx_courses_category_id ON courses(category_id);
CREATE INDEX idx_courses_primary_instructor_id ON courses(primary_instructor_id);
CREATE INDEX idx_courses_is_paid ON courses(is_paid);
CREATE INDEX idx_courses_published_at ON courses(published_at);
CREATE INDEX idx_courses_created_at ON courses(created_at);
CREATE INDEX idx_courses_deleted_at ON courses(deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_courses_title_en_fts ON courses USING GIN (to_tsvector('english', title_en));
CREATE INDEX idx_courses_title_ar_trgm ON courses USING GIN (title_ar gin_trgm_ops);

-- Course instructors (many-to-many, as courses can have multiple instructors)
CREATE TABLE course_instructors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    instructor_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(100) DEFAULT 'instructor', -- instructor, co-instructor, assistant
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    CONSTRAINT unique_course_instructor UNIQUE (course_id, instructor_id)
);

CREATE INDEX idx_course_instructors_course_id ON course_instructors(course_id);
CREATE INDEX idx_course_instructors_instructor_id ON course_instructors(instructor_id);

-- Course modules (organizational structure)
CREATE TABLE modules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title_en VARCHAR(500) NOT NULL,
    title_ar VARCHAR(500) NOT NULL,
    description_en TEXT,
    description_ar TEXT,
    order_index INTEGER NOT NULL,
    status VARCHAR(50) DEFAULT 'draft', -- draft, published
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE,
    
    CONSTRAINT unique_module_order UNIQUE (course_id, order_index),
    CONSTRAINT check_order_index CHECK (order_index >= 0)
);

CREATE INDEX idx_modules_course_id ON modules(course_id);
CREATE INDEX idx_modules_status ON modules(status);
CREATE INDEX idx_modules_order_index ON modules(order_index);

-- Lessons (atomic learning units)
CREATE TABLE lessons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    module_id UUID NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE, -- Denormalized for faster queries
    title_en VARCHAR(500) NOT NULL,
    title_ar VARCHAR(500) NOT NULL,
    description_en TEXT,
    description_ar TEXT,
    content_en TEXT, -- Rich text content
    content_ar TEXT, -- Rich text content
    lesson_type lesson_type_enum NOT NULL,
    duration_minutes INTEGER, -- Estimated duration
    order_index INTEGER NOT NULL,
    status VARCHAR(50) DEFAULT 'draft',
    is_preview BOOLEAN DEFAULT FALSE, -- Allow preview before enrollment
    requires_completion BOOLEAN DEFAULT TRUE,
    passing_score INTEGER, -- For quiz lessons
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE,
    metadata JSONB DEFAULT '{}'::jsonb, -- Learning objectives, resources, attachments URLs
    
    CONSTRAINT unique_lesson_order UNIQUE (module_id, order_index),
    CONSTRAINT check_order_index CHECK (order_index >= 0),
    CONSTRAINT check_passing_score CHECK (passing_score IS NULL OR (passing_score >= 0 AND passing_score <= 100))
);

CREATE INDEX idx_lessons_module_id ON lessons(module_id);
CREATE INDEX idx_lessons_course_id ON lessons(course_id);
CREATE INDEX idx_lessons_lesson_type ON lessons(lesson_type);
CREATE INDEX idx_lessons_order_index ON lessons(order_index);
CREATE INDEX idx_lessons_status ON lessons(status);

-- Lesson resources (media files, downloads, references)
CREATE TABLE lesson_resources (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    media_id UUID REFERENCES media(id) ON DELETE SET NULL,
    title_en VARCHAR(500) NOT NULL,
    title_ar VARCHAR(500) NOT NULL,
    resource_type VARCHAR(100), -- video, pdf, document, zip, link
    url VARCHAR(2048),
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_lesson_resources_lesson_id ON lesson_resources(lesson_id);
CREATE INDEX idx_lesson_resources_media_id ON lesson_resources(media_id);

-- ============================================================================
-- PRICING & PAYMENT SYSTEM
-- ============================================================================

-- Pricing plans for courses
CREATE TABLE pricing_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    name_en VARCHAR(255) NOT NULL,
    name_ar VARCHAR(255) NOT NULL,
    description_en TEXT,
    description_ar TEXT,
    type pricing_plan_type_enum NOT NULL,
    price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    currency VARCHAR(3) DEFAULT 'USD',
    billing_cycle VARCHAR(50), -- monthly, yearly, one-time
    trial_days INTEGER DEFAULT 0,
    max_enrollments INTEGER, -- NULL = unlimited
    current_enrollments INTEGER DEFAULT 0,
    discount_percentage DECIMAL(5, 2) DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    CONSTRAINT check_price CHECK (price >= 0),
    CONSTRAINT check_discount CHECK (discount_percentage >= 0 AND discount_percentage <= 100)
);

CREATE INDEX idx_pricing_plans_course_id ON pricing_plans(course_id);
CREATE INDEX idx_pricing_plans_is_active ON pricing_plans(is_active);

-- Coupon codes
CREATE TABLE coupon_codes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(100) UNIQUE NOT NULL,
    description_en VARCHAR(500),
    description_ar VARCHAR(500),
    discount_type VARCHAR(50), -- percentage, fixed_amount
    discount_value DECIMAL(12, 2) NOT NULL,
    max_usage INTEGER, -- NULL = unlimited
    current_usage INTEGER DEFAULT 0,
    valid_from TIMESTAMP WITH TIME ZONE NOT NULL,
    valid_until TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT TRUE,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    CONSTRAINT check_discount_value CHECK (discount_value > 0)
);

CREATE INDEX idx_coupon_codes_code ON coupon_codes(code);
CREATE INDEX idx_coupon_codes_is_active ON coupon_codes(is_active);
CREATE INDEX idx_coupon_codes_valid_until ON coupon_codes(valid_until);

-- Transactions/Payments
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    pricing_plan_id UUID NOT NULL REFERENCES pricing_plans(id) ON DELETE RESTRICT,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
    coupon_code_id UUID REFERENCES coupon_codes(id) ON DELETE SET NULL,
    amount DECIMAL(12, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    discount_amount DECIMAL(12, 2) DEFAULT 0.00,
    final_amount DECIMAL(12, 2) NOT NULL,
    payment_method payment_method_enum NOT NULL,
    status payment_status_enum NOT NULL DEFAULT 'pending',
    transaction_reference VARCHAR(255) UNIQUE, -- Payment gateway reference
    stripe_payment_intent_id VARCHAR(255), -- Stripe integration
    paypal_transaction_id VARCHAR(255), -- PayPal integration
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    refunded_at TIMESTAMP WITH TIME ZONE,
    
    CONSTRAINT check_amounts CHECK (amount > 0 AND final_amount > 0 AND discount_amount >= 0)
);

CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_course_id ON transactions(course_id);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_created_at ON transactions(created_at);
CREATE INDEX idx_transactions_stripe_payment_intent_id ON transactions(stripe_payment_intent_id);

-- Subscription records
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    pricing_plan_id UUID NOT NULL REFERENCES pricing_plans(id) ON DELETE RESTRICT,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
    status VARCHAR(50) DEFAULT 'active', -- active, paused, cancelled
    auto_renew BOOLEAN DEFAULT TRUE,
    started_at TIMESTAMP WITH TIME ZONE NOT NULL,
    current_period_start TIMESTAMP WITH TIME ZONE NOT NULL,
    current_period_end TIMESTAMP WITH TIME ZONE NOT NULL,
    cancelled_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    CONSTRAINT check_dates CHECK (current_period_start < current_period_end)
);

CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_course_id ON subscriptions(course_id);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);
CREATE INDEX idx_subscriptions_current_period_end ON subscriptions(current_period_end);

-- ============================================================================
-- ENROLLMENT & PROGRESS TRACKING
-- ============================================================================

-- Course enrollments
CREATE TABLE enrollments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    pricing_plan_id UUID REFERENCES pricing_plans(id) ON DELETE SET NULL,
    status enrollment_status_enum NOT NULL DEFAULT 'enrolled',
    enrolled_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    dropped_at TIMESTAMP WITH TIME ZONE,
    progress_percentage INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    CONSTRAINT unique_enrollment UNIQUE (user_id, course_id),
    CONSTRAINT check_progress CHECK (progress_percentage >= 0 AND progress_percentage <= 100)
);

CREATE INDEX idx_enrollments_user_id ON enrollments(user_id);
CREATE INDEX idx_enrollments_course_id ON enrollments(course_id);
CREATE INDEX idx_enrollments_status ON enrollments(status);
CREATE INDEX idx_enrollments_progress_percentage ON enrollments(progress_percentage);
CREATE INDEX idx_enrollments_completed_at ON enrollments(completed_at);

-- Lesson progress tracking per user
CREATE TABLE lesson_progress (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    enrollment_id UUID REFERENCES enrollments(id) ON DELETE CASCADE,
    status progress_status_enum NOT NULL DEFAULT 'not_started',
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    duration_seconds INTEGER DEFAULT 0, -- Time spent on lesson
    score INTEGER, -- For quiz lessons
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    metadata JSONB DEFAULT '{}'::jsonb, -- Quiz answers, submission details, etc.
    
    CONSTRAINT unique_lesson_progress UNIQUE (user_id, lesson_id),
    CONSTRAINT check_score CHECK (score IS NULL OR (score >= 0 AND score <= 100))
);

CREATE INDEX idx_lesson_progress_user_id ON lesson_progress(user_id);
CREATE INDEX idx_lesson_progress_lesson_id ON lesson_progress(lesson_id);
CREATE INDEX idx_lesson_progress_course_id ON lesson_progress(course_id);
CREATE INDEX idx_lesson_progress_status ON lesson_progress(status);
CREATE INDEX idx_lesson_progress_completed_at ON lesson_progress(completed_at);

-- Assessments (quizzes, assignments)
CREATE TABLE assessments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title_en VARCHAR(500) NOT NULL,
    title_ar VARCHAR(500) NOT NULL,
    description_en TEXT,
    description_ar TEXT,
    assessment_type VARCHAR(50), -- quiz, assignment, project
    total_points INTEGER NOT NULL DEFAULT 100,
    passing_score INTEGER NOT NULL DEFAULT 60,
    duration_minutes INTEGER, -- Time limit for quiz
    max_attempts INTEGER DEFAULT 3,
    shuffle_questions BOOLEAN DEFAULT FALSE,
    show_correct_answers BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    CONSTRAINT check_scores CHECK (passing_score >= 0 AND total_points > 0 AND passing_score <= total_points)
);

CREATE INDEX idx_assessments_lesson_id ON assessments(lesson_id);
CREATE INDEX idx_assessments_course_id ON assessments(course_id);

-- Assessment questions
CREATE TABLE assessment_questions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    question_type VARCHAR(50), -- multiple_choice, true_false, short_answer, essay
    question_text_en TEXT NOT NULL,
    question_text_ar TEXT NOT NULL,
    points INTEGER NOT NULL DEFAULT 1,
    order_index INTEGER NOT NULL,
    explanation_en TEXT,
    explanation_ar TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    CONSTRAINT check_points CHECK (points > 0)
);

CREATE INDEX idx_assessment_questions_assessment_id ON assessment_questions(assessment_id);
CREATE INDEX idx_assessment_questions_order_index ON assessment_questions(order_index);

-- Assessment question options (for multiple choice, etc.)
CREATE TABLE assessment_question_options (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    question_id UUID NOT NULL REFERENCES assessment_questions(id) ON DELETE CASCADE,
    option_text_en VARCHAR(500) NOT NULL,
    option_text_ar VARCHAR(500) NOT NULL,
    is_correct BOOLEAN DEFAULT FALSE,
    order_index INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_assessment_question_options_question_id ON assessment_question_options(question_id);

-- User assessment attempts
CREATE TABLE assessment_attempts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    attempt_number INTEGER NOT NULL,
    score INTEGER,
    passed BOOLEAN,
    started_at TIMESTAMP WITH TIME ZONE NOT NULL,
    submitted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    CONSTRAINT unique_attempt UNIQUE (user_id, assessment_id, attempt_number),
    CONSTRAINT check_score CHECK (score IS NULL OR (score >= 0 AND score <= 100))
);

CREATE INDEX idx_assessment_attempts_user_id ON assessment_attempts(user_id);
CREATE INDEX idx_assessment_attempts_assessment_id ON assessment_attempts(assessment_id);
CREATE INDEX idx_assessment_attempts_lesson_id ON assessment_attempts(lesson_id);

-- User assessment answers
CREATE TABLE assessment_answers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    attempt_id UUID NOT NULL REFERENCES assessment_attempts(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES assessment_questions(id) ON DELETE CASCADE,
    answer_text TEXT,
    selected_option_id UUID REFERENCES assessment_question_options(id) ON DELETE SET NULL,
    is_correct BOOLEAN,
    points_earned INTEGER,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_assessment_answers_attempt_id ON assessment_answers(attempt_id);
CREATE INDEX idx_assessment_answers_question_id ON assessment_answers(question_id);

-- ============================================================================
-- DISCUSSION & COMMENTS SYSTEM
-- ============================================================================

-- Discussion forums per course/lesson
CREATE TABLE discussions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    lesson_id UUID REFERENCES lessons(id) ON DELETE CASCADE,
    title_en VARCHAR(500) NOT NULL,
    title_ar VARCHAR(500) NOT NULL,
    description_en TEXT,
    description_ar TEXT,
    discussion_type VARCHAR(50) DEFAULT 'general', -- general, lesson_discussion, assignment_submission
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
    is_pinned BOOLEAN DEFAULT FALSE,
    is_locked BOOLEAN DEFAULT FALSE,
    total_posts INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_discussions_course_id ON discussions(course_id);
CREATE INDEX idx_discussions_lesson_id ON discussions(lesson_id);
CREATE INDEX idx_discussions_created_by ON discussions(created_by);
CREATE INDEX idx_discussions_is_pinned ON discussions(is_pinned);
CREATE INDEX idx_discussions_created_at ON discussions(created_at);

-- Discussion posts/comments
CREATE TABLE discussion_posts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    discussion_id UUID NOT NULL REFERENCES discussions(id) ON DELETE CASCADE,
    parent_post_id UUID REFERENCES discussion_posts(id) ON DELETE CASCADE, -- For nested replies
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
    content_en TEXT NOT NULL,
    content_ar TEXT,
    upvote_count INTEGER DEFAULT 0,
    downvote_count INTEGER DEFAULT 0,
    marked_as_answer BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_discussion_posts_discussion_id ON discussion_posts(discussion_id);
CREATE INDEX idx_discussion_posts_parent_post_id ON discussion_posts(parent_post_id);
CREATE INDEX idx_discussion_posts_user_id ON discussion_posts(user_id);
CREATE INDEX idx_discussion_posts_marked_as_answer ON discussion_posts(marked_as_answer);
CREATE INDEX idx_discussion_posts_created_at ON discussion_posts(created_at);

-- Post votes
CREATE TABLE discussion_post_votes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    post_id UUID NOT NULL REFERENCES discussion_posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    vote_type VARCHAR(10), -- upvote, downvote
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    CONSTRAINT unique_vote UNIQUE (post_id, user_id),
    CONSTRAINT check_vote_type CHECK (vote_type IN ('upvote', 'downvote'))
);

CREATE INDEX idx_discussion_post_votes_post_id ON discussion_post_votes(post_id);
CREATE INDEX idx_discussion_post_votes_user_id ON discussion_post_votes(user_id);

-- ============================================================================
-- MESSAGING SYSTEM
-- ============================================================================

CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject VARCHAR(500),
    message_text TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_by_sender BOOLEAN DEFAULT FALSE,
    deleted_by_recipient BOOLEAN DEFAULT FALSE,
    
    CONSTRAINT check_sender_recipient CHECK (sender_id != recipient_id)
);

CREATE INDEX idx_messages_sender_id ON messages(sender_id);
CREATE INDEX idx_messages_recipient_id ON messages(recipient_id);
CREATE INDEX idx_messages_is_read ON messages(is_read);
CREATE INDEX idx_messages_created_at ON messages(created_at);

-- ============================================================================
-- NOTIFICATIONS SYSTEM
-- ============================================================================

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type notification_type_enum NOT NULL,
    title_en VARCHAR(500) NOT NULL,
    title_ar VARCHAR(500) NOT NULL,
    message_en TEXT NOT NULL,
    message_ar TEXT,
    related_course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
    related_lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
    related_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action_url VARCHAR(2048),
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP WITH TIME ZONE,
    is_sent BOOLEAN DEFAULT FALSE,
    sent_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    CONSTRAINT check_sender_user CHECK (related_user_id != user_id OR related_user_id IS NULL)
);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_notifications_is_sent ON notifications(is_sent);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);
CREATE INDEX idx_notifications_related_course_id ON notifications(related_course_id);

-- ============================================================================
-- CERTIFICATES & ACHIEVEMENTS
-- ============================================================================

CREATE TABLE certificates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    certificate_code VARCHAR(100) UNIQUE NOT NULL,
    title_en VARCHAR(500) NOT NULL,
    title_ar VARCHAR(500) NOT NULL,
    issued_at TIMESTAMP WITH TIME ZONE NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE,
    certificate_url VARCHAR(2048),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    CONSTRAINT unique_user_course_cert UNIQUE (user_id, course_id)
);

CREATE INDEX idx_certificates_user_id ON certificates(user_id);
CREATE INDEX idx_certificates_course_id ON certificates(course_id);
CREATE INDEX idx_certificates_certificate_code ON certificates(certificate_code);
CREATE INDEX idx_certificates_issued_at ON certificates(issued_at);

-- ============================================================================
-- SYSTEM & CONFIGURATION TABLES
-- ============================================================================

-- Settings and configurations
CREATE TABLE settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    setting_key VARCHAR(255) UNIQUE NOT NULL,
    setting_value TEXT,
    value_type VARCHAR(50), -- string, integer, boolean, json
    category VARCHAR(100), -- general, site, email, payment, theme
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_settings_setting_key ON settings(setting_key);
CREATE INDEX idx_settings_category ON settings(category);

-- Theme customization
CREATE TABLE theme_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    theme_name VARCHAR(255) NOT NULL,
    primary_color VARCHAR(7),
    secondary_color VARCHAR(7),
    accent_color VARCHAR(7),
    logo_url VARCHAR(2048),
    favicon_url VARCHAR(2048),
    font_family VARCHAR(255),
    custom_css TEXT,
    custom_js TEXT,
    is_active BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Email templates
CREATE TABLE email_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_key VARCHAR(255) UNIQUE NOT NULL,
    subject_en VARCHAR(500) NOT NULL,
    subject_ar VARCHAR(500),
    body_html_en TEXT NOT NULL,
    body_html_ar TEXT,
    variables JSONB DEFAULT '{}'::jsonb, -- List of available template variables
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_email_templates_template_key ON email_templates(template_key);

-- ============================================================================
-- AUDIT & LOGGING
-- ============================================================================

-- Audit log for all critical actions
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(255) NOT NULL,
    entity_type VARCHAR(100), -- users, courses, lessons, content, etc.
    entity_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_entity_type ON audit_logs(entity_type);
CREATE INDEX idx_audit_logs_entity_id ON audit_logs(entity_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);

-- Activity logs
CREATE TABLE activity_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    activity_type VARCHAR(100), -- login, content_view, lesson_start, purchase, etc.
    entity_type VARCHAR(100), -- courses, lessons, content, etc.
    entity_id UUID,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_activity_logs_user_id ON activity_logs(user_id);
CREATE INDEX idx_activity_logs_activity_type ON activity_logs(activity_type);
CREATE INDEX idx_activity_logs_entity_type ON activity_logs(entity_type);
CREATE INDEX idx_activity_logs_created_at ON activity_logs(created_at);

-- ============================================================================
-- TRIGGERS FOR AUTOMATIC TIMESTAMP UPDATES & AUDIT TRAILS
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply update trigger to all tables with updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cms_content_updated_at BEFORE UPDATE ON cms_content
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_courses_updated_at BEFORE UPDATE ON courses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_modules_updated_at BEFORE UPDATE ON modules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_lessons_updated_at BEFORE UPDATE ON lessons
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_enrollments_updated_at BEFORE UPDATE ON enrollments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_lesson_progress_updated_at BEFORE UPDATE ON lesson_progress
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pricing_plans_updated_at BEFORE UPDATE ON pricing_plans
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_transactions_updated_at BEFORE UPDATE ON transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON subscriptions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_media_updated_at BEFORE UPDATE ON media
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_settings_updated_at BEFORE UPDATE ON settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_email_templates_updated_at BEFORE UPDATE ON email_templates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tags_updated_at BEFORE UPDATE ON tags
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_content_categories_updated_at BEFORE UPDATE ON content_categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_lesson_resources_updated_at BEFORE UPDATE ON lesson_resources
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_assessments_updated_at BEFORE UPDATE ON assessments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_assessment_questions_updated_at BEFORE UPDATE ON assessment_questions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- MATERIALIZED VIEWS FOR PERFORMANCE OPTIMIZATION
-- ============================================================================

-- User enrollment statistics
CREATE MATERIALIZED VIEW user_enrollment_stats AS
SELECT
    u.id,
    u.username,
    COUNT(DISTINCT e.course_id) as total_enrolled_courses,
    COUNT(DISTINCT CASE WHEN e.status = 'completed' THEN e.course_id END) as completed_courses,
    AVG(CAST(e.progress_percentage AS DECIMAL)) as avg_progress,
    MAX(e.updated_at) as last_activity
FROM users u
LEFT JOIN enrollments e ON u.id = e.user_id
GROUP BY u.id, u.username;

-- Course statistics
CREATE MATERIALIZED VIEW course_statistics AS
SELECT
    c.id,
    c.title_en,
    c.title_ar,
    COUNT(DISTINCT e.user_id) as total_enrollments,
    COUNT(DISTINCT CASE WHEN e.status = 'completed' THEN e.user_id END) as completions,
    ROUND(100.0 * COUNT(DISTINCT CASE WHEN e.status = 'completed' THEN e.user_id END) / 
        NULLIF(COUNT(DISTINCT e.user_id), 0), 2) as completion_rate,
    COUNT(DISTINCT l.id) as total_lessons,
    ROUND(AVG(lp.score), 2) as avg_score
FROM courses c
LEFT JOIN enrollments e ON c.id = e.course_id
LEFT JOIN lessons l ON c.id = l.course_id
LEFT JOIN lesson_progress lp ON l.id = lp.lesson_id
GROUP BY c.id, c.title_en, c.title_ar;

-- Instructor workload
CREATE MATERIALIZED VIEW instructor_workload AS
SELECT
    u.id,
    u.first_name,
    u.last_name,
    COUNT(DISTINCT ci.course_id) as courses_teaching,
    COUNT(DISTINCT e.user_id) as total_students,
    COUNT(DISTINCT dp.id) as forum_posts
FROM users u
LEFT JOIN course_instructors ci ON u.id = ci.instructor_id
LEFT JOIN enrollments e ON ci.course_id = e.course_id
LEFT JOIN courses c ON ci.course_id = c.id
LEFT JOIN discussions d ON c.id = d.course_id
LEFT JOIN discussion_posts dp ON d.id = dp.discussion_id AND dp.user_id = u.id
WHERE u.role IN ('instructor', 'admin')
GROUP BY u.id, u.first_name, u.last_name;

-- Content performance
CREATE MATERIALIZED VIEW content_performance AS
SELECT
    cc.id,
    cc.type,
    cc.title_en,
    cc.title_ar,
    cc.status,
    cc.view_count,
    COUNT(DISTINCT cct.tag_id) as tag_count,
    cc.published_at,
    cc.created_at
FROM cms_content cc
LEFT JOIN cms_content_tags cct ON cc.id = cct.content_id
WHERE cc.deleted_at IS NULL
GROUP BY cc.id, cc.type, cc.title_en, cc.title_ar, cc.status, cc.view_count, cc.published_at, cc.created_at;

-- ============================================================================
-- MATERIALIZED VIEW INDEXES FOR OPTIMAL PERFORMANCE
-- ============================================================================

CREATE INDEX idx_mat_view_user_stats_id ON user_enrollment_stats(id);
CREATE INDEX idx_mat_view_course_stats_id ON course_statistics(id);
CREATE INDEX idx_mat_view_instructor_workload_id ON instructor_workload(id);
CREATE INDEX idx_mat_view_content_perf_id ON content_performance(id);

-- ============================================================================
-- COMPOSITE INDEXES FOR COMMON QUERIES
-- ============================================================================

-- Frequently used query combinations
CREATE INDEX idx_enrollments_user_course_status ON enrollments(user_id, course_id, status);
CREATE INDEX idx_lesson_progress_user_course_status ON lesson_progress(user_id, course_id, status);
CREATE INDEX idx_cms_content_type_status_visibility ON cms_content(type, status, visibility) 
    WHERE deleted_at IS NULL;
CREATE INDEX idx_courses_category_status ON courses(category_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_lessons_module_course_order ON lessons(module_id, course_id, order_index);
CREATE INDEX idx_discussions_course_pinned_created ON discussions(course_id, is_pinned, created_at);
CREATE INDEX idx_assessment_attempts_user_assessment ON assessment_attempts(user_id, assessment_id);

-- ============================================================================
-- CONSTRAINTS & FOREIGN KEY INTEGRITY
-- ============================================================================

-- Ensure cascade delete behavior is consistent
-- Most deletions cascade from parent to child tables
-- Critical relationships use RESTRICT to prevent accidental deletions

ALTER TABLE courses
ADD CONSTRAINT check_instructor_is_instructor 
CHECK (EXISTS(SELECT 1 FROM users WHERE id = primary_instructor_id AND role IN ('instructor', 'admin')));

ALTER TABLE enrollments
ADD CONSTRAINT check_enrollment_dates CHECK (enrolled_at <= NOW());

-- ============================================================================
-- INITIAL DATA SETUP (OPTIONAL)
-- ============================================================================

-- Insert default roles and permissions (if not already inserted)
INSERT INTO permissions (name, slug, description, category) VALUES
    -- CMS Permissions
    ('Create CMS Content', 'create_cms_content', 'Ability to create CMS pages and posts', 'cms'),
    ('Edit CMS Content', 'edit_cms_content', 'Ability to edit CMS content', 'cms'),
    ('Publish CMS Content', 'publish_cms_content', 'Ability to publish CMS content', 'cms'),
    ('Delete CMS Content', 'delete_cms_content', 'Ability to delete CMS content', 'cms'),
    ('Upload Media', 'upload_media', 'Ability to upload media files', 'cms'),
    -- LMS Permissions
    ('Create Course', 'create_course', 'Ability to create courses', 'lms'),
    ('Edit Course', 'edit_course', 'Ability to edit courses', 'lms'),
    ('Publish Course', 'publish_course', 'Ability to publish courses', 'lms'),
    ('Delete Course', 'delete_course', 'Ability to delete courses', 'lms'),
    ('Manage Enrollments', 'manage_enrollments', 'Ability to manage course enrollments', 'lms'),
    ('Manage Assessments', 'manage_assessments', 'Ability to create and manage assessments', 'lms'),
    ('Grade Assignments', 'grade_assignments', 'Ability to grade student assignments', 'lms'),
    -- User Management
    ('Create User', 'create_user', 'Ability to create users', 'user_management'),
    ('Edit User', 'edit_user', 'Ability to edit users', 'user_management'),
    ('Delete User', 'delete_user', 'Ability to delete users', 'user_management'),
    ('Manage Roles', 'manage_roles', 'Ability to manage user roles', 'user_management'),
    -- Admin
    ('View Analytics', 'view_analytics', 'Ability to view system analytics', 'admin'),
    ('Manage Settings', 'manage_settings', 'Ability to manage system settings', 'admin'),
    ('View Audit Logs', 'view_audit_logs', 'Ability to view audit logs', 'admin')
ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- DOCUMENTATION & NOTES
-- ============================================================================

/*
DATABASE SCHEMA SUMMARY
=======================

CORE DESIGN PRINCIPLES:
1. Fully normalized with denormalization where necessary for performance
2. UTF-8 multilingual support for English and Arabic content
3. Soft delete support through deleted_at fields
4. Comprehensive audit trails with versioning
5. JSONB metadata columns for flexible data storage
6. Proper foreign key constraints and referential integrity
7. Optimized indexes for common query patterns

TABLE ORGANIZATION:
- Users & Authentication (users, user_sessions)
- RBAC (roles, permissions, role_permissions)
- CMS (cms_content, content_categories, content_versions, tags, media, media_relations)
- LMS Core (courses, modules, lessons, course_instructors)
- LMS Learning (enrollments, lesson_progress, lesson_resources)
- Assessments (assessments, assessment_questions, assessment_question_options, assessment_attempts, assessment_answers)
- Payments (pricing_plans, coupon_codes, transactions, subscriptions)
- Discussion (discussions, discussion_posts, discussion_post_votes)
- Communication (messages, notifications)
- Certificates (certificates)
- System (settings, theme_settings, email_templates)
- Logging (audit_logs, activity_logs)
- Performance Views (materialized views for analytics)

MULTILINGUAL SUPPORT:
- All content tables have _en and _ar suffixes for English and Arabic
- UTF-8 character set ensures proper Arabic character storage and display
- Separate title_en/title_ar for SEO optimization

SCALABILITY FEATURES:
- UUID primary keys for distributed systems
- Efficient indexing strategy for large datasets
- Materialized views for complex aggregations
- Partitioning ready (partition by date for large tables if needed)
- JSONB columns for flexible, future-proof metadata storage

PERFORMANCE OPTIMIZATION:
- Strategic indexes on foreign keys and frequently filtered columns
- Composite indexes for common query combinations
- Full-text search indexes for Arabic and English content
- Materialized views for analytics and reporting
- Denormalized current_enrollment_count for quick course statistics
- Index on deleted_at WHERE deleted_at IS NULL for soft deletes

AUDITING & COMPLIANCE:
- All tables have created_at, updated_at timestamps
- Soft delete support with deleted_at fields
- Content versioning for rollback capability
- Audit logs for compliance and analytics
- Activity logs for user tracking

FUTURE-PROOF FEATURES:
- JSONB metadata columns for storing evolving data structures
- Generic discussion system adaptable to any entity
- Flexible notification system with type enumeration
- Extensible assessment framework
- Payment method agnostic transaction system
- Theme customization without database changes

INDEXES CREATED:
- Primary key indexes (automatic)
- Foreign key indexes (automatic)
- Status and visibility filters (where useful)
- Date range queries (created_at, published_at, completed_at)
- Full-text search (English content, Arabic trigram)
- Composite indexes for common WHERE/JOIN combinations
- Soft delete filters (WHERE deleted_at IS NULL)
- User activity tracking indexes

MATERIALIZED VIEWS:
1. user_enrollment_stats - User progress and engagement
2. course_statistics - Course performance metrics
3. instructor_workload - Instructor activity metrics
4. content_performance - CMS content analytics

RECOMMENDED REFRESH SCHEDULE FOR MATERIALIZED VIEWS:
- user_enrollment_stats: Every 1 hour
- course_statistics: Every 1 hour
- instructor_workload: Every 6 hours
- content_performance: Every 12 hours

FURTHER OPTIMIZATION OPPORTUNITIES:
1. Table partitioning by date for tables with high volume:
   - lesson_progress (by month)
   - activity_logs (by month)
   - audit_logs (by month)
   - assessment_attempts (by month)

2. Column compression for JSONB columns in large tables

3. Custom full-text search configurations for Arabic language

4. Read replicas for analytics queries

5. Connection pooling (Neon provides this)

NEON-SPECIFIC OPTIMIZATIONS:
- UUID generation uses uuid-ossp extension
- Connection pooling already handled by Neon
- Automatic backups enabled in Neon
- Replication ready with WAL configuration
*/

-- ============================================================================
-- REFRESH MATERIALIZED VIEWS (Run periodically via cron job)
-- ============================================================================

-- REFRESH MATERIALIZED VIEW CONCURRENTLY user_enrollment_stats;
-- REFRESH MATERIALIZED VIEW CONCURRENTLY course_statistics;
-- REFRESH MATERIALIZED VIEW CONCURRENTLY instructor_workload;
-- REFRESH MATERIALIZED VIEW CONCURRENTLY content_performance;

-- ============================================================================
-- END OF SCHEMA
-- ============================================================================
