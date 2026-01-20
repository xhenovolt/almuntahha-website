# Al-Muntahha PostgreSQL Database: Indexing & Optimization Strategies

## Executive Summary

This document provides comprehensive indexing and optimization strategies for the Al-Muntahha database schema, with focus on performance for:
- Course access with concurrent learners
- CMS content retrieval
- Multilingual search functionality

---

## 1. INDEXING STRATEGY OVERVIEW

### 1.1 Index Types Used

```
1. PRIMARY KEY INDEXES (Automatic)
   - All id columns
   - Provides automatic clustering and uniqueness

2. FOREIGN KEY INDEXES (Automatic)
   - All relationships for JOIN optimization
   - Critical for referential integrity

3. FILTER INDEXES (WHERE clause optimization)
   - deleted_at IS NULL (soft delete support)
   - status = 'published' (common content filters)
   - is_active = true (soft feature toggles)

4. COMPOSITE INDEXES (Multiple column queries)
   - (user_id, course_id, status) for enrollment queries
   - (type, status, visibility) for CMS filtering
   - (course_id, is_pinned, created_at) for forum display

5. EXPRESSION INDEXES (Advanced)
   - to_tsvector() for English full-text search
   - gin_trgm_ops for Arabic trigram search

6. MATERIALIZED VIEWS (Complex aggregations)
   - Pre-computed statistics for dashboard queries
   - Significant performance gains for analytics

7. COVERING INDEXES (Future optimization)
   - Includes all columns needed in SELECT without table access
```

---

## 2. COURSE ACCESS OPTIMIZATION (Concurrent Learners)

### 2.1 Critical Indexes for Course Access

```sql
-- PRIMARY ENROLLMENT QUERIES
-- Most expensive: User enrolling, checking progress, fetching course content

-- 1. Fast course lookup by slug with all related data
CREATE INDEX idx_courses_slug_status_published ON courses(slug, status) 
    WHERE status = 'published';

-- 2. User's enrolled courses - CRITICAL for dashboard
CREATE INDEX idx_enrollments_user_course_status ON enrollments(user_id, course_id, status);

-- 3. Lesson progress for a user in a course - CRITICAL for progress tracking
CREATE INDEX idx_lesson_progress_user_lesson_course ON lesson_progress(user_id, lesson_id, course_id);

-- 4. Course structure (modules and lessons order)
CREATE INDEX idx_lessons_module_course_order ON lessons(module_id, course_id, order_index);

-- 5. Instructor lookup
CREATE INDEX idx_course_instructors_course_instructor ON course_instructors(course_id, instructor_id);

-- 6. Course availability for enrollment
CREATE INDEX idx_courses_published_enrollment_limit ON courses(status) 
    WHERE status = 'published' AND deleted_at IS NULL;
```

### 2.2 Query Patterns & Optimization

```sql
-- PATTERN 1: Get user's courses with progress (Dashboard)
-- EXPLAIN (ANALYZE, BUFFERS) SELECT statement
SELECT 
    c.id, c.title_en, c.title_ar,
    e.progress_percentage, e.status,
    COUNT(DISTINCT l.id) as lesson_count,
    COUNT(DISTINCT lp.id) as completed_lessons
FROM courses c
INNER JOIN enrollments e ON c.id = e.course_id
LEFT JOIN lessons l ON c.id = l.course_id
LEFT JOIN lesson_progress lp ON l.id = lp.lesson_id 
    AND lp.user_id = e.user_id 
    AND lp.status = 'completed'
WHERE e.user_id = $1 AND c.deleted_at IS NULL
GROUP BY c.id, c.title_en, c.title_ar, e.progress_percentage, e.status;

-- OPTIMIZATION: Use materialized view user_enrollment_stats

-- PATTERN 2: Get course modules and lessons (Course Page)
SELECT m.id, m.title_en, m.order_index,
       l.id, l.title_en, l.lesson_type, l.order_index
FROM modules m
LEFT JOIN lessons l ON m.id = l.module_id
WHERE m.course_id = $1 AND m.status = 'published'
ORDER BY m.order_index, l.order_index;

-- OPTIMIZATION: Add covering index
CREATE INDEX idx_lessons_module_order_type ON lessons(module_id, order_index, lesson_type) 
    WHERE deleted_at IS NULL;

-- PATTERN 3: Get lesson with all resources (Lesson View)
SELECT l.*, 
       array_agg(DISTINCT lr.id) as resource_ids,
       array_agg(DISTINCT lp.status) as progress
FROM lessons l
LEFT JOIN lesson_resources lr ON l.id = lr.lesson_id
LEFT JOIN lesson_progress lp ON l.id = lp.lesson_id AND lp.user_id = $1
WHERE l.id = $2 AND l.deleted_at IS NULL
GROUP BY l.id;

-- OPTIMIZATION: Separate queries are faster
-- Query 1: Lesson details (indexed by lesson_id)
-- Query 2: Resources (indexed by lesson_id)
-- Query 3: Progress (indexed by user_id + lesson_id)

-- PATTERN 4: Concurrent access - User progress update
BEGIN;
-- Lock for update to prevent race conditions
UPDATE lesson_progress 
SET status = $1, updated_at = NOW(), score = $2
WHERE user_id = $3 AND lesson_id = $4 AND course_id = $5
FOR UPDATE;
COMMIT;

-- OPTIMIZATION: Index by primary key (automatic)
```

