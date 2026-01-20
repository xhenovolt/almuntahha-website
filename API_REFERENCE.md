# API Reference - Al-Muntahha CMS + LMS

## Base URL
- Development: `http://localhost:3000`
- Production: `https://almuntahha.org`

## Authentication

All authenticated endpoints require:
- `session_id` cookie (automatically sent)
- `x-csrf-token` header for state-changing requests

### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@almuntahha.org",
  "password": "SecurePassword123!"
}
```

Response:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "id": 1,
    "email": "user@almuntahha.org",
    "firstName": "Ahmed",
    "lastName": "Ali",
    "avatarUrl": null,
    "role": "learner"
  },
  "timestamp": "2026-01-20T10:30:00Z"
}
```

### Register
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "newuser@almuntahha.org",
  "password": "SecurePassword123!",
  "passwordConfirm": "SecurePassword123!",
  "firstName": "Fatima",
  "lastName": "Hassan"
}
```

### Check Session
```http
GET /api/auth/session
```

Response:
```json
{
  "success": true,
  "message": "Session active",
  "data": {
    "id": 1,
    "email": "user@almuntahha.org",
    "role": "learner",
    "permissions": ["view_courses", "view_cms_pages"],
    "language": "en"
  },
  "timestamp": "2026-01-20T10:30:00Z"
}
```

### Logout
```http
POST /api/auth/logout
```

## CMS Endpoints

### List Pages
```http
GET /api/cms/pages?page=1&limit=20&search=about&lang=en
```

Query Parameters:
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20, max: 100)
- `search` - Search in title and content
- `lang` - Language code (en, ar)

Response:
```json
{
  "success": true,
  "message": "Pages retrieved successfully",
  "data": {
    "items": [
      {
        "id": "uuid",
        "slug": "about-us",
        "title_en": "About Us",
        "title_ar": "عن المنتهى",
        "excerpt_en": "Learn about our mission",
        "featured_image_url": "https://...",
        "status": "published",
        "view_count": 142,
        "created_at": "2026-01-15T10:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 5,
      "pages": 1
    }
  },
  "timestamp": "2026-01-20T10:30:00Z"
}
```

### Get Page by Slug
```http
GET /api/cms/pages/about-us?lang=en
```

### Create Page (Admin Only)
```http
POST /api/cms/pages
Content-Type: application/json
X-CSRF-Token: token_value

{
  "titleEn": "New Page",
  "titleAr": "صفحة جديدة",
  "contentEn": "<p>Page content...</p>",
  "contentAr": "<p>محتوى الصفحة...</p>",
  "excerptEn": "Short description",
  "excerptAr": "وصف قصير",
  "status": "draft",
  "visibility": "public"
}
```

### Update Page (Admin Only)
```http
PUT /api/cms/pages/[id]
Content-Type: application/json
X-CSRF-Token: token_value

{
  "titleEn": "Updated Title",
  "titleAr": "عنوان محدث",
  ...
}
```

### Delete Page (Admin Only)
```http
DELETE /api/cms/pages/[id]
X-CSRF-Token: token_value
```

## Course Endpoints

### List Courses
```http
GET /api/courses?page=1&limit=20&search=islam&category=id
```

Response:
```json
{
  "success": true,
  "message": "Courses retrieved successfully",
  "data": {
    "items": [
      {
        "id": "uuid",
        "slug": "intro-to-islam",
        "title_en": "Introduction to Islam",
        "title_ar": "مقدمة إلى الإسلام",
        "description_en": "Learn basics of Islam...",
        "description_ar": "تعرف على أساسيات الإسلام...",
        "featured_image_url": "https://...",
        "instructor_id": 2,
        "status": "published",
        "student_count": 45,
        "avg_rating": 4.5,
        "created_at": "2026-01-10T10:00:00Z"
      }
    ],
    "pagination": { ... }
  }
}
```

### Get Course Details
```http
GET /api/courses/intro-to-islam
```

### Create Course (Instructor+)
```http
POST /api/courses
Content-Type: application/json
X-CSRF-Token: token_value

{
  "titleEn": "Islamic History",
  "titleAr": "التاريخ الإسلامي",
  "descriptionEn": "Learn Islamic history...",
  "descriptionAr": "تعرف على التاريخ الإسلامي...",
  "categoryId": "category-uuid",
  "featuredImageUrl": "https://..."
}
```

### Enroll in Course
```http
POST /api/courses/[id]/enroll
X-CSRF-Token: token_value
```

Response:
```json
{
  "success": true,
  "message": "Enrolled successfully",
  "data": {
    "enrollmentId": "uuid",
    "courseId": "uuid",
    "enrolledAt": "2026-01-20T10:30:00Z"
  }
}
```

### Get My Enrollments
```http
GET /api/enrollments?page=1&limit=20
```

## Lesson Endpoints

### List Course Lessons
```http
GET /api/courses/[courseId]/lessons?page=1&limit=50
```

Response:
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "uuid",
        "title_en": "Introduction",
        "title_ar": "المقدمة",
        "order": 1,
        "status": "published",
        "media": [
          {
            "type": "video_url",
            "provider": "youtube",
            "url": "https://youtube.com/watch?v=...",
            "thumbnailUrl": "https://..."
          }
        ],
        "createdAt": "2026-01-10T10:00:00Z"
      }
    ]
  }
}
```

### Get Lesson Details
```http
GET /api/lessons/[id]
```

### Create Lesson (Instructor+)
```http
POST /api/courses/[courseId]/lessons
Content-Type: application/json
X-CSRF-Token: token_value

{
  "titleEn": "Lesson 1",
  "titleAr": "الدرس 1",
  "contentEn": "Lesson content...",
  "contentAr": "محتوى الدرس...",
  "order": 1,
  "media": [
    {
      "type": "video_url",
      "provider": "youtube",
      "url": "https://youtube.com/watch?v=..."
    },
    {
      "type": "document_url",
      "url": "https://example.com/document.pdf"
    }
  ]
}
```

### Update Lesson (Instructor+)
```http
PUT /api/lessons/[id]
Content-Type: application/json
X-CSRF-Token: token_value

{
  "titleEn": "Updated Title",
  ...
}
```

### Mark Lesson Complete
```http
POST /api/lessons/[id]/complete
X-CSRF-Token: token_value
```

## Quiz Endpoints

### Get Quiz
```http
GET /api/quizzes/[id]
```

Response:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "title": "Quiz 1",
    "description": "Test your knowledge...",
    "passingScore": 70,
    "timeLimit": 30,
    "questions": [
      {
        "id": "uuid",
        "text": "What is Islam?",
        "type": "multiple_choice",
        "options": [
          { "id": "1", "text": "A religion" },
          { "id": "2", "text": "A culture" },
          { "id": "3", "text": "A philosophy" }
        ]
      }
    ]
  }
}
```

### Submit Quiz Attempt
```http
POST /api/quizzes/[id]/attempt
Content-Type: application/json
X-CSRF-Token: token_value

