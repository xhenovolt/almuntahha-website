# CMS + LMS System - Implementation Guide

## 🎯 Overview

This is a production-grade CMS + LMS system for Al-Muntahha built with:
- **Frontend**: Next.js 16 (App Router, Turbopack)
- **Backend**: PostgreSQL via Neon
- **Authentication**: Session-based (HTTP-only cookies, NO JWT)
- **Authorization**: Role-Based Access Control (RBAC)
- **Media**: Cloudinary integration with optimization
- **UI**: Shadcn UI + Tailwind CSS + Framer Motion

## 📋 Architecture

### Database Layer
- **28 tables** organized in logical groups
- **Soft deletes** for data safety
- **Server-side session store** in PostgreSQL
- **Audit logging** on all CUD operations
- **Indexes** for query optimization

### Authentication Flow
```
User Login → Password Verify → Create Session (DB)
→ HTTP-only Cookie Set → Session Valid on Each Request
→ User Data Attached to Headers → Protected Routes Access
→ Session Refresh if Needed → Logout: Destroy Session
```

### Permission Model
```
Users ←→ Roles ←→ Permissions (N:N relationships)
5 System Roles:
1. Super Admin (full access)
2. Admin (administrative)
3. Instructor (course management)
4. Content Editor (CMS)
5. Student (learning)

Database-driven: Check DB on every protected operation
```

## 🚀 Setup Instructions

### 1. Database Migration

```bash
# Create all tables and insert system data
npm run migrate:up

# This creates:
# - 28 tables with proper relationships
# - 5 system roles (Super Admin, Admin, Instructor, Editor, Student)
# - 7 system permissions
# - All indexes and constraints
```

### 2. Seed Demo Data

```bash
# Populate with demo data for testing
npm run seed:complete

# Creates:
# - Sample users (with different roles)
# - Demo courses with modules/lessons
# - CMS pages
# - Quiz templates
# - All relationships pre-configured
```

### 3. Environment Variables

Add to `.env.local`:

```env
# Database
DATABASE_URL=postgresql://...

# Session
SESSION_TIMEOUT=86400
CSRF_TOKEN_LENGTH=32

# Cloudinary
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=your_preset

# Auth
AUTH_SESSION_TIMEOUT=86400
AUTH_SESSION_REFRESH_THRESHOLD=3600
```

### 4. Start Development Server

```bash
npm run dev

# Server runs at http://localhost:3000
# API endpoints at http://localhost:3000/api/
```

## 📚 API Endpoints

### Authentication Routes
```
POST   /api/auth/login              Register user, get session
POST   /api/auth/logout             Destroy session
POST   /api/auth/register           Create new user account
GET    /api/auth/session            Get current session user
```

### CMS Routes
```
GET    /api/cms/pages               List all pages (public, paginated)
POST   /api/cms/pages               Create page (editor+ required)
GET    /api/cms/pages/[id]          Get single page
PUT    /api/cms/pages/[id]          Update page (editor+ required)
DELETE /api/cms/pages/[id]          Delete page (editor+ required)
```

### LMS Routes (In Development)
```
GET    /api/lms/courses             List courses
POST   /api/lms/courses             Create course (instructor+ required)
GET    /api/lms/enrollments         Get user enrollments
POST   /api/lms/enrollments         Enroll in course
```

## 🔐 Security Features

### Session Management
- ✅ HTTP-only cookies (cannot access via JavaScript)
- ✅ Secure flag (HTTPS only in production)
- ✅ Same-site flag (prevents CSRF)
- ✅ 24-hour expiration
- ✅ Automatic refresh if < 1 hour remaining

### CSRF Protection
- ✅ CSRF tokens generated per session
- ✅ Tokens verified on state-changing requests
- ✅ Tokens stored in secure cookies

### Input Validation
- ✅ Email format validation
- ✅ Password strength requirements
- ✅ SQL injection prevention (parameterized queries)
- ✅ XSS protection (sanitization in handlers)

### Authorization
- ✅ Role-based access control
- ✅ Permission checks on all protected routes
- ✅ Audit logging of all admin actions
- ✅ User role verification on each request

### Database Security
- ✅ SSL/TLS connection to database
- ✅ Parameterized queries (no string concatenation)
- ✅ Connection pooling with limits
- ✅ Soft deletes (no permanent data loss)

## 📖 Data Model Overview

### Authentication & Authorization
```sql
users                    -- User accounts
sessions                 -- Server-side sessions
roles                    -- User roles (5 system roles)
permissions              -- Access permissions
user_roles               -- User ↔ Role mapping (N:N)
role_permissions         -- Role ↔ Permission mapping (N:N)
audit_logs               -- All CUD operations logged
```

### CMS (Content Management System)
```sql
cms_pages                -- Pages (home, about, contact, etc.)
cms_sections             -- Page sections/blocks
cms_media                -- Images, videos, documents
navigation_menus         -- Menu definitions
navigation_items         -- Menu items (hierarchical)
translations             -- Multi-language content
page_revisions           -- Page version history
```

### LMS (Learning Management System)
```sql
course_categories        -- Category hierarchy
courses                  -- Course master data
course_modules           -- Course sections
lessons                  -- Individual learning units
lesson_media             -- Media in lessons
lesson_attachments       -- Downloadable files
enrollments              -- Student course enrollments
lesson_progress          -- Lesson completion tracking
quizzes                  -- Assessment templates
quiz_questions           -- Quiz questions
quiz_question_options    -- Multiple choice options
quiz_attempts            -- Student quiz attempts
quiz_responses           -- Individual responses
assignments              -- Course assignments
assignment_submissions   -- Student submissions
certificates             -- Course certificates
```