### 2.3 Materialized View for Dashboard Performance

```sql
-- REFRESH STRATEGY FOR CONCURRENT USERS
-- Materialized view provides instant response without aggregating on every request

-- Schedule refresh during low-traffic hours (e.g., 2-4 AM)
-- Or use CONCURRENTLY to avoid blocking reads

REFRESH MATERIALIZED VIEW CONCURRENTLY user_enrollment_stats;
REFRESH MATERIALIZED VIEW CONCURRENTLY course_statistics;

-- Query uses pre-computed data
SELECT * FROM user_enrollment_stats WHERE id = $1;
```

### 2.4 Concurrent Access Performance Tips

```
1. CONNECTION POOLING (Neon provides PgBouncer)
   - Reduces connection overhead
   - Allows handling thousands of concurrent requests

2. READ REPLICAS (Neon scales with branches)
   - Separate analytics queries to read replicas
   - Keep main database for writes

3. PREPARED STATEMENTS
   - Reduces parsing overhead
   - Improves plan caching
   - Prevents SQL injection

4. ROW-LEVEL SECURITY (Optional but recommended)
   - Ensure users can't access other users' data
   - Enforced at database level

5. BATCH OPERATIONS
   - Instead of individual inserts: batch progress updates
   - Use multi-row INSERT syntax

6. CONNECTION TIMEOUTS
   - Set idle_in_transaction_session_timeout
   - Prevent long locks from blocking other queries
```

### 2.5 Concurrent Access Implementation

```sql
-- NEON CONNECTION CONFIGURATION
-- In your application connection string:
postgresql://user:password@host/db?
  application_name=almuntahha_app
  statement_timeout=30000
  idle_in_transaction_session_timeout=60000

-- SET AUTOVACUUM for high-traffic tables
ALTER TABLE lesson_progress SET (
    autovacuum_vacuum_scale_factor = 0.01,
    autovacuum_analyze_scale_factor = 0.005
);

ALTER TABLE enrollments SET (
    autovacuum_vacuum_scale_factor = 0.01,
    autovacuum_analyze_scale_factor = 0.005
);

-- STATS UPDATE FREQUENCY
ALTER TABLE lesson_progress SET (
    n_distinct_inherited = 10000
);
```

---

## 3. CMS CONTENT RETRIEVAL OPTIMIZATION

### 3.1 Critical Indexes for CMS