{
  "answers": [
    {
      "questionId": "uuid",
      "answerId": "1"
    }
  ]
}
```

Response:
```json
{
  "success": true,
  "message": "Quiz submitted successfully",
  "data": {
    "attemptId": "uuid",
    "score": 85,
    "passingScore": 70,
    "passed": true,
    "completedAt": "2026-01-20T10:30:00Z"
  }
}
```

### Get Quiz Attempts
```http
GET /api/quizzes/[id]/attempts
```

## Media Endpoints

### Upload Media (Admin)
```http
POST /api/cms/media
Content-Type: multipart/form-data
X-CSRF-Token: token_value

{
  "file": <binary>,
  "altTextEn": "Image description",
  "altTextAr": "وصف الصورة",
  "type": "image"
}
```

Response:
```json
{
  "success": true,
  "message": "Media uploaded successfully",
  "data": {
    "id": "uuid",
    "url": "https://res.cloudinary.com/...",
    "cloudinaryPublicId": "almuntahha/...",
    "mimeType": "image/jpeg",
    "fileSize": 102400,
    "createdAt": "2026-01-20T10:30:00Z"
  }
}
```

### Get Media Library
```http
GET /api/cms/media?page=1&limit=20&type=image
```

## Admin Endpoints

### List Users (Admin Only)
```http
GET /api/admin/users?page=1&limit=50&role=learner&search=ahmed
```

Response:
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": 1,
        "email": "user@almuntahha.org",
        "firstName": "Ahmed",
        "lastName": "Ali",
        "role": "learner",
        "status": "active",
        "createdAt": "2026-01-10T10:00:00Z",
        "lastLoginAt": "2026-01-20T10:00:00Z"
      }
    ],
    "pagination": { ... }
  }
}
```

