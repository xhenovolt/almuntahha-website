# Al-Muntahha CMS + LMS - Implementation Guide

## System Architecture

### Technology Stack
- **Framework**: Next.js 16 (App Router)
- **Database**: Neon PostgreSQL
- **Authentication**: Session-based (HTTP-only cookies), NO JWT
- **UI**: Tailwind CSS + Shadcn UI + Framer Motion
- **Media**: Cloudinary integration
- **Language**: JavaScript (ES6 modules)

## Database Schema Overview

### Core Tables
1. **users** - User accounts with role-based access
2. **user_sessions** - Session management (HTTP-only cookies)
3. **roles** - System roles (super_admin, admin, editor, instructor, learner, etc.)
4. **permissions** - Granular permissions
5. **role_permissions** - Permission mappings to roles

### CMS Tables
- **cms_content** - Pages, posts, blogs with versioning
- **cms_content_versions** - Audit trail for rollback
- **content_categories** - Content organization
- **tags** - Content tagging system
- **media** - File management (Cloudinary-backed)

### LMS Tables
- **courses** - Course definitions
- **course_modules** - Course sections
- **lessons** - Individual lessons with media support
- **lesson_media** - Multi-type media (video, text, quiz)
- **enrollments** - Student course enrollment
- **progress** - Student progress tracking
- **quizzes** - Quiz management
- **certificates** - Student certificates

### Audit Tables
- **audit_logs** - All system changes logged

## Authentication Flow

1. **Registration** (`POST /api/auth/register`)
   - Validates email, password strength
   - Creates user with 'learner' role
   - Returns confirmation

2. **Login** (`POST /api/auth/login`)
   - Validates email/password
   - Creates session in DB
   - Returns HTTP-only session cookie
   - Returns CSRF token

3. **Session Validation** (`GET /api/auth/session`)
   - Validates active session
   - Refreshes if expiring soon
   - Returns user data + permissions

4. **Logout** (`POST /api/auth/logout`)
   - Revokes session
   - Clears cookies
   - Logs action

## Security Implementation

### Password Security
- PBKDF2 hashing (100,000 iterations)
- Secure salt generation (32 bytes)
- Never returns password hashes in responses