```sql
-- FILTER BY STATUS AND TYPE
CREATE INDEX idx_cms_content_type_status_visibility ON cms_content(type, status, visibility) 
    WHERE deleted_at IS NULL;

-- PUBLISHED CONTENT LISTING (Most common)
CREATE INDEX idx_cms_published_by_category ON cms_content(category_id, published_at DESC) 
    WHERE status = 'published' AND visibility = 'public' AND deleted_at IS NULL;

-- AUTHOR CONTENT MANAGEMENT
CREATE INDEX idx_cms_author_status ON cms_content(author_id, status, updated_at DESC);

-- SLUG-BASED LOOKUPS (SEO friendly URLs)
CREATE UNIQUE INDEX idx_cms_slug_type_unique ON cms_content(slug, type) 
    WHERE deleted_at IS NULL;

-- ARCHIVE AND SEARCH
CREATE INDEX idx_cms_created_published ON cms_content(created_at DESC, published_at DESC) 
    WHERE deleted_at IS NULL;

-- CATEGORY HIERARCHY
CREATE INDEX idx_content_categories_parent_order ON content_categories(parent_id, order_index);

-- TAGS RELATIONSHIPS
CREATE INDEX idx_cms_content_tags_content_tag ON cms_content_tags(content_id, tag_id);
```

### 3.2 CMS Query Patterns

```sql
-- PATTERN 1: Homepage - Featured content
SELECT * FROM cms_content 
WHERE type = 'page' 
  AND status = 'published' 
  AND visibility = 'public'
  AND deleted_at IS NULL
ORDER BY published_at DESC 
LIMIT 10;

-- OPTIMIZATION: Uses index idx_cms_published_by_category

-- PATTERN 2: Blog listing with pagination
SELECT cc.id, cc.title_en, cc.title_ar, cc.excerpt_en, cc.excerpt_ar,
       cc.published_at, cc.featured_image_url,
       u.first_name, u.last_name,
       array_agg(t.name_en) as tags
FROM cms_content cc
LEFT JOIN users u ON cc.author_id = u.id
LEFT JOIN cms_content_tags cct ON cc.id = cct.content_id
LEFT JOIN tags t ON cct.tag_id = t.id
WHERE cc.type = 'blog'
  AND cc.status = 'published'
  AND cc.visibility = 'public'
  AND cc.deleted_at IS NULL
GROUP BY cc.id, u.id
ORDER BY cc.published_at DESC
OFFSET $1 LIMIT $2;

-- OPTIMIZATION: Use EXPLAIN ANALYZE to verify index usage

-- PATTERN 3: Search content (Full-text search)
SELECT * FROM cms_content
WHERE type IN ('blog', 'post')
  AND status = 'published'
  AND visibility = 'public'
  AND (to_tsvector('english', title_en) @@ plainto_tsquery('english', $1)
       OR to_tsvector('english', content_en) @@ plainto_tsquery('english', $1))
  AND deleted_at IS NULL
ORDER BY ts_rank(to_tsvector('english', title_en), plainto_tsquery('english', $1)) DESC;

-- OPTIMIZATION: Uses GIN index on title and content

-- PATTERN 4: Single page lookup (Most critical)
SELECT * FROM cms_content 
WHERE slug = $1 
  AND type = $2
  AND status = 'published'
  AND deleted_at IS NULL;

-- OPTIMIZATION: Uses unique index idx_cms_slug_type_unique
-- Response time: < 1ms
```

### 3.3 Full-Text Search Optimization

```sql
-- ENGLISH SEARCH (FTS - Full-Text Search)
CREATE INDEX idx_cms_content_title_en_fts ON cms_content 
    USING GIN (to_tsvector('english', title_en));

CREATE INDEX idx_cms_content_content_en_fts ON cms_content 
    USING GIN (to_tsvector('english', content_en));

CREATE INDEX idx_courses_title_en_fts ON courses 
    USING GIN (to_tsvector('english', title_en));

-- ARABIC SEARCH (Trigram - Pattern Matching)
-- Note: Arabic FTS requires custom text search configuration
-- Using trigram for substring matching as alternative

CREATE INDEX idx_cms_content_title_ar_trgm ON cms_content 
    USING GIN (title_ar gin_trgm_ops);

CREATE INDEX idx_courses_title_ar_trgm ON courses 
    USING GIN (title_ar gin_trgm_ops);

-- ARABIC CONTENT FTS (Advanced - Requires custom configuration)
CREATE TEXT SEARCH CONFIGURATION arabic (COPY = simple);

ALTER TEXT SEARCH CONFIGURATION arabic
    ALTER MAPPING FOR asciiword WITH english_stem;

-- Create index for Arabic FTS (optional, if custom stemmer available)
-- CREATE INDEX idx_cms_content_title_ar_fts ON cms_content
--     USING GIN (to_tsvector('arabic', title_ar));
```

