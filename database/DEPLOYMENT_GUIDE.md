# Al-Muntahha Database: Deployment & Setup Guide

## Quick Start

### Prerequisites
- PostgreSQL 14+ (or Neon account)
- `psql` command-line tool
- Database credentials

### Setup Steps

#### 1. Connect to Neon Database

```bash
# Using the provided Neon URI
psql 'postgresql://neondb_owner:npg_r54DEeBGKWSc@ep-royal-tree-ahwtoiaj-pooler.c-3.us-east-1.aws.neon.tech/muntaha?sslmode=require&channel_binding=require'
```

#### 2. Execute Schema

```bash
# Option A: Run from file
psql -U neondb_owner -h ep-royal-tree-ahwtoiaj-pooler.c-3.us-east-1.aws.neon.tech -d muntaha -f schema.sql

# Option B: Copy-paste the entire schema.sql into psql
# Then run queries from INDEXING_STRATEGY.md
```

#### 3. Verify Installation

```sql
-- Check tables created
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;

-- Check indexes created
SELECT indexname 
FROM pg_indexes 
WHERE schemaname = 'public'
ORDER BY indexname;

-- Check materialized views
SELECT schemaname, matviewname 
FROM pg_matviews;
```

---

## Production Deployment Checklist

- [ ] Database backup strategy configured
- [ ] SSL/TLS connections enforced (sslmode=require)
- [ ] Neon auto-scaling enabled for storage
- [ ] Connection pooling configured
- [ ] Monitoring and alerts set up
- [ ] Regular index maintenance scheduled
- [ ] Materialized view refresh automation
- [ ] Audit logging configured
- [ ] Backup restore tested
- [ ] Disaster recovery plan documented

---

## Maintenance Scripts

### Weekly Tasks

```bash
#!/bin/bash
# backup_database.sh

BACKUP_DIR="/path/to/backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/almuntahha_$TIMESTAMP.sql"

pg_dump postgresql://user:pass@host/muntaha > "$BACKUP_FILE"
gzip "$BACKUP_FILE"

# Keep only last 4 weeks of backups
find "$BACKUP_DIR" -name "almuntahha_*.sql.gz" -mtime +28 -delete

echo "Backup completed: $BACKUP_FILE.gz"
```

### Monthly Index Maintenance

```bash
#!/bin/bash
# maintain_indexes.sh

psql <<EOF
-- Analyze all tables
ANALYZE;

-- Reindex if needed
REINDEX INDEX CONCURRENTLY idx_enrollments_user_course_status;
REINDEX INDEX CONCURRENTLY idx_lesson_progress_user_lesson_course;
REINDEX INDEX CONCURRENTLY idx_cms_content_title_en_fts;
REINDEX INDEX CONCURRENTLY idx_cms_content_title_ar_trgm;

-- Refresh materialized views
REFRESH MATERIALIZED VIEW CONCURRENTLY user_enrollment_stats;
REFRESH MATERIALIZED VIEW CONCURRENTLY course_statistics;
REFRESH MATERIALIZED VIEW CONCURRENTLY instructor_workload;
REFRESH MATERIALIZED VIEW CONCURRENTLY content_performance;
EOF
```

---

## Application Integration Examples

### Node.js/Express with node-postgres

```javascript
const { Pool } = require('pg');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
});

// Get user's enrolled courses
async function getUserCourses(userId) {
    const query = `
        SELECT c.id, c.title_en, c.title_ar, e.progress_percentage, e.status
        FROM courses c
        INNER JOIN enrollments e ON c.id = e.course_id
        WHERE e.user_id = $1 AND c.deleted_at IS NULL
        ORDER BY e.updated_at DESC
    `;
    const result = await pool.query(query, [userId]);
    return result.rows;
}

// Get course with modules and lessons
async function getCourseStructure(courseId) {
    const query = `
        SELECT m.id, m.title_en, m.order_index,
               l.id, l.title_en, l.lesson_type, l.order_index
        FROM modules m
        LEFT JOIN lessons l ON m.id = l.module_id
        WHERE m.course_id = $1 AND m.status = 'published'
        ORDER BY m.order_index, l.order_index
    `;
    const result = await pool.query(query, [courseId]);
    return result.rows;
}

// Update lesson progress
async function updateLessonProgress(userId, lessonId, courseId, status, score) {
    const query = `
        UPDATE lesson_progress
        SET status = $1, updated_at = NOW(), score = $2
        WHERE user_id = $3 AND lesson_id = $4 AND course_id = $5
        RETURNING *
    `;
    const result = await pool.query(query, [status, score, userId, lessonId, courseId]);
    return result.rows[0];
}

// Search content
async function searchContent(searchQuery) {
    const query = `
        SELECT id, type, title_en, title_ar, excerpt_en
        FROM cms_content
        WHERE (to_tsvector('english', title_en) @@ plainto_tsquery('english', $1)
               OR to_tsvector('english', content_en) @@ plainto_tsquery('english', $1))
          AND status = 'published'
          AND visibility = 'public'
          AND deleted_at IS NULL
        ORDER BY published_at DESC
        LIMIT 20
    `;
    const result = await pool.query(query, [searchQuery]);
    return result.rows;
}
```

