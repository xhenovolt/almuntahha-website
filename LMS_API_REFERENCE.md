# Phase 1 LMS - Quick Developer Reference

## API Endpoints Summary

### Authentication (Pre-existing)
```
GET    /api/auth/user          Get current user
POST   /api/auth/login         Email/password login
POST   /api/auth/register      Create account
POST   /api/auth/logout        Sign out
GET    /auth/callback          OAuth redirect (Google)
```

### Admin APIs
```
GET    /api/admin/roles        List all users with roles
PUT    /api/admin/roles        Update user role (superadmin only)
GET    /api/admin/analytics    System-wide KPI metrics
```

### Courses (Teachers)
```
GET    /api/lms/courses        Fetch courses (published or user's own)
POST   /api/lms/courses        Create new course
PUT    /api/lms/courses?id=    Update course
DELETE /api/lms/courses?id=    Soft delete course
```

### Lessons (Teachers & Learners)
```
GET    /api/lms/lessons?courseId=xxx      Fetch course lessons
GET    /api/lms/lessons?lessonId=xxx      Fetch single lesson
POST   /api/lms/lessons                   Create lesson
PUT    /api/lms/lessons?lessonId=xxx      Update lesson
DELETE /api/lms/lessons?lessonId=xxx      Delete lesson
```

### Assignments (Teachers)
```
GET    /api/lms/assignments?courseId=xxx  Fetch assignments
POST   /api/lms/assignments               Create assignment
PUT    /api/lms/assignments?id=xxx        Update assignment
DELETE /api/lms/assignments?id=xxx        Delete assignment
```

### Submissions (Learners & Teachers)
```
GET    /api/lms/submissions?assignmentId=xxx  Get submissions (teacher sees all, learner sees own)
POST   /api/lms/submissions                   Submit work (learner)
PUT    /api/lms/submissions?id=xxx            Grade submission (teacher)
DELETE /api/lms/submissions?id=xxx            Delete submission
```

### Books (Library)
```
GET    /api/lms/books?published=true      Browse published books
GET    /api/lms/books?category=xxx        Filter by category
POST   /api/lms/books                     Upload book (teacher)
PUT    /api/lms/books?id=xxx              Update book
DELETE /api/lms/books?id=xxx              Delete book
```

---

## Common Code Patterns

### Import Statements
```javascript
// For API routes
import { getCurrentAuthUser } from '@/lib/supabase-auth';
import { supabase } from '@/lib/supabase-client';
import { NextResponse } from 'next/server';

// For components
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase-client';
```

### Authorization Pattern (All API Routes)
```javascript
export async function POST(request) {
  try {
    const user = await getCurrentAuthUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user role
    const { data: userRole } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    const isTeacher = ['instructor', 'admin', 'super_admin'].includes(userRole?.role);
    if (!isTeacher) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Your logic here
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

### Dashboard Component Pattern
```javascript
'use client';

import { useEffect, useState } from 'react';
import { getCurrentAuthUser } from '@/lib/supabase-auth';
import { supabase } from '@/lib/supabase-client';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const user = await getCurrentAuthUser();
      if (!user) {
        window.location.href = '/lms/auth/login';
        return;
      }

      const { data, error } = await supabase
        .from('table_name')
        .select('*')
        .eq('user_id', user.id);

      if (error) throw error;
      setData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return <div>{/* Your UI */}</div>;
}
```

---

## Testing Endpoints

### Using cURL
```bash
# GET courses
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  http://localhost:3000/api/lms/courses

# POST create course
curl -X POST \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "titleEn": "Course Name",
    "descriptionEn": "Description"
  }' \
  http://localhost:3000/api/lms/courses
```

### Using JavaScript
```javascript
const response = await fetch('/api/lms/courses', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});
const data = await response.json();
console.log(data);
```

---

## Component Usage

### Use SuperadminDashboard
```javascript
import SuperadminDashboard from '@/components/dashboards/SuperadminDashboard';

export default function AdminPage() {
  return <SuperadminDashboard />;
}
```

### Use TeacherDashboard
```javascript
import TeacherDashboard from '@/components/dashboards/TeacherDashboard';

export default function TeacherPage() {
  return <TeacherDashboard />;
}
```

### Use LearnerDashboard (via page)
```javascript
// Already set up at /lms/learner/dashboard
// Just visit the route directly
```

---

## Utility Functions

### Progress Utilities
```javascript
import {
  updateCourseProgress,
  markLessonComplete,
  calculateLearnerKPI,
  calculateTeacherKPI
} from '@/lib/progress-utils';

// Mark lesson as complete
await markLessonComplete(userId, lessonId, timeSpentMinutes);

// Update course progress (auto-calculated)
await updateCourseProgress(userId, courseId);