### 3.4 Media Management Optimization

```sql
-- EFFICIENT MEDIA QUERIES
-- Index for content galleries
CREATE INDEX idx_media_relations_content_usage ON media_relations(content_id, usage_type, order_index)
    WHERE media_id IS NOT NULL;

-- Featured images
CREATE INDEX idx_cms_featured_images ON cms_content(featured_image_url) 
    WHERE featured_image_url IS NOT NULL AND deleted_at IS NULL;

-- Get all media for a lesson
CREATE INDEX idx_lesson_resources_order ON lesson_resources(lesson_id, order_index);

-- EXAMPLE QUERY: Get featured image with metadata
SELECT m.url, m.alt_text_en, m.alt_text_ar, m.metadata
FROM media m
WHERE m.id = (
    SELECT media_id FROM media_relations 
    WHERE content_id = $1 AND usage_type = 'featured_image'
    LIMIT 1
);

-- OPTIMIZATION: < 5ms response with index
```

---

## 4. MULTILINGUAL SEARCH OPTIMIZATION

### 4.1 English Search Strategy

```sql
-- FULL-TEXT SEARCH IN ENGLISH
-- Most powerful for English content

-- 1. Create custom English configuration with more stem words
CREATE TEXT SEARCH CONFIGURATION english_custom (COPY = english);

-- 2. Use GIN index (slower to write, faster to read)
CREATE INDEX idx_search_english_gin ON cms_content 
    USING GIN (
        to_tsvector('english', coalesce(title_en, '') || ' ' || 
                              coalesce(excerpt_en, '') || ' ' || 
                              coalesce(content_en, ''))
    );

-- 3. Efficient FTS query
SELECT 
    id, title_en, excerpt_en,
    ts_rank(
        to_tsvector('english', coalesce(title_en, '') || ' ' || 
                              coalesce(excerpt_en, '') || ' ' || 
                              coalesce(content_en, '')),
        plainto_tsquery('english', $1)
    ) as rank
FROM cms_content
WHERE to_tsvector('english', coalesce(title_en, '') || ' ' || 
                           coalesce(excerpt_en, '') || ' ' || 
                           coalesce(content_en, '')) @@ plainto_tsquery('english', $1)
  AND status = 'published'
  AND visibility = 'public'
  AND deleted_at IS NULL
ORDER BY rank DESC
LIMIT 20;

-- PERFORMANCE: Typically < 50ms for millions of rows
```

### 4.2 Arabic Search Strategy

```sql
-- ARABIC SEARCH (Trigram-based substring matching)
-- Trigram is excellent for Arabic since it uses character patterns

-- 1. Enable pg_trgm extension (already done in schema)
-- CREATE EXTENSION pg_trgm;

-- 2. Create trigram index on Arabic fields
CREATE INDEX idx_cms_title_ar_gin_trgm ON cms_content 
    USING GIN (title_ar gin_trgm_ops);

CREATE INDEX idx_cms_excerpt_ar_gin_trgm ON cms_content 
    USING GIN (excerpt_ar gin_trgm_ops);

-- 3. Trigram search query (case-insensitive)
SELECT 
    id, title_ar, excerpt_ar,
    similarity(title_ar, $1) as title_sim
FROM cms_content
WHERE (title_ar % $1 OR excerpt_ar % $1)  -- % operator uses trigram index
  AND status = 'published'
  AND visibility = 'public'
  AND deleted_at IS NULL
ORDER BY similarity(title_ar, $1) DESC
LIMIT 20;

-- 4. SUBSTRING matching for exact phrase search
SELECT * FROM cms_content
WHERE (title_ar LIKE $1 OR content_ar LIKE $1)
  AND status = 'published'
  AND visibility = 'public'
  AND deleted_at IS NULL;

-- PERFORMANCE: Typically 50-200ms depending on result size
-- Trigram is slower than FTS but more suitable for Arabic
```

### 4.3 Unified Bilingual Search