## 🎨 UI Components Structure

```
src/app/
├── api/
│   ├── auth/              -- Authentication endpoints
│   ├── cms/               -- Content management endpoints
│   └── lms/               -- Learning management endpoints
├── admin/                 -- Admin dashboard (in progress)
├── instructor/            -- Instructor dashboard (in progress)
├── dashboard/             -- Student dashboard (in progress)
└── [slug]/                -- Dynamic CMS page routing
```

## 🔧 Development Workflow

### Creating a New API Endpoint

1. Create route file:
```javascript
// src/app/api/resource/route.js
import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { checkPermission } from '@/lib/rbac';

async function GET(request) {
  const userId = request.headers.get('x-user-id');
  // Your logic here
}

export { GET };
```

2. Check permissions:
```javascript
const hasPermission = await checkPermission(userId, 'permission_name');
if (!hasPermission) {
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
}
```

3. Log audit action:
```javascript
await logAuditAction(userId, 'ACTION', 'entity_type', entityId, changes, ip);
```

### Creating Admin Pages

1. Create component in `src/app/admin/`
2. Add middleware check (redirects to login if not authenticated)
3. Check admin role: `const isAdmin = user.roles.includes('Admin')`
4. Build UI with Shadcn components + Tailwind

## 📊 Common Queries

### Get User with Roles
```javascript
const result = await db.query(`
  SELECT u.*, ARRAY_AGG(r.name) as roles
  FROM users u
  LEFT JOIN user_roles ur ON u.id = ur.user_id
  LEFT JOIN roles r ON ur.role_id = r.id
  WHERE u.id = $1
  GROUP BY u.id
`, [userId]);
```

### Check User Permission
```javascript
const hasPermission = await checkPermission(userId, 'manage_courses');
```

### Get User's Courses
```javascript
const result = await db.query(`
  SELECT c.* FROM courses c
  INNER JOIN enrollments e ON c.id = e.course_id
  WHERE e.user_id = $1
`, [userId]);
```

### Track Lesson Progress
```javascript
const result = await db.query(`
  INSERT INTO lesson_progress (enrollment_id, lesson_id, is_completed, watch_percentage)
  VALUES ($1, $2, $3, $4)
  ON CONFLICT (enrollment_id, lesson_id)
  DO UPDATE SET watch_percentage = $4, updated_at = NOW()
`, [enrollmentId, lessonId, true, 100]);
```

## 🚨 Error Handling

All endpoints follow this pattern:
```javascript
try {
  // Validation
  if (!required) return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  
  // Authorization
  if (!authorized) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  
  // Business logic
  const result = await db.query(...);
  
  return NextResponse.json({ success: true, data: result });
} catch (error) {
  console.error('Error:', error);
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}
```

## 📈 Performance Optimization

### Database
- ✅ Indexes on foreign keys
- ✅ Composite indexes for common JOINs
- ✅ Connection pooling (max 20 connections)
- ✅ Query timeouts (10s connect, 25s query)

### Cloudinary Media
- ✅ Auto-format (WebP for modern browsers)
- ✅ Responsive images via srcset
- ✅ Lazy loading with blur hashes
- ✅ Versioned URLs for cache busting
- ✅ Signed URLs for private content

### Frontend
- ✅ Server-side rendering (Next.js App Router)
- ✅ Incremental Static Regeneration (ISR)
- ✅ Component code splitting
- ✅ CSS-in-JS with Tailwind

## 🧪 Testing

### Test Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "password123"}'
```

### Test Protected Route
```bash
curl http://localhost:3000/api/cms/pages \
  -H "Cookie: session_id=YOUR_SESSION_ID"
```

### Check User Session
```bash
curl http://localhost:3000/api/auth/session \
  -H "Cookie: session_id=YOUR_SESSION_ID"
```

## 📝 Next Steps

1. ✅ Database schema created
2. ✅ Authentication system implemented
3. ✅ RBAC engine built
4. ✅ CMS page endpoints created
5. 🔄 LMS course endpoints (in progress)
6. ⏳ Admin dashboard UI
7. ⏳ Instructor dashboard UI
8. ⏳ Student dashboard UI
9. ⏳ Expanded seed script with demo data
10. ⏳ Security hardening & load testing

## 🆘 Troubleshooting

### Database Connection Error
- Check `DATABASE_URL` in `.env.local`
- Verify Neon database is active
- Check firewall/IP whitelist

### Session Not Persisting
- Verify cookies are set (check DevTools)
- Ensure same-site policy allows
- Check cookie expiration

### Permission Denied on Protected Routes
- Verify user has required role
- Check `user_roles` table
- Run `SELECT * FROM role_permissions` to verify role has permission

## 📞 Support

For issues or questions:
1. Check database with: `SELECT * FROM settings;`
2. Review audit logs: `SELECT * FROM audit_logs ORDER BY timestamp DESC;`
3. Check user permissions: `SELECT p.name FROM permissions p INNER JOIN role_permissions rp ON p.id = rp.permission_id WHERE rp.role_id = $1;`