### Update User Role (Admin Only)
```http
PUT /api/admin/users/[id]
Content-Type: application/json
X-CSRF-Token: token_value

{
  "role": "instructor",
  "status": "active"
}
```

### Get System Analytics (Admin Only)
```http
GET /api/admin/analytics
```

Response:
```json
{
  "success": true,
  "data": {
    "totalUsers": 250,
    "totalCourses": 15,
    "totalEnrollments": 450,
    "activeSessionsToday": 42,
    "avgSessionDuration": "45 mins",
    "topCourses": [
      {
        "courseId": "uuid",
        "title": "Intro to Islam",
        "enrollments": 120
      }
    ]
  }
}
```

### Get Audit Logs (Admin Only)
```http
GET /api/admin/audit-logs?page=1&limit=100&action=CREATE_COURSE
```

## Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "message": "Validation failed",
  "details": {
    "errors": {
      "email": "Invalid email format",
      "password": "Password must be at least 8 characters"
    }
  }
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "message": "Authentication required",
  "details": null
}
```

### 403 Forbidden
```json
{
  "success": false,
  "message": "Admin access required",
  "details": null
}
```

### 404 Not Found
```json
{
  "success": false,
  "message": "Course not found",
  "details": null
}
```

### 429 Too Many Requests
```json
{
  "success": false,
  "message": "Too many requests. Please try again later.",
  "retryAfter": 60
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "message": "Internal Server Error",
  "details": null
}
```

## Rate Limiting

- **Login**: 5 attempts per 15 minutes per IP
- **Registration**: 10 attempts per hour per IP
- **API**: 100 requests per minute per user (except admin)

Rate limit headers:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 99
X-RateLimit-Reset: 1642776661
```

## CORS Headers

All responses include:
```
Access-Control-Allow-Origin: https://almuntahha.org
Access-Control-Allow-Credentials: true
Access-Control-Allow-Methods: GET, POST, PUT, DELETE, PATCH
Access-Control-Allow-Headers: Content-Type, X-CSRF-Token
```

## Pagination

Standard pagination parameters:
- `page` - Page number (1-based, default: 1)
- `limit` - Items per page (default: 20, max: 100)

Response includes:
```json
{
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "pages": 8,
    "hasMore": true
  }
}
```

## Sorting

Query parameter: `sort=field:asc` or `sort=field:desc`

Example:
```
GET /api/courses?sort=created_at:desc&sort=title_en:asc
```

## Filtering

Use query parameters for filters:
```
GET /api/courses?status=published&instructor_id=2&min_rating=4.0
```

## Timestamps

All timestamps use ISO 8601 format:
```
"2026-01-20T10:30:00Z"
```

## Field Formats

### Email
- Standard email format
- Case-insensitive storage
- Always lowercase in responses

### Passwords
- Minimum 8 characters
- At least one uppercase letter
- At least one number
- Never transmitted in responses

### Slugs
- Lowercase alphanumeric
- Hyphens allowed
- Unique per type (page, course, etc.)

### UUIDs
- Format: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`
- Used for most IDs

---

For more information, see [IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md)