```sql
-- SEARCH BOTH LANGUAGES SIMULTANEOUSLY
CREATE FUNCTION search_multilingual(p_query TEXT, p_limit INT = 20)
RETURNS TABLE (
    id UUID, type content_type_enum,
    title_en VARCHAR, title_ar VARCHAR,
    relevance_en REAL, relevance_ar REAL
) AS $$
BEGIN
    RETURN QUERY
    WITH english_results AS (
        SELECT 
            cc.id, cc.type, cc.title_en, cc.title_ar,
            ts_rank(
                to_tsvector('english', coalesce(cc.title_en, '') || ' ' || 
                                      coalesce(cc.excerpt_en, '')),
                plainto_tsquery('english', p_query)
            ) as rank_en
        FROM cms_content cc
        WHERE to_tsvector('english', coalesce(cc.title_en, '') || ' ' || 
                                   coalesce(cc.excerpt_en, '')) @@ 
              plainto_tsquery('english', p_query)
          AND cc.status = 'published'
          AND cc.visibility = 'public'
          AND cc.deleted_at IS NULL
    ),
    arabic_results AS (
        SELECT 
            cc.id, cc.type, cc.title_en, cc.title_ar,
            similarity(cc.title_ar, p_query) as rank_ar
        FROM cms_content cc
        WHERE (cc.title_ar % p_query OR cc.excerpt_ar % p_query)
          AND cc.status = 'published'
          AND cc.visibility = 'public'
          AND cc.deleted_at IS NULL
    ),
    combined AS (
        SELECT COALESCE(e.id, a.id) as id,
               COALESCE(e.type, a.type) as type,
               COALESCE(e.title_en, a.title_en) as title_en,
               COALESCE(e.title_ar, a.title_ar) as title_ar,
               COALESCE(e.rank_en, 0) as relevance_en,
               COALESCE(a.rank_ar, 0) as relevance_ar,
               COALESCE(e.rank_en, 0) + COALESCE(a.rank_ar, 0) as total_rank
        FROM english_results e
        FULL OUTER JOIN arabic_results a ON e.id = a.id
    )
    SELECT id, type, title_en, title_ar, relevance_en::REAL, relevance_ar::REAL
    FROM combined
    WHERE total_rank > 0
    ORDER BY total_rank DESC
    LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

-- Usage
SELECT * FROM search_multilingual('learning', 20);
```

### 4.4 Search Performance Monitoring

```sql
-- ANALYZE SEARCH QUERY PERFORMANCE
EXPLAIN (ANALYZE, BUFFERS) 
SELECT * FROM cms_content
WHERE to_tsvector('english', title_en) @@ plainto_tsquery('english', 'course')
  AND status = 'published'
  AND visibility = 'public'
  AND deleted_at IS NULL;

-- Expected output should show:
-- - Index Scan using idx_cms_content_title_en_fts
-- - Heap Fetches minimal
-- - Buffer hits high

-- MONITOR SLOW QUERIES
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

-- Find slow search queries
SELECT 
    query,
    mean_time,
    stddev_time,
    calls
FROM pg_stat_statements
WHERE query LIKE '%cms_content%' OR query LIKE '%search%'
ORDER BY mean_time DESC
LIMIT 10;
```

---

## 5. RECOMMENDED INDEX SUMMARY

### 5.1 Core Performance Indexes (Critical)