// Calculate learner KPIs
await calculateLearnerKPI(userId);

// Calculate teacher KPIs
await calculateTeacherKPI(teacherId);
```

---

## Database Tables Quick Reference

### Users
```sql
users(
  id UUID,
  email VARCHAR,
  role VARCHAR (super_admin|admin|instructor|learner),
  first_name VARCHAR,
  last_name VARCHAR,
  created_at TIMESTAMP
)
```

### Courses
```sql
courses(
  id UUID,
  title_en VARCHAR,
  title_ar VARCHAR,
  slug VARCHAR (unique),
  primary_instructor_id UUID,
  status VARCHAR (draft|published),
  created_at TIMESTAMP,
  deleted_at TIMESTAMP
)
```

### Lessons
```sql
lessons(
  id UUID,
  course_id UUID,
  title_en VARCHAR,
  title_ar VARCHAR,
  content TEXT,
  order INTEGER,
  status VARCHAR,
  estimated_minutes INTEGER,
  created_by UUID,
  created_at TIMESTAMP,
  deleted_at TIMESTAMP
)
```

### Assignments
```sql
assignments(
  id UUID,
  course_id UUID,
  title_en VARCHAR,
  due_date TIMESTAMP,
  max_score INTEGER,
  created_by UUID,
  created_at TIMESTAMP,
  deleted_at TIMESTAMP
)
```

### Submissions
```sql
submissions(
  id UUID,
  assignment_id UUID,
  learner_id UUID,
  submission_text TEXT,
  file_url VARCHAR,
  submitted_at TIMESTAMP,
  score INTEGER,
  feedback_en TEXT,
  graded_by UUID,
  graded_at TIMESTAMP,
  is_late BOOLEAN
)
```

### Course Progress
```sql
course_progress(
  id UUID,
  learner_id UUID,
  course_id UUID,
  completed_lessons INTEGER,
  overall_progress_percentage INTEGER,
  time_spent_minutes INTEGER,
  average_score INTEGER,
  status VARCHAR (enrolled|in_progress|completed),
  completion_date TIMESTAMP,
  created_at TIMESTAMP
)
```

---

## Role-Based Access Matrix

| Feature | Learner | Instructor | Admin | Super Admin |
|---------|---------|-----------|-------|------------|
| Browse courses | ✅ | ✅ | ✅ | ✅ |
| Enroll course | ✅ | - | - | - |
| View own progress | ✅ | - | - | - |
| Create course | - | ✅ | ✅ | ✅ |
| Manage own courses | - | ✅ | ✅ | ✅ |
| Manage all courses | - | - | ✅ | ✅ |
| Submit assignment | ✅ | - | - | - |
| Grade assignments | - | ✅ | ✅ | ✅ |
| View all users | - | - | ✅ | ✅ |
| Manage roles | - | - | - | ✅ |
| View analytics | - | - | ✅ | ✅ |

---

## Error Codes

| Code | Meaning |
|------|---------|
| 400 | Bad Request (missing required fields) |
| 401 | Unauthorized (not authenticated) |
| 403 | Forbidden (lacks permission) |
| 404 | Not Found (resource doesn't exist) |
| 500 | Server Error (unexpected error) |

---

## Performance Tips

1. **Use query parameters** for filtering: `?courseId=xxx&published=true`
2. **Limit results**: `?limit=20&offset=0` for pagination
3. **Cache user role**: Store in localStorage after first fetch
4. **Lazy load**: Use React Suspense for dashboard components
5. **Batch updates**: Update multiple KPIs in background job

---

## Debugging

### Check Authentication
```javascript
const user = await getCurrentAuthUser();
console.log('Current user:', user);
```

### Check Role
```javascript
const { data: role } = await supabase
  .from('users')
  .select('role')
  .eq('id', user.id)
  .single();
console.log('User role:', role);
```

### Check API Response
```javascript
const response = await fetch('/api/lms/courses');
console.log('Status:', response.status);
console.log('Data:', await response.json());
```

### Enable Supabase Logs
```javascript
// In development
supabase.auth.onAuthStateChange((event, session) => {
  console.log('Auth event:', event, session);
});
```

---

## File Structure for New Features

When adding new features, follow this structure:

```
Feature: Books
├── API: src/app/api/lms/books/route.js
├── Component: src/components/Library.jsx
├── Page: src/app/lms/library/page.js
├── Utils: src/lib/book-utils.js (if needed)
└── Types: (optional) types/book.ts
```

**Always**:
1. Add authorization check
2. Handle errors with NextResponse.json
3. Use getCurrentAuthUser() instead of session cookies
4. Log errors to console
5. Return consistent response format
6. Add JSDoc comments to functions