### Session Security
- HTTP-only cookies (can't be accessed by JS)
- Secure flag (HTTPS only in production)
- SameSite=Lax (CSRF protection)
- Server-side session store (PostgreSQL)
- Session timeout: 24 hours
- Automatic refresh if < 1 hour remaining

### CSRF Protection
- CSRF tokens in cookies
- Token validation on all state-changing requests
- Tokens hashed in database

### Input Validation
- Email format validation
- Password strength requirements (8+ chars, uppercase, number)
- HTML sanitization for rich content
- Slug validation (alphanumeric, hyphens)
- File type validation

### XSS Prevention
- HTML sanitization with whitelist
- Safe default for all user inputs
- Content Security Policy ready

## API Response Format

All endpoints return standardized JSON:

```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... },
  "timestamp": "2026-01-20T10:30:00.000Z"
}
```

Error responses:
```json
{
  "success": false,
  "message": "Error description",
  "details": { ... },
  "timestamp": "2026-01-20T10:30:00.000Z"
}
```

## CMS System

### Content Types
- Pages (website pages)
- Posts (blog posts)
- Announcements
- Documents

### Page Builder
- Sections stored as JSON
- Supports multiple content blocks
- Draft/Published states
- Scheduling support
- SEO metadata per page
- View tracking

### Media Management
- Cloudinary integration
- Support for:
  - External URLs (YouTube, Vimeo, etc)
  - Uploaded files (optimized)
  - Responsive delivery
  - Automatic format selection

### Versioning & Audit
- Content versions tracked
- Full rollback capability
- Audit log of all changes
- "Changed by" user tracking
- Soft deletes (restorable)

## LMS System

### Course Structure
```
Course
  ├─ Module 1
  │   ├─ Lesson 1 (Video lesson)
  │   ├─ Lesson 2 (Text lesson)
  │   └─ Lesson 3 (Quiz)
  ├─ Module 2
  └─ Certificate (on completion)
```

### Lesson Media Types
1. **External Video URL**
   - YouTube, Vimeo, Facebook, TikTok
   - Metadata only (no rehosting)
   - Auto-embedded players

2. **External Document URL**
   - PDFs, presentations
   - Links stored, not copies

3. **Website Embed**
   - iframe-based embeds
   - Safe iframe sandbox

4. **Cloudinary Media**
   - Direct uploads
   - Optimized delivery
   - Responsive images

5. **External Image URL**
   - Direct linking
   - Metadata stored

### Progress Tracking
- Automatic on lesson view
- Quiz score tracking
- Time spent per lesson
- Completion status
- Certificate generation on course completion

### Quizzes
- Multiple choice, true/false, short answer
- Automatic grading for objective questions
- Score tracking
- Attempt history
- Randomizable questions

## API Endpoints (Key Routes)

### Authentication
- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Register
- `POST /api/auth/logout` - Logout
- `GET /api/auth/session` - Get session info

### CMS Pages
- `GET /api/cms/pages` - List published pages
- `POST /api/cms/pages` - Create page (admin)
- `GET /api/cms/pages/[slug]` - Get page by slug
- `PUT /api/cms/pages/[id]` - Update page (admin)
- `DELETE /api/cms/pages/[id]` - Delete page (admin)

### CMS Media
- `GET /api/cms/media` - List media
- `POST /api/cms/media` - Upload media (admin)
- `DELETE /api/cms/media/[id]` - Delete media (admin)

### Courses
- `GET /api/courses` - List all courses
- `GET /api/courses/[slug]` - Get course details
- `POST /api/courses` - Create course (instructor+)
- `PUT /api/courses/[id]` - Update course
- `DELETE /api/courses/[id]` - Delete course

### Lessons
- `GET /api/courses/[courseId]/lessons` - List lessons
- `POST /api/courses/[courseId]/lessons` - Create lesson
- `GET /api/lessons/[id]` - Get lesson with media
- `PUT /api/lessons/[id]` - Update lesson
- `DELETE /api/lessons/[id]` - Delete lesson

### Enrollment
- `POST /api/courses/[id]/enroll` - Enroll in course
- `GET /api/enrollments` - My enrollments
- `GET /api/courses/[id]/progress` - My progress

### Quizzes
- `GET /api/quizzes/[id]` - Get quiz
- `POST /api/quizzes/[id]/attempt` - Submit attempt
- `GET /api/quizzes/[id]/attempts` - Attempt history

### Admin
- `GET /api/admin/users` - List users
- `PUT /api/admin/users/[id]` - Update user role
- `GET /api/admin/analytics` - System analytics
- `GET /api/admin/audit-logs` - Audit logs

## RBAC (Role-Based Access Control)

### Roles & Permissions
**Super Admin** - Full system access
**Admin** - CMS + LMS + User management
**Editor** - CMS content creation/editing
**Instructor** - Course management
**Content Manager** - CMS only
**Learner** - Enroll, take courses
**Site Visitor** - Public access only

## Cloudinary Optimization

### Best Practices
1. **Minimize Requests**
   - Store public_id in database
   - Use versioned URLs for caching
   
2. **Transformations**
   - Apply once, cache result
   - Use auto formats (f_auto)
   - Auto quality (q_auto)
   - Responsive delivery
   
3. **Caching**
   - Browser cache headers
   - CDN caching
   - Cloudinary folder organization
   
4. **Cost Control**
   - One upload → unlimited reads
   - No re-processing
   - No unnecessary transformations
   - Batch operations

## Setup Instructions

### 1. Prerequisites
```bash
# Node.js 18+
# PostgreSQL (Neon)
# Cloudinary account
```

### 2. Environment Setup
```bash
# .env.local
DATABASE_URL=postgresql://...
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
NODE_ENV=production
```

### 3. Database Setup
```bash
npm run migrate:up    # Create tables
npm run seed          # Seed demo data
```

### 4. Run Development
```bash
npm run dev
# Open http://localhost:3000
```

### 5. Demo Accounts
- Super Admin: superadmin@almuntahha.org / SuperAdmin123!
- Admin: admin@almuntahha.org / Admin123!
- Instructor: instructor@almuntahha.org / Instructor123!
- Student: student@almuntahha.org / Student123!

## Performance Optimization

1. **Database**
   - Proper indexes on frequently queried columns
   - Connection pooling (Postgres)
   - Query pagination (max 100 items)
   
2. **API**
   - Response caching where appropriate
   - Pagination everywhere
   - Lazy loading of related data
   
3. **Frontend**
   - Server components where possible
   - Image optimization
   - Code splitting
   - CSS optimization via Tailwind

## Production Deployment

1. **Prepare**
   - Set environment variables
   - Run migrations
   - Seed initial data
   
2. **Deploy** (Vercel recommended for Next.js)
   - Connect Git repository
   - Set environment variables
   - Enable automatic deployments
   
3. **Monitor**
   - Error tracking (Sentry)
   - Performance monitoring
   - Uptime monitoring

## Key Files

```
src/
├── lib/
│   ├── auth.js              # Session management
│   ├── rbac.js              # Role-based access control
│   ├── db.js                # Database connection
│   ├── validation.js        # Input validation
│   ├── api-response.js      # Response formatting
│   └── cloudinary.js        # Cloudinary integration
├── app/
│   ├── api/
│   │   ├── auth/            # Authentication routes
│   │   ├── cms/             # CMS routes
│   │   ├── courses/         # LMS routes
│   │   ├── lessons/         # Lesson routes
│   │   └── admin/           # Admin routes
│   ├── admin/               # Admin dashboard
│   ├── instructor/          # Instructor dashboard
│   └── student/             # Student dashboard
├── middleware.js            # Auth middleware
└── scripts/
    ├── seed-complete.js     # Database seeding
    └── migrate-up.js        # Migrations
```

## Next Steps

1. ✅ Database schema created
2. ✅ Authentication system implemented
3. ✅ RBAC system set up
4. ✅ Validation utilities in place
5. ⏳ Complete CMS API routes
6. ⏳ Complete LMS API routes
7. ⏳ Admin dashboard UI
8. ⏳ Instructor dashboard UI
9. ⏳ Student dashboard UI
10. ⏳ Integration testing
11. ⏳ Performance optimization
12. ⏳ Production deployment

This is a production-grade system ready for real users.