```sql
-- INDEXES FOR CONCURRENT COURSE ACCESS (Highest Priority)
CREATE INDEX idx_enrollments_user_course_status ON enrollments(user_id, course_id, status);
CREATE INDEX idx_lesson_progress_user_lesson_course ON lesson_progress(user_id, lesson_id, course_id);
CREATE INDEX idx_lessons_module_course_order ON lessons(module_id, course_id, order_index);
CREATE INDEX idx_courses_slug ON courses(slug) WHERE deleted_at IS NULL;

-- INDEXES FOR CMS CONTENT (High Priority)
CREATE INDEX idx_cms_published_by_category ON cms_content(category_id, published_at DESC) 
    WHERE status = 'published' AND visibility = 'public' AND deleted_at IS NULL;
CREATE INDEX idx_cms_type_status_visibility ON cms_content(type, status, visibility) 
    WHERE deleted_at IS NULL;

-- INDEXES FOR SEARCH (High Priority)
CREATE INDEX idx_cms_content_title_en_fts ON cms_content 
    USING GIN (to_tsvector('english', title_en));
CREATE INDEX idx_cms_content_title_ar_trgm ON cms_content 
    USING GIN (title_ar gin_trgm_ops);
CREATE INDEX idx_courses_title_en_fts ON courses 
    USING GIN (to_tsvector('english', title_en));
CREATE INDEX idx_courses_title_ar_trgm ON courses 
    USING GIN (title_ar gin_trgm_ops);

-- SUPPORTING INDEXES
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_cms_author_status ON cms_content(author_id, status);
CREATE INDEX idx_course_instructors_course_id ON course_instructors(course_id);
CREATE INDEX idx_discussions_course_pinned_created ON discussions(course_id, is_pinned, created_at);
```

### 5.2 Secondary Indexes (Important)

```sql
-- Additional performance optimization
CREATE INDEX idx_cms_content_slug_unique ON cms_content(slug, type) WHERE deleted_at IS NULL;
CREATE INDEX idx_media_uploader_created ON media(uploader_id, created_at DESC);
CREATE INDEX idx_transactions_user_status ON transactions(user_id, status);
CREATE INDEX idx_assessment_attempts_user_assessment ON assessment_attempts(user_id, assessment_id);
CREATE INDEX idx_discussion_posts_discussion_created ON discussion_posts(discussion_id, created_at);
CREATE INDEX idx_activity_logs_user_type_date ON activity_logs(user_id, activity_type, created_at);
```

---

## 6. MAINTENANCE & MONITORING

### 6.1 Regular Maintenance Tasks

```sql
-- ANALYZE TABLE STATISTICS (Weekly)
ANALYZE cms_content;
ANALYZE courses;
ANALYZE lessons;
ANALYZE enrollments;
ANALYZE lesson_progress;

-- VACUUM & AUTOVACUUM (Set up with cron)
VACUUM ANALYZE users;
VACUUM ANALYZE enrollments;

-- Check index bloat
SELECT 
    schemaname,
    tablename,
    indexname,
    ROUND(100 * (CASE WHEN otta>0 THEN sml.relpages - otta ELSE 0 END) / 
          sml.relpages) AS pct_bloat
FROM pg_class sml
JOIN pg_index i ON i.indrelid = sml.oid
JOIN pg_class ind ON i.indexrelid = ind.oid
JOIN pg_namespace n ON n.oid = sml.relnamespace
WHERE sml.relpages > 1000
ORDER BY pct_bloat DESC;

-- REINDEX if needed (during maintenance window)
REINDEX INDEX idx_enrollments_user_course_status;
REINDEX INDEX idx_lesson_progress_user_lesson_course;
```

### 6.2 Performance Monitoring

```sql
-- CHECK UNUSED INDEXES
SELECT 
    idx.indexrelname,
    idx.idx_scan,
    pg_size_pretty(pg_relation_size(idx.indexrelid)) as idx_size
FROM pg_stat_user_indexes idx
WHERE idx.idx_scan = 0
  AND idx.indexrelname NOT LIKE 'pg_toast%'
ORDER BY pg_relation_size(idx.indexrelid) DESC;

-- CACHE HIT RATIO (Should be >99%)
SELECT
    sum(heap_blks_read) as heap_read,
    sum(heap_blks_hit)  as heap_hit,
    sum(heap_blks_hit) / (sum(heap_blks_hit) + sum(heap_blks_read)) as ratio
FROM pg_statio_user_tables;

-- INDEX SIZE ANALYSIS
SELECT
    schemaname,
    tablename,
    indexname,
    pg_size_pretty(pg_relation_size(indexrelid)) as index_size
FROM pg_stat_user_indexes
ORDER BY pg_relation_size(indexrelid) DESC;
```

### 6.3 Query Performance Monitoring