### Python/SQLAlchemy with asyncpg

```python
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text

# Create async engine
engine = create_async_engine(
    "postgresql+asyncpg://user:password@host:5432/muntaha",
    pool_size=20,
    max_overflow=10,
    pool_pre_ping=True,  # Test connections before using
)

AsyncSessionLocal = sessionmaker(
    engine, class_=AsyncSession, expire_on_commit=False
)

async def get_user_courses(user_id):
    """Get user's enrolled courses"""
    async with AsyncSessionLocal() as session:
        result = await session.execute(text("""
            SELECT c.id, c.title_en, c.title_ar, e.progress_percentage
            FROM courses c
            INNER JOIN enrollments e ON c.id = e.course_id
            WHERE e.user_id = :user_id AND c.deleted_at IS NULL
        """), {"user_id": user_id})
        return result.fetchall()

async def search_multilingual(query):
    """Search in both English and Arabic"""
    async with AsyncSessionLocal() as session:
        result = await session.execute(text("""
            SELECT id, type, title_en, title_ar
            FROM cms_content
            WHERE (to_tsvector('english', title_en) @@ plainto_tsquery('english', :query)
                   OR title_ar % :query)
              AND status = 'published'
              AND deleted_at IS NULL
            LIMIT 20
        """), {"query": query})
        return result.fetchall()
```

### Prisma ORM Schema (Alternative)

```prisma
// schema.prisma

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model User {
  id    String @id @default(uuid()) @db.Uuid
  username String @unique
  email String @unique
  role  UserRole @default(SITE_VISITOR)
  
  enrollments Enrollment[]
  lessonProgress LessonProgress[]
  posts DiscussionPost[]
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Course {
  id    String @id @default(uuid()) @db.Uuid
  slug String @unique
  titleEn String @db.VarChar(500)
  titleAr String @db.VarChar(500)
  
  modules Module[]
  enrollments Enrollment[]
  
  @@index([slug])
  @@index([status])
}

model Enrollment {
  id    String @id @default(uuid()) @db.Uuid
  userId String @db.Uuid
  courseId String @db.Uuid
  status EnrollmentStatus @default(ENROLLED)
  
  user User @relation(fields: [userId], references: [id])
  course Course @relation(fields: [courseId], references: [id])
  
  @@unique([userId, courseId])
  @@index([userId])
  @@index([courseId])
}
```

---

## Monitoring & Alerts

### Neon Monitoring Dashboard

```
1. Navigate to Neon Console
2. Select your project (Al-Muntahha)
3. View real-time metrics:
   - CPU usage
   - Storage size
   - Connection count
   - Transaction rate
4. Set up alerts for:
   - High CPU (> 70%)
   - Storage approaching limit
   - Slow query detection
```

### Custom Monitoring Queries

```sql
-- Database size
SELECT pg_size_pretty(pg_database_size('muntaha'));

-- Table sizes
SELECT 
    tablename,
    pg_size_pretty(pg_total_relation_size(tablename::regclass)) as size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(tablename::regclass) DESC;

-- Connection count
SELECT count(*) FROM pg_stat_activity;

-- Active queries
SELECT 
    pid, query_start, state, query
FROM pg_stat_activity
WHERE state != 'idle'
ORDER BY query_start;

-- Index usage statistics
SELECT 
    schemaname,
    tablename,
    indexname,
    idx_scan,
    idx_tup_read,
    idx_tup_fetch
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC;
```

---

## Troubleshooting

### Slow Queries

```sql
-- Find slow queries
SELECT 
    query,
    mean_time,
    max_time,
    calls
FROM pg_stat_statements
WHERE mean_time > 100
ORDER BY mean_time DESC;

-- Analyze a specific query
EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
SELECT * FROM enrollments WHERE user_id = 'user-id' AND status = 'enrolled';
```

### Index Bloat

```sql
-- Check for bloated indexes
SELECT 
    schemaname,
    indexname,
    round(100 * (CASE WHEN otta>0 
        THEN sml.relpages - otta ELSE 0 END) / sml.relpages) as pct_bloat
FROM pg_class sml
JOIN pg_index i ON i.indrelid = sml.oid
WHERE sml.relpages > 1000
ORDER BY pct_bloat DESC;

-- Reindex if needed (non-blocking)
REINDEX INDEX CONCURRENTLY idx_name;
```

