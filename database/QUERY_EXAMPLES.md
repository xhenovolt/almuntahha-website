# Al-Muntahha Database: Common Query Examples

## Overview

This document provides ready-to-use SQL queries for the most common operations in the Al-Muntahha platform.

---

## Table of Contents

1. [User Management](#user-management)
2. [CMS Content Operations](#cms-content-operations)
3. [Course Management](#course-management)
4. [Enrollment & Progress](#enrollment--progress)
5. [Assessment & Grading](#assessment--grading)
6. [Payment & Transactions](#payment--transactions)
7. [Analytics & Reporting](#analytics--reporting)
8. [Discussion Forums](#discussion-forums)
9. [Search Queries](#search-queries)
10. [Maintenance Queries](#maintenance-queries)

---

## User Management

### Create New User

```sql
INSERT INTO users (
    username, email, password_hash, first_name, last_name,
    role, preferred_language, created_at, updated_at
) VALUES (
    'john_doe', 'john@example.com', '$2b$10$hashed_password',
    'John', 'Doe', 'learner', 'en', NOW(), NOW()
)
RETURNING id, username, email;
```

### Get User by Email

```sql
SELECT * FROM users 
WHERE email = 'john@example.com' AND deleted_at IS NULL;
```

### Get User Profile with Statistics

```sql
SELECT 
    u.id, u.username, u.first_name, u.last_name, u.email,
    COUNT(DISTINCT e.id) as enrolled_courses,
    COUNT(DISTINCT CASE WHEN e.status = 'completed' THEN e.course_id END) as completed_courses,
    MAX(e.updated_at) as last_activity
FROM users u
LEFT JOIN enrollments e ON u.id = e.user_id
WHERE u.id = $1 AND u.deleted_at IS NULL
GROUP BY u.id;
```

### Update User Role

```sql
UPDATE users 
SET role = $1, updated_at = NOW()
WHERE id = $2 AND deleted_at IS NULL
RETURNING id, username, role;
```

### Get All Users by Role

```sql
SELECT id, username, email, first_name, last_name, role
FROM users 
WHERE role = $1 AND status = 'active' AND deleted_at IS NULL
ORDER BY created_at DESC;
```

### Soft Delete User

```sql
UPDATE users 
SET deleted_at = NOW(), status = 'deleted'
WHERE id = $1
RETURNING id;
```

### Get User's Devices/Sessions

```sql
SELECT id, ip_address, user_agent, created_at, expires_at
FROM user_sessions
WHERE user_id = $1 AND revoked_at IS NULL
ORDER BY created_at DESC;
```

---

## CMS Content Operations

### Create Blog Post

```sql
INSERT INTO cms_content (
    type, slug, title_en, title_ar, excerpt_en, excerpt_ar,
    content_en, content_ar, author_id, category_id, status,
    visibility, seo_title_en, seo_keywords_en,
    created_at, updated_at
) VALUES (
    'blog', 'my-first-post', 
    'My First Blog Post', 'أول منشور بلوج',
    'This is an excerpt', 'هذا مقتطف',
    '<p>Full content here</p>', '<p>المحتوى الكامل هنا</p>',
    $1, $2, 'draft', 'public',
    'My First Blog Post', 'blog, learning',
    NOW(), NOW()
)
RETURNING id, slug;
```

### Publish Content

```sql
UPDATE cms_content 
SET status = 'published', published_at = NOW(), updated_at = NOW()
WHERE id = $1 AND status = 'draft'
RETURNING id, title_en, published_at;
```

### Get Published Blog Posts

```sql
SELECT 
    id, slug, title_en, title_ar, excerpt_en, excerpt_ar,
    featured_image_url, published_at,
    u.first_name, u.last_name,
    view_count
FROM cms_content
LEFT JOIN users u ON author_id = u.id
WHERE type = 'blog' 
  AND status = 'published' 
  AND visibility = 'public'
  AND deleted_at IS NULL
ORDER BY published_at DESC
LIMIT 10;
```

### Get Single Page by Slug

```sql
SELECT * FROM cms_content
WHERE slug = $1 
  AND type = 'page'
  AND status = 'published'
  AND deleted_at IS NULL;
```

### Update Content View Count

```sql
UPDATE cms_content 
SET view_count = view_count + 1
WHERE id = $1;
```

### Get Content Tags

```sql
SELECT t.id, t.name_en, t.name_ar, t.slug
FROM tags t
INNER JOIN cms_content_tags cct ON t.id = cct.tag_id
WHERE cct.content_id = $1
ORDER BY t.name_en;
```

### Add Tags to Content

```sql
INSERT INTO cms_content_tags (content_id, tag_id)
VALUES ($1, $2)
ON CONFLICT DO NOTHING;
```

### Create Content Version

```sql
INSERT INTO cms_content_versions (
    content_id, version_number, title_en, title_ar,
    content_en, content_ar, changed_by, change_description
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, 'Updated content'
);
```

### Get Content Version History

```sql
SELECT 
    id, version_number, title_en, changed_by, created_at,
    change_description
FROM cms_content_versions
WHERE content_id = $1
ORDER BY version_number DESC;
```

### Upload Media File

```sql
INSERT INTO media (
    name, type, url, cloudinary_public_id, mime_type,
    file_size, width, height, alt_text_en, alt_text_ar,
    uploader_id, created_at, updated_at
) VALUES (
    'course-banner.jpg', 'image', 'https://cloudinary.com/...',
    'almuntahha/course-banner', 'image/jpeg',
    204800, 1920, 1080, 'Course banner image', 'صورة بانر الدورة',
    $1, NOW(), NOW()
)
RETURNING id;
```

### Get Content with Media

```sql
SELECT 
    cc.id, cc.title_en, cc.featured_image_url,
    m.id as media_id, m.url, m.type,
    m.alt_text_en, m.alt_text_ar
FROM cms_content cc
LEFT JOIN media_relations mr ON cc.id = mr.content_id
LEFT JOIN media m ON mr.media_id = m.id
WHERE cc.id = $1 AND cc.deleted_at IS NULL;
```

---

## Course Management

### Create Course

```sql
INSERT INTO courses (
    slug, title_en, title_ar, description_en, description_ar,
    primary_instructor_id, status, difficulty_level,
    category_id, language, is_paid, created_at, updated_at
) VALUES (
    'arabic-learning-101', 'Arabic Learning 101', 'تعليم اللغة العربية 101',
    'Learn Arabic basics', 'تعلم أساسيات اللغة العربية',
    $1, 'draft', 'beginner', $2, 'multilingual', FALSE,
    NOW(), NOW()
)
RETURNING id, slug;
```

### Publish Course

```sql
UPDATE courses 
SET status = 'published', published_at = NOW(), updated_at = NOW()
WHERE id = $1
RETURNING id, title_en, published_at;
```

### Get Published Courses

```sql
SELECT 
    c.id, c.slug, c.title_en, c.title_ar, c.description_en,
    c.featured_image_url, c.difficulty_level,
    u.first_name || ' ' || u.last_name as instructor_name,
    COUNT(DISTINCT e.user_id) as enrollment_count,
    COALESCE(ROUND(100.0 * COUNT(DISTINCT CASE WHEN e.status = 'completed' 
        THEN e.user_id END) / NULLIF(COUNT(DISTINCT e.user_id), 0), 2), 0) as completion_rate
FROM courses c
LEFT JOIN users u ON c.primary_instructor_id = u.id
LEFT JOIN enrollments e ON c.id = e.course_id
WHERE c.status = 'published' AND c.deleted_at IS NULL
GROUP BY c.id, u.id
ORDER BY c.published_at DESC;
```

### Get Course Details with Structure

```sql
SELECT 
    c.id, c.title_en, c.title_ar, c.description_en,
    c.estimated_hours, c.difficulty_level,
    m.id as module_id, m.title_en as module_title, m.order_index as module_order,
    l.id as lesson_id, l.title_en as lesson_title, l.lesson_type, l.order_index as lesson_order
FROM courses c
LEFT JOIN modules m ON c.id = m.course_id AND m.status = 'published'
LEFT JOIN lessons l ON m.id = l.module_id AND l.deleted_at IS NULL
WHERE c.id = $1 AND c.deleted_at IS NULL
ORDER BY m.order_index, l.order_index;
```

### Add Course Instructor

```sql
INSERT INTO course_instructors (course_id, instructor_id, role, order_index)
VALUES ($1, $2, 'instructor', 1)
ON CONFLICT DO NOTHING;
```

### Get Course Instructors

```sql
SELECT 
    u.id, u.first_name, u.last_name, u.email, u.avatar_url,
    ci.role, ci.order_index
FROM course_instructors ci
INNER JOIN users u ON ci.instructor_id = u.id
WHERE ci.course_id = $1
ORDER BY ci.order_index;
```

### Create Course Module

```sql
INSERT INTO modules (
    course_id, title_en, title_ar, description_en,
    order_index, status, created_at, updated_at
) VALUES (
    $1, 'Module 1: Introduction', 'الوحدة 1: مقدمة',
    'Introduction to the course', 1, 'published', NOW(), NOW()
)
RETURNING id;
```

### Create Lesson

```sql
INSERT INTO lessons (
    module_id, course_id, title_en, title_ar,
    description_en, content_en, lesson_type, duration_minutes,
    order_index, status, created_at, updated_at
) VALUES (
    $1, $2, 'Lesson 1: Getting Started', 'الدرس 1: البدء',
    'Learn the basics', '<p>Content here</p>',
    'video', 30, 1, 'published', NOW(), NOW()
)
RETURNING id;
```

### Add Lesson Resource

```sql
INSERT INTO lesson_resources (
    lesson_id, media_id, title_en, title_ar, resource_type,
    url, order_index, created_at, updated_at
) VALUES (
    $1, $2, 'Lesson Video', 'فيديو الدرس',
    'video', 'https://cloudinary.com/video.mp4', 1, NOW(), NOW()
)
RETURNING id;
```

### Update Course Statistics

```sql
UPDATE courses
SET 
    current_enrollment_count = (
        SELECT COUNT(*) FROM enrollments WHERE course_id = $1
    ),
    rating = (
        SELECT AVG(CAST(score AS DECIMAL)) FROM lesson_progress 
        WHERE course_id = $1 AND score IS NOT NULL
    ),
    total_ratings = (
        SELECT COUNT(DISTINCT user_id) FROM lesson_progress 
        WHERE course_id = $1 AND score IS NOT NULL
    ),
    updated_at = NOW()
WHERE id = $1;
```

---

## Enrollment & Progress

### Enroll User in Course

```sql
INSERT INTO enrollments (
    user_id, course_id, pricing_plan_id,
    status, enrolled_at, created_at, updated_at
) VALUES (
    $1, $2, $3, 'enrolled', NOW(), NOW(), NOW()
)
ON CONFLICT (user_id, course_id) DO UPDATE
SET status = 'enrolled', updated_at = NOW()
RETURNING id, status;
```

### Get User's Enrollments

```sql
SELECT 
    c.id, c.slug, c.title_en, c.title_ar,
    e.status, e.progress_percentage, e.enrolled_at,
    CASE WHEN e.status = 'completed' THEN e.completed_at ELSE NULL END as completed_at
FROM enrollments e
INNER JOIN courses c ON e.course_id = c.id
WHERE e.user_id = $1 AND c.deleted_at IS NULL
ORDER BY e.enrolled_at DESC;
```

### Track Lesson Completion

```sql
INSERT INTO lesson_progress (
    user_id, lesson_id, course_id, enrollment_id,
    status, started_at, created_at, updated_at
) VALUES (
    $1, $2, $3, $4, 'in_progress', NOW(), NOW(), NOW()
)
ON CONFLICT (user_id, lesson_id) DO UPDATE
SET status = 'in_progress', updated_at = NOW()
RETURNING id;
```

### Mark Lesson Completed

```sql
UPDATE lesson_progress
SET status = 'completed', completed_at = NOW(), updated_at = NOW()
WHERE user_id = $1 AND lesson_id = $2
RETURNING status, completed_at;
```

### Get Lesson Completion Status

```sql
SELECT 
    l.id, l.title_en, l.order_index,
    COALESCE(lp.status, 'not_started') as progress_status,
    lp.started_at, lp.completed_at, lp.score
FROM lessons l
LEFT JOIN lesson_progress lp ON l.id = lp.lesson_id AND lp.user_id = $1
WHERE l.module_id = $2 AND l.deleted_at IS NULL
ORDER BY l.order_index;
```

### Calculate Course Progress

```sql
SELECT 
    c.id, c.title_en,
    COUNT(DISTINCT l.id) as total_lessons,
    COUNT(DISTINCT CASE WHEN lp.status = 'completed' THEN l.id END) as completed_lessons,
    ROUND(100.0 * COUNT(DISTINCT CASE WHEN lp.status = 'completed' THEN l.id END) / 
        NULLIF(COUNT(DISTINCT l.id), 0), 2) as progress_percentage
FROM courses c
INNER JOIN modules m ON c.id = m.course_id
INNER JOIN lessons l ON m.id = l.module_id
LEFT JOIN lesson_progress lp ON l.id = lp.lesson_id AND lp.user_id = $1
WHERE c.id = $2 AND c.deleted_at IS NULL
GROUP BY c.id, c.title_en;
```

### Update Enrollment Progress

```sql
UPDATE enrollments e
SET 
    progress_percentage = (
        SELECT ROUND(100.0 * COUNT(DISTINCT CASE WHEN lp.status = 'completed' THEN l.id END) /
            NULLIF(COUNT(DISTINCT l.id), 0), 0)
        FROM lessons l
        LEFT JOIN lesson_progress lp ON l.id = lp.lesson_id AND lp.user_id = e.user_id
        WHERE l.course_id = e.course_id
    ),
    updated_at = NOW()
WHERE user_id = $1 AND course_id = $2
RETURNING progress_percentage;
```

### Complete Enrollment

```sql
UPDATE enrollments
SET status = 'completed', completed_at = NOW(), updated_at = NOW()
WHERE user_id = $1 AND course_id = $2 AND progress_percentage >= 80
RETURNING status, completed_at;
```

### Get User's Learning Dashboard

```sql
SELECT 
    c.id, c.slug, c.title_en, c.title_ar, c.featured_image_url,
    e.status, e.progress_percentage,
    COUNT(DISTINCT l.id) as total_lessons,
    COUNT(DISTINCT CASE WHEN lp.status = 'completed' THEN l.id END) as completed_lessons,
    e.updated_at as last_activity
FROM enrollments e
INNER JOIN courses c ON e.course_id = c.id
LEFT JOIN lessons l ON c.id = l.course_id AND l.deleted_at IS NULL
LEFT JOIN lesson_progress lp ON l.id = lp.lesson_id AND lp.user_id = e.user_id
WHERE e.user_id = $1 AND e.status != 'dropped'
GROUP BY c.id, e.id
ORDER BY e.updated_at DESC;
```

---

## Assessment & Grading

### Create Assessment (Quiz)

```sql
INSERT INTO assessments (
    lesson_id, course_id, title_en, title_ar,
    assessment_type, total_points, passing_score,
    duration_minutes, max_attempts, created_at, updated_at
) VALUES (
    $1, $2, 'Unit 1 Quiz', 'اختبار الوحدة 1',
    'quiz', 100, 70, 30, 3, NOW(), NOW()
)
RETURNING id;
```

### Add Assessment Question

```sql
INSERT INTO assessment_questions (
    assessment_id, question_type, question_text_en, question_text_ar,
    points, order_index, explanation_en, explanation_ar,
    created_at, updated_at
) VALUES (
    $1, 'multiple_choice',
    'What is the capital of France?', 'ما هي عاصمة فرنسا؟',
    1, 1, 'Paris is the capital.', 'باريس هي العاصمة',
    NOW(), NOW()
)
RETURNING id;
```

### Add Question Options

```sql
INSERT INTO assessment_question_options (
    question_id, option_text_en, option_text_ar, is_correct, order_index
) VALUES
    ($1, 'Paris', 'باريس', TRUE, 1),
    ($1, 'London', 'لندن', FALSE, 2),
    ($1, 'Berlin', 'برلين', FALSE, 3);
```

### Start Assessment Attempt

```sql
INSERT INTO assessment_attempts (
    user_id, assessment_id, lesson_id, attempt_number,
    started_at, created_at
) VALUES (
    $1, $2, $3,
    (SELECT COALESCE(MAX(attempt_number), 0) + 1 FROM assessment_attempts 
     WHERE user_id = $1 AND assessment_id = $2),
    NOW(), NOW()
)
RETURNING id, attempt_number;
```

### Submit Assessment Answers

```sql
INSERT INTO assessment_answers (
    attempt_id, question_id, selected_option_id, is_correct, points_earned,
    created_at
) VALUES (
    $1, $2, $3,
    (SELECT is_correct FROM assessment_question_options WHERE id = $3),
    CASE WHEN (SELECT is_correct FROM assessment_question_options WHERE id = $3) 
         THEN (SELECT points FROM assessment_questions WHERE id = $2) ELSE 0 END,
    NOW()
)
RETURNING is_correct, points_earned;
```

### Complete Assessment Attempt

```sql
UPDATE assessment_attempts
SET 
    submitted_at = NOW(),
    score = (SELECT COALESCE(SUM(points_earned), 0) FROM assessment_answers WHERE attempt_id = $1),
    passed = (SELECT COALESCE(SUM(points_earned), 0) FROM assessment_answers WHERE attempt_id = $1) 
        >= (SELECT passing_score FROM assessments WHERE id = assessment_id)
WHERE id = $1
RETURNING score, passed;
```

### Get Assessment Results

```sql
SELECT 
    a.id, a.title_en, a.total_points, a.passing_score,
    aa.attempt_number, aa.score, aa.passed, aa.submitted_at,
    ROUND(100.0 * aa.score / a.total_points, 2) as percentage
FROM assessment_attempts aa
INNER JOIN assessments a ON aa.assessment_id = a.id
WHERE aa.user_id = $1 AND aa.assessment_id = $2
ORDER BY aa.attempt_number DESC;
```

### Get Detailed Assessment Report

```sql
SELECT 
    aq.question_text_en, aq.question_text_ar,
    aq.points, aqo.option_text_en as selected_answer,
    aa.is_correct, aa.points_earned
FROM assessment_answers aa
INNER JOIN assessment_questions aq ON aa.question_id = aq.id
LEFT JOIN assessment_question_options aqo ON aa.selected_option_id = aqo.id
WHERE aa.attempt_id = $1
ORDER BY aq.order_index;
```

---

## Payment & Transactions

### Create Pricing Plan

```sql
INSERT INTO pricing_plans (
    course_id, name_en, name_ar, type, price,
    currency, billing_cycle, trial_days, is_active,
    created_at, updated_at
) VALUES (
    $1, 'Monthly Subscription', 'الاشتراك الشهري',
    'monthly', 29.99, 'USD', 'monthly', 7, TRUE,
    NOW(), NOW()
)
RETURNING id;
```

### Get Course Pricing Plans

```sql
SELECT 
    id, name_en, name_ar, type, price, currency,
    billing_cycle, trial_days, discount_percentage,
    max_enrollments, current_enrollments,
    is_active
FROM pricing_plans
WHERE course_id = $1 AND is_active = TRUE
ORDER BY price;
```

### Create Transaction

```sql
INSERT INTO transactions (
    user_id, pricing_plan_id, course_id, amount, currency,
    discount_amount, final_amount, payment_method, status,
    transaction_reference, created_at, updated_at
) VALUES (
    $1, $2, $3, 29.99, 'USD',
    0.00, 29.99, 'stripe', 'pending',
    'stripe_pi_123abc', NOW(), NOW()
)
RETURNING id, final_amount;
```

### Update Transaction Status

```sql
UPDATE transactions
SET 
    status = $1,
    completed_at = CASE WHEN $1 = 'completed' THEN NOW() ELSE NULL END,
    updated_at = NOW()
WHERE id = $2
RETURNING status, completed_at;
```

### Get Transaction History

```sql
SELECT 
    t.id, t.transaction_reference, t.amount, t.final_amount,
    t.currency, t.payment_method, t.status, t.created_at,
    c.title_en, c.title_ar
FROM transactions t
INNER JOIN courses c ON t.course_id = c.id
WHERE t.user_id = $1
ORDER BY t.created_at DESC;
```

### Create Subscription

```sql
INSERT INTO subscriptions (
    user_id, pricing_plan_id, course_id,
    status, auto_renew, started_at, current_period_start,
    current_period_end, created_at, updated_at
) VALUES (
    $1, $2, $3, 'active', TRUE, NOW(), NOW(),
    NOW() + INTERVAL '1 month', NOW(), NOW()
)
RETURNING id;
```

### Apply Coupon Code

```sql
SELECT 
    id, discount_type, discount_value,
    CASE WHEN discount_type = 'percentage' THEN discount_value || '%'
         WHEN discount_type = 'fixed_amount' THEN '$' || discount_value
    END as discount_display
FROM coupon_codes
WHERE code = $1 
  AND is_active = TRUE
  AND valid_from <= NOW()
  AND (valid_until IS NULL OR valid_until > NOW())
  AND (max_usage IS NULL OR current_usage < max_usage);
```

### Calculate Final Price with Discount

```sql
SELECT 
    pp.price as base_price,
    CASE 
        WHEN cc.discount_type = 'percentage' 
            THEN (pp.price * cc.discount_value / 100)
        WHEN cc.discount_type = 'fixed_amount' 
            THEN cc.discount_value
        ELSE 0
    END as discount_amount,
    pp.price - CASE 
        WHEN cc.discount_type = 'percentage' 
            THEN (pp.price * cc.discount_value / 100)
        WHEN cc.discount_type = 'fixed_amount' 
            THEN cc.discount_value
        ELSE 0
    END as final_price
FROM pricing_plans pp
LEFT JOIN coupon_codes cc ON cc.id = $1
WHERE pp.id = $2;
```

---

## Analytics & Reporting

### User Enrollment Statistics (From Materialized View)

```sql
SELECT 
    username,
    total_enrolled_courses,
    completed_courses,
    avg_progress,
    last_activity
FROM user_enrollment_stats
WHERE id = $1;
```

### Course Performance Statistics (From Materialized View)

```sql
SELECT 
    title_en, title_ar,
    total_enrollments,
    completions,
    completion_rate,
    total_lessons,
    avg_score
FROM course_statistics
WHERE id = $1;
```

### Get Top Performing Courses

```sql
SELECT 
    title_en, title_ar,
    total_enrollments,
    completion_rate,
    avg_score
FROM course_statistics
ORDER BY completion_rate DESC, total_enrollments DESC
LIMIT 10;
```

### Instructor Workload (From Materialized View)

```sql
SELECT 
    first_name || ' ' || last_name as instructor_name,
    courses_teaching,
    total_students,
    forum_posts
FROM instructor_workload
WHERE id = $1;
```

### Revenue Report

```sql
SELECT 
    DATE_TRUNC('month', t.created_at) as month,
    COUNT(DISTINCT t.id) as transaction_count,
    SUM(t.final_amount) as total_revenue,
    AVG(t.final_amount) as avg_transaction,
    COUNT(DISTINCT t.user_id) as unique_customers
FROM transactions t
WHERE t.status = 'completed'
  AND t.created_at >= NOW() - INTERVAL '12 months'
GROUP BY DATE_TRUNC('month', t.created_at)
ORDER BY month DESC;
```

### Course Revenue Analysis

```sql
SELECT 
    c.title_en,
    COUNT(t.id) as total_sales,
    SUM(t.final_amount) as revenue,
    COUNT(DISTINCT t.user_id) as customers,
    AVG(t.final_amount) as avg_sale_price
FROM transactions t
INNER JOIN courses c ON t.course_id = c.id
WHERE t.status = 'completed'
  AND t.created_at >= NOW() - INTERVAL '30 days'
GROUP BY c.id, c.title_en
ORDER BY revenue DESC;
```

### User Engagement Report

```sql
SELECT 
    u.username,
    COUNT(DISTINCT e.course_id) as enrolled_courses,
    COUNT(DISTINCT lp.lesson_id) as lessons_started,
    COUNT(DISTINCT CASE WHEN lp.status = 'completed' THEN lp.lesson_id END) as lessons_completed,
    MAX(lp.completed_at) as last_lesson_completed,
    COUNT(DISTINCT dp.id) as forum_posts
FROM users u
LEFT JOIN enrollments e ON u.id = e.user_id
LEFT JOIN lesson_progress lp ON u.id = lp.user_id
LEFT JOIN discussion_posts dp ON u.id = dp.user_id
WHERE u.deleted_at IS NULL AND u.role = 'learner'
GROUP BY u.id
HAVING COUNT(DISTINCT e.course_id) > 0
ORDER BY lessons_completed DESC;
```

### Content Performance Report

```sql
SELECT 
    type, title_en, title_ar,
    status, view_count,
    published_at, created_at
FROM content_performance
WHERE created_at >= NOW() - INTERVAL '30 days'
ORDER BY view_count DESC;
```

---

## Discussion Forums

### Create Discussion

```sql
INSERT INTO discussions (
    course_id, lesson_id, title_en, title_ar,
    discussion_type, created_by, created_at, updated_at
) VALUES (
    $1, $2, 'Unit 1 Discussion', 'نقاش الوحدة 1',
    'lesson_discussion', $3, NOW(), NOW()
)
RETURNING id;
```

### Create Forum Post

```sql
INSERT INTO discussion_posts (
    discussion_id, user_id, content_en, content_ar,
    created_at, updated_at
) VALUES (
    $1, $2, 'Great lesson! I have a question...', 'درس رائع! لدي سؤال...',
    NOW(), NOW()
)
RETURNING id;
```

### Reply to Post

```sql
INSERT INTO discussion_posts (
    discussion_id, parent_post_id, user_id,
    content_en, content_ar, created_at, updated_at
) VALUES (
    $1, $2, $3,
    'Here is the answer...', 'إليك الإجابة...',
    NOW(), NOW()
)
RETURNING id;
```

### Get Discussion Thread

```sql
SELECT 
    dp.id, dp.user_id, u.first_name, u.last_name, u.avatar_url,
    dp.content_en, dp.content_ar, dp.created_at,
    dp.upvote_count, dp.downvote_count,
    dp.marked_as_answer,
    COUNT(DISTINCT replies.id) as reply_count
FROM discussion_posts dp
INNER JOIN users u ON dp.user_id = u.id
LEFT JOIN discussion_posts replies ON dp.id = replies.parent_post_id
WHERE dp.discussion_id = $1 AND dp.parent_post_id IS NULL
GROUP BY dp.id, u.id
ORDER BY dp.marked_as_answer DESC, dp.upvote_count DESC, dp.created_at;
```

### Upvote Post

```sql
INSERT INTO discussion_post_votes (post_id, user_id, vote_type)
VALUES ($1, $2, 'upvote')
ON CONFLICT (post_id, user_id) DO UPDATE
SET vote_type = 'upvote'
RETURNING vote_type;

-- Update post vote count
UPDATE discussion_posts
SET upvote_count = (SELECT COUNT(*) FROM discussion_post_votes 
                    WHERE post_id = $1 AND vote_type = 'upvote')
WHERE id = $1;
```

### Mark Answer

```sql
UPDATE discussion_posts
SET marked_as_answer = TRUE
WHERE id = $1
RETURNING marked_as_answer;
```

---

## Search Queries

### Full-Text Search (English)

```sql
SELECT 
    id, type, title_en, title_ar, excerpt_en,
    ts_rank(
        to_tsvector('english', coalesce(title_en, '') || ' ' || 
                              coalesce(excerpt_en, '')),
        plainto_tsquery('english', $1)
    ) as rank
FROM cms_content
WHERE to_tsvector('english', coalesce(title_en, '') || ' ' || 
                           coalesce(excerpt_en, '')) @@ plainto_tsquery('english', $1)
  AND status = 'published'
  AND visibility = 'public'
  AND deleted_at IS NULL
ORDER BY rank DESC
LIMIT 20;
```

### Trigram Search (Arabic)

```sql
SELECT 
    id, type, title_ar, title_en,
    similarity(title_ar, $1) as relevance
FROM cms_content
WHERE (title_ar % $1 OR excerpt_ar % $1)
  AND status = 'published'
  AND visibility = 'public'
  AND deleted_at IS NULL
ORDER BY relevance DESC
LIMIT 20;
```

### Multilingual Search

```sql
SELECT 
    id, type, title_en, title_ar, excerpt_en,
    'english' as language,
    ts_rank(to_tsvector('english', title_en), plainto_tsquery('english', $1)) as rank
FROM cms_content
WHERE to_tsvector('english', title_en) @@ plainto_tsquery('english', $1)
  AND status = 'published' AND visibility = 'public' AND deleted_at IS NULL

UNION ALL

SELECT 
    id, type, title_en, title_ar, excerpt_ar,
    'arabic' as language,
    similarity(title_ar, $1) / 2 as rank
FROM cms_content
WHERE (title_ar % $1 OR excerpt_ar % $1)
  AND status = 'published' AND visibility = 'public' AND deleted_at IS NULL

ORDER BY rank DESC
LIMIT 30;
```

### Search Courses

```sql
SELECT 
    id, slug, title_en, title_ar,
    ts_rank(to_tsvector('english', title_en), plainto_tsquery('english', $1)) as rank
FROM courses
WHERE (to_tsvector('english', title_en) @@ plainto_tsquery('english', $1)
       OR to_tsvector('english', description_en) @@ plainto_tsquery('english', $1))
  AND status = 'published'
  AND deleted_at IS NULL
ORDER BY rank DESC
LIMIT 20;
```

---

## Maintenance Queries

### Database Statistics

```sql
-- Total number of records
SELECT 
    'users' as table_name, COUNT(*) as record_count FROM users
UNION ALL
SELECT 'courses', COUNT(*) FROM courses
UNION ALL
SELECT 'enrollments', COUNT(*) FROM enrollments
UNION ALL
SELECT 'lessons', COUNT(*) FROM lessons
UNION ALL
SELECT 'cms_content', COUNT(*) FROM cms_content
ORDER BY record_count DESC;
```

### Table Sizes

```sql
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

### Analyze Query Performance

```sql
-- Find slow queries
SELECT 
    query,
    mean_time,
    max_time,
    calls,
    total_time
FROM pg_stat_statements
WHERE mean_time > 100
ORDER BY mean_time DESC
LIMIT 10;
```

### Refresh Materialized Views

```sql
REFRESH MATERIALIZED VIEW CONCURRENTLY user_enrollment_stats;
REFRESH MATERIALIZED VIEW CONCURRENTLY course_statistics;
REFRESH MATERIALIZED VIEW CONCURRENTLY instructor_workload;
REFRESH MATERIALIZED VIEW CONCURRENTLY content_performance;
```

### Update Table Statistics

```sql
ANALYZE users;
ANALYZE courses;
ANALYZE enrollments;
ANALYZE lesson_progress;
ANALYZE cms_content;
```

### Reindex Tables

```sql
REINDEX INDEX CONCURRENTLY idx_enrollments_user_course_status;
REINDEX INDEX CONCURRENTLY idx_lesson_progress_user_lesson_course;
REINDEX INDEX CONCURRENTLY idx_cms_content_title_en_fts;
REINDEX INDEX CONCURRENTLY idx_courses_slug;
```

### Data Cleanup - Soft Delete Cleanup (Archive)

```sql
-- Archive deleted records (optional, run monthly)
INSERT INTO audit_logs (user_id, action, entity_type, entity_id, created_at)
SELECT NULL, 'archived', 'cms_content', id, NOW()
FROM cms_content
WHERE deleted_at < NOW() - INTERVAL '90 days'
  AND NOT EXISTS (SELECT 1 FROM cms_content_versions WHERE content_id = cms_content.id);

-- Permanently delete audit logs older than 2 years (optional)
DELETE FROM audit_logs WHERE created_at < NOW() - INTERVAL '2 years';
```

---

## Notes

- All queries use parameterized statements (`$1`, `$2`, etc.) for security
- Replace `$1`, `$2`, etc. with actual values when executing
- Add `LIMIT` clauses to prevent returning too many rows
- Always filter `WHERE deleted_at IS NULL` for soft-deleted records
- Use `EXPLAIN ANALYZE` before optimizing queries
- Monitor slow queries with `pg_stat_statements`

---

**Last Updated**: January 18, 2026  
**PostgreSQL Version**: 14+  
**Schema Version**: 1.0