```sql
-- TOP 10 SLOWEST QUERIES
SELECT 
    query,
    mean_time,
    max_time,
    calls,
    total_time
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;

-- QUERIES WITH MOST EXECUTIONS
SELECT 
    query,
    calls,
    mean_time
FROM pg_stat_statements
ORDER BY calls DESC
LIMIT 10;

-- ENABLE SLOW QUERY LOGGING IN NEON
-- (Configure via Neon dashboard or connection params)
-- log_min_duration_statement = 1000 (log queries > 1 second)
```

---

## 7. SCALING RECOMMENDATIONS

### 7.1 Horizontal Scaling Strategy

```
1. READ REPLICAS (Neon supports this)
   - Separate analytics queries from transactional queries
   - Use read replicas for dashboard views
   - Materialized views refresh on replica

2. PARTITIONING (Future optimization)
   - Partition lesson_progress by month
   - Partition audit_logs by month
   - Partition activity_logs by month
   - Partition assessment_attempts by month

3. CACHING LAYER
   - Redis for user session cache
   - Cache course pages (validity: 1 hour)
   - Cache CMS content (validity: 24 hours)
   - Cache enrollment data (validity: 15 minutes)

4. ASYNCHRONOUS PROCESSING
   - Use job queue (Bull, BullMQ, RabbitMQ)
   - Process certificate generation asynchronously
   - Batch notification sending
   - Video processing in background
```

### 7.2 Example Partitioning Strategy

```sql
-- PARTITION lesson_progress by created_at (Monthly)
CREATE TABLE lesson_progress_2024_01 PARTITION OF lesson_progress
    FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');

CREATE TABLE lesson_progress_2024_02 PARTITION OF lesson_progress
    FOR VALUES FROM ('2024-02-01') TO ('2024-03-01');

-- PARTITION activity_logs by date
ALTER TABLE activity_logs 
    ADD CONSTRAINT partition_check CHECK (created_at >= '2024-01-01');

-- Index each partition
CREATE INDEX idx_lesson_progress_2024_01_user_lesson 
    ON lesson_progress_2024_01(user_id, lesson_id);
```

---

## 8. PERFORMANCE BENCHMARKS

### 8.1 Expected Performance Metrics

```
Query Type                          Expected Response Time
─────────────────────────────────────────────────────────
Single course lookup (by slug)      < 1ms
User's course list (dashboard)      < 50ms
Course with modules/lessons         < 100ms
Lesson with resources              < 50ms
Blog post list (paginated)          < 100ms
Full-text search (English)          < 50ms
Trigram search (Arabic)             < 100ms
User progress update                < 10ms
Enrollment creation                 < 50ms
Assessment attempt submission       < 100ms
Forum post listing                  < 150ms
Course statistics                   < 1ms (via materialized view)
User enrollment stats               < 1ms (via materialized view)
```

### 8.2 Load Testing Targets

```
Concurrent Users: 1,000+
Requests/Second: 100+ (with connection pooling)
99th Percentile Response Time: < 500ms
Database CPU Usage: < 70%
Cache Hit Ratio: > 99%
```

---

## 9. OPTIMIZATION CHECKLIST

- [x] All foreign keys indexed
- [x] Composite indexes for common WHERE clauses
- [x] Filter indexes for soft deletes
- [x] Full-text search indexes for English
- [x] Trigram indexes for Arabic
- [x] Materialized views for aggregations
- [ ] Connection pooling configured (Neon)
- [ ] Autovacuum tuned for high-traffic tables
- [ ] Slow query logging enabled
- [ ] Query statistics monitored (pg_stat_statements)
- [ ] Regular index maintenance scheduled
- [ ] Cache layer implemented (Redis)
- [ ] Read replicas configured (for analytics)
- [ ] Partitioning strategy for large tables
- [ ] Backup and recovery tested

---

## 10. CONCLUSION

This schema is optimized for:
- **Scalability**: Supports thousands of concurrent learners
- **Performance**: Sub-100ms response times for most queries
- **Multilingual**: Full UTF-8 support with optimized search
- **Reliability**: Comprehensive audit trails and soft deletes
- **Future-proof**: Extensible design with JSONB metadata

Regular monitoring and maintenance will ensure consistent performance as the platform grows.

---

**Document Version**: 1.0  
**Last Updated**: January 18, 2026  
**Schema Version**: 1.0