### Connection Issues

```sql
-- Check max connections
SHOW max_connections;

-- See current connections
SELECT count(*) FROM pg_stat_activity;

-- Kill idle connections
SELECT pg_terminate_backend(pid) 
FROM pg_stat_activity 
WHERE state = 'idle' 
  AND query_start < now() - interval '30 minutes';
```

---

## Backup & Recovery

### Automated Backup Strategy

```bash
#!/bin/bash
# Setup automated backups with cron

# Daily backup at 2 AM
0 2 * * * /path/to/backup_database.sh

# Weekly full backup on Sunday at 3 AM
0 3 * * 0 pg_dump postgresql://user:pass@host/muntaha | gzip > /backups/full_$(date +\%Y\%m\%d).sql.gz

# Store backups
# Option 1: Local storage with rsync to offsite
# Option 2: S3 with aws-cli
# Option 3: Neon's built-in backups
```

### Restore from Backup

```bash
# Restore from file
psql postgresql://user:pass@host/muntaha < backup.sql

# Restore from compressed backup
gunzip -c backup.sql.gz | psql postgresql://user:pass@host/muntaha

# Point-in-time recovery (if WAL archiving enabled)
pg_basebackup -D /path/to/backup -Fp -Pv
```

---

## Performance Tuning

### Connection Pooling (Neon PgBouncer)

```
# In application connection string:
postgresql://user:password@host/muntaha?
  application_name=almuntahha
  pool_mode=transaction
  max_db_connections=100

# Recommended settings:
- pool_mode=transaction (best for web apps)
- connection idle timeout: 30 minutes
- max connections: 100-500 depending on load
```

### Query Caching Strategy

```javascript
// Cache common queries with Redis

const redis = require('redis').createClient();

async function getCachedCourseList(userId) {
    const cacheKey = `courses:${userId}`;
    
    // Try cache first
    let courses = await redis.get(cacheKey);
    if (courses) {
        return JSON.parse(courses);
    }
    
    // Query database if not in cache
    courses = await getUserCourses(userId);
    
    // Cache for 15 minutes
    await redis.setex(cacheKey, 900, JSON.stringify(courses));
    
    return courses;
}
```

---

## Migration Guide

### Adding a New Table

```sql
-- 1. Create table
CREATE TABLE new_entity (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- 2. Add indexes
CREATE INDEX idx_new_entity_name ON new_entity(name);

-- 3. Add trigger for updated_at
CREATE TRIGGER update_new_entity_updated_at BEFORE UPDATE ON new_entity
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 4. Add to permissions if needed
INSERT INTO permissions (name, slug, description, category)
VALUES ('Manage New Entity', 'manage_new_entity', 'Ability to manage new entities', 'admin');
```

### Altering Existing Tables

```sql
-- Add column (non-blocking)
ALTER TABLE courses ADD COLUMN new_field VARCHAR(255) DEFAULT NULL;

-- Add constraint
ALTER TABLE courses ADD CONSTRAINT check_new_field CHECK (new_field IS NULL OR length(new_field) > 0);

-- Create index (non-blocking)
CREATE INDEX CONCURRENTLY idx_courses_new_field ON courses(new_field);
```

---

## Security Checklist

- [x] SSL/TLS connections enforced
- [ ] Row-level security policies configured
- [ ] API authentication implemented
- [ ] Rate limiting enabled
- [ ] SQL injection prevention (prepared statements)
- [ ] Audit logs monitored
- [ ] Sensitive data encryption at rest
- [ ] Regular security audits scheduled
- [ ] Backup encryption enabled
- [ ] Access logs reviewed regularly

---

## Resource Limits & Scaling

### Neon Plan Recommendations

```
Development: Starter Plan
- 3 GB storage
- 1 compute unit
- Suitable for testing

Production: Professional Plan
- Auto-scaling storage (up to 200 GB+)
- Auto-scaling compute units
- High availability (built-in)
- Connection pooling (PgBouncer)
- Logical replication ready

Enterprise: Custom Plan
- Unlimited scaling
- Dedicated support
- Custom SLAs
```

### Expected Capacity

```
With current schema on Professional Plan:

Estimated Storage:
- 1 million users: ~500 MB
- 10,000 courses: ~200 MB
- 10 million lessons: ~2 GB
- 100 million lesson_progress: ~8 GB
- 1 billion audit logs: ~50 GB
Total estimated: ~60 GB

Concurrent Users:
- 1,000 concurrent users: Adequate
- 5,000 concurrent users: Requires read replicas
- 10,000+ concurrent users: Requires advanced partitioning & caching
```

---

**For Support**: Contact Neon support team  
**Documentation**: https://neon.tech/docs  
**PostgreSQL Docs**: https://www.postgresql.org/docs/14/  
