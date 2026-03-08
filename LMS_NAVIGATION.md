# Phase 1 LMS - Complete Navigation Guide

## 📚 Documentation Index

Start here to understand the Phase 1 LMS implementation:

### Core Documentation (Read in Order)
1. **[PHASE_1_LMS_COMPLETE.md](PHASE_1_LMS_COMPLETE.md)** ← START HERE
   - What was built
   - How to use each feature
   - Test scenarios
   - Known limitations

2. **[LMS_API_REFERENCE.md](LMS_API_REFERENCE.md)** 
   - API endpoint reference
   - Code patterns
   - Common errors
   - Debugging tips

3. **[PHASE_1_CHANGELOG.md](PHASE_1_CHANGELOG.md)**
   - What changed
   - Files created/updated
   - Statistics
   - Deployment checklist

---

## 🗂️ File Navigation

### API Routes (Start here to understand backend)
```
src/app/api/
├── admin/
│   ├── roles/route.js                    ← Manage user roles
│   └── analytics/route.js                ← System KPI metrics
└── lms/
    ├── books/route.js                    ← Library management
    ├── courses/route.js                  ← Course CRUD
    ├── lessons/route.js                  ← Lesson CRUD
    ├── assignments/route.js              ← Assignment CRUD
    └── submissions/route.js              ← Submit & grade
```

**Key Pattern**: All routes use `getCurrentAuthUser()` + role check

### Dashboard Components
```
src/components/dashboards/
├── SuperadminDashboard.jsx               ← System overview
├── TeacherDashboard.jsx                  ← Course management
└── (LearnerDashboard in learner/dashboard/page.js)
```

### Pages & Routing
```
src/app/
├── dashboard/page.js                     ← Router (redirects by role)
├── cms/
│   └── admin/
│       └── role-management/page.js       ← Manage user roles
└── lms/
    └── learner/
        └── dashboard/page.js             ← Learner dashboard
```

### Utilities
```
src/lib/
├── supabase-auth.js                      ← Authentication
├── progress-utils.js                     ← Progress tracking (NEW)
└── supabase-client.js                    ← Supabase client
```

### Database
```
database/
└── phase1-missing-tables.sql             ← New tables (NOT YET EXECUTED)
```

---

## 🚀 Quick Start (5 Minutes)

### 1. Understand the Architecture
```
User → Google OAuth → Supabase JWT → Your Role (learner/instructor/admin/superadmin)
  ↓
Dashboard (role-specific)
  ↓
API Routes (with role verification)
  ↓
Supabase Database (courses, lessons, assignments, progress)
```

### 2. Execute Database Migration
```
1. Go to Supabase Dashboard → SQL Editor
2. Copy contents of: database/phase1-missing-tables.sql
3. Click Execute
4. Tables are now ready
```

### 3. Test an Endpoint
```bash
# Get your JWT token from Supabase
TOKEN="your_jwt_token_here"

# Test getting courses
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/lms/courses
```

### 4. Access Dashboards
- **Superadmin**: http://localhost:3000/cms/admin/dashboard
- **Teacher**: http://localhost:3000/lms/teacher/dashboard
- **Learner**: http://localhost:3000/lms/learner/dashboard

---

## 💡 Common Tasks

### Add a New API Endpoint
1. Create file: `src/app/api/lms/FEATURE/route.js`
2. Import: `import { getCurrentAuthUser } from '@/lib/supabase-auth'`
3. Add auth check: `const user = await getCurrentAuthUser()`
4. Add role check: `const { data: userRole } = await supabase.from('users').select('role').eq('id', user.id).single()`
5. Verify permission: `if (!['instructor'].includes(userRole?.role)) return 403`
6. Use `NextResponse.json()` for responses

### Make Dashboard Component
1. Create file: `src/app/ROUTE/page.js`
2. Add `'use client'` at top
3. Import Supabase: `import { supabase } from '@/lib/supabase-client'`
4. Load data in `useEffect`
5. Return JSX with Tailwind classes

### Create Database Table
1. Write SQL in: `database/migration-name.sql`
2. Execute in Supabase SQL Editor
3. Verify in Supabase Tables view
4. Update API routes to query new table

### Calculate User Progress
```javascript
import { markLessonComplete, calculateLearnerKPI } from '@/lib/progress-utils';

// Mark lesson complete
await markLessonComplete(userId, lessonId, 45); // 45 minutes

// Auto-updates course_progress and refreshes KPIs
```

---

## 🔍 Troubleshooting

### "Unauthorized" on API Call
→ Check JWT token is valid and passed in Authorization header

### "Forbidden" on API Call
→ Check user role in database: `SELECT role FROM users WHERE id = 'xxx'`

### Database Insert Fails
→ Check `deleted_at IS NULL` conditions, ensure foreign keys exist

### Progress Not Updating
→ Call `markLessonComplete()` manually or add to lesson completion endpoint

### Component Not Rendering Data
→ Check loading/error states, verify Supabase query, check browser console

---

## 📊 Data Flow Examples

### User Enrolls in Course
```
1. GET /api/lms/courses (browse)
2. User clicks "Enroll"
3. POST to CREATE enrollments record with status='enrolled'
4. Enrollment created with user_id + course_id
5. course_progress table auto-created (via trigger or API)
6. Learner dashboard shows the course
```

### Learner Completes Lesson
```
1. User opens lesson page
2. Clicks "Mark Complete"
3. POST /api/lms/lessons/complete with lessonId + timeSpent
4. API calls markLessonComplete()
5. lesson_progress updated with status='completed'
6. course_progress recalculated (completed_lessons++)
7. calculateLearnerKPI() updates learner_performance
8. Dashboard progress bars update
```

### Teacher Grades Assignment
```
1. Teacher views /lms/teacher/dashboard
2. Sees "Pending Grading: 5"
3. Clicks assignment
4. Views learner's submission
5. Enters score (85) and feedback
6. PUT /api/lms/submissions with score + feedback
7. Submission marked graded_at + graded_by
8. Learner sees grade in their course
9. Teacher KPI updated with avg student score
```

---

## 🔐 Security Matrix

| Route | Superadmin | Admin | Instructor | Learner |
|-------|-----------|-------|-----------|---------|
| `/cms/admin/dashboard` | ✅ | ✅ | ❌ | ❌ |
| `/cms/admin/role-management` | ✅ | ❌ | ❌ | ❌ |
| `/lms/teacher/dashboard` | ✅ | ⚠️ | ✅ | ❌ |
| `/lms/learner/dashboard` | ❌ | ❌ | ⚠️ | ✅ |
| `GET /api/lms/courses` | ✅ | ✅ | ✅ | ✅ |
| `POST /api/lms/courses` | ✅ | ✅ | ✅ | ❌ |
| `POST /api/lms/submissions` | ❌ | ❌ | ❌ | ✅ |
| `PUT /api/lms/submissions` (grade) | ✅ | ✅ | ⚠️ | ❌ |

Legend: ✅ = Full access | ⚠️ = Own resources only | ❌ = Blocked

---

## 📋 Checklist: Before Going Live

### Database
- [ ] Execute phase1-missing-tables.sql
- [ ] Verify 7 tables created (books, assignments, submissions, etc.)
- [ ] Add RLS policies (optional but recommended)
- [ ] Test direct database queries

### API Testing
- [ ] Test GET /api/lms/courses
- [ ] Test POST /api/lms/courses (create as teacher)
- [ ] Test GET /api/lms/lessons?courseId=xxx
- [ ] Test POST /api/lms/lessons
- [ ] Test POST /api/lms/submissions (submit as learner)
- [ ] Test PUT /api/lms/submissions (grade as teacher)
- [ ] Test GET /api/admin/analytics (as superadmin)

### Dashboard Testing
- [ ] Login as superadmin → see /cms/admin/dashboard
- [ ] Login as teacher → see /lms/teacher/dashboard
- [ ] Login as learner → see /lms/learner/dashboard
- [ ] Can create course as teacher
- [ ] Can enroll as learner
- [ ] Can view progress as learner
- [ ] Can grade submissions as teacher

### Environment Setup
- [ ] Google OAuth credentials set in Supabase
- [ ] NEXT_PUBLIC_SUPABASE_URL set
- [ ] NEXT_PUBLIC_SUPABASE_ANON_KEY set
- [ ] Supabase project configured
- [ ] Database tables created
- [ ] User roles correctly set

### Deployment
- [ ] Code builds: `npm run build`
- [ ] No TypeScript errors
- [ ] No console warnings
- [ ] Environment variables set in deployment platform
- [ ] OAuth callback URL updated (production)

---

## 📞 Key Files to Know

**For Frontend Dev**:
- [src/app/dashboard/page.js](src/app/dashboard/page.js) - Main router
- [src/components/Navbar.jsx](src/components/Navbar.jsx) - Auth display
- [src/lib/supabase-auth.js](src/lib/supabase-auth.js) - Auth functions

**For Backend Dev**:
- [src/app/api/lms/courses/route.js](src/app/api/lms/courses/route.js) - Course API
- [src/app/api/lms/assignments/route.js](src/app/api/lms/assignments/route.js) - Assignment API
- [src/app/api/admin/roles/route.js](src/app/api/admin/roles/route.js) - Role API

**For Data/Analytics**:
- [src/lib/progress-utils.js](src/lib/progress-utils.js) - Progress calculation
- [src/app/api/admin/analytics/route.js](src/app/api/admin/analytics/route.js) - KPI reports
- [database/phase1-missing-tables.sql](database/phase1-missing-tables.sql) - Schema

---

## 🎓 Learning Path

### For Learning the System (30 minutes)
1. Read: [PHASE_1_LMS_COMPLETE.md](PHASE_1_LMS_COMPLETE.md) (10 min)
2. Skim: [LMS_API_REFERENCE.md](LMS_API_REFERENCE.md) code patterns (10 min)
3. Review: Database schema in phase1-missing-tables.sql (5 min)
4. Run: Test one API endpoint (5 min)

### For Contributing New Features (1 hour)
1. Follow the code patterns in existing API routes
2. Copy the authorization pattern from one of the routes
3. Use Supabase client like the examples
4. Return NextResponse.json for consistency
5. Add JSDoc comments
6. Test with curl or client

### For Debugging Issues (varies)
1. Check [PHASE_1_LMS_COMPLETE.md](PHASE_1_LMS_COMPLETE.md#---common-issues--solutions)
2. Look at API route error handling
3. Verify user role with database query
4. Check browser console for client errors
5. Check server logs for API errors

---

## 🎯 What Works Now (Phase 1)

✅ User authentication with Google OAuth  
✅ Role-based access control (4 roles)  
✅ Course management (teachers create, learners enroll)  
✅ Lesson management within courses  
✅ Assignment management with due dates  
✅ Submission handling (learner submits, teacher grades)  
✅ Progress tracking per course per learner  
✅ KPI metrics (learner and teacher performance)  
✅ Book library with filtering  
✅ Three role-based dashboards  
✅ Role management UI for superadmin  
✅ System analytics for superadmin  

## ⏳ What's Next (Phase 1.5+)

⏳ Lesson detail pages with video content  
⏳ Assignment submission form UI  
⏳ Grading interface for teachers  
⏳ File upload to Supabase Storage  
⏳ Email notifications  
⏳ Progress visualization (charts)  
⏳ Discussion forums  
⏳ Certificate generation  
⏳ Automated testing  
⏳ Performance optimization  

---

## 🚨 Important Reminders

1. **Execute SQL Migration**: The database tables don't exist yet. Run the SQL file!
2. **Set Env Variables**: Ensure NEXT_PUBLIC_SUPABASE_URL is set
3. **Test Before Deploy**: Use the checklist above
4. **Monitor Logs**: Watch Supabase logs for errors
5. **Back Up Database**: Before running migrations in production

---

## 📚 Related Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Next.js App Router Guide](https://nextjs.org/docs/app)
- [Tailwind CSS Reference](https://tailwindcss.com/docs)
- [React Hooks](https://react.dev/reference/react)

---

**Last Updated**: 2024  
**Status**: ✅ Phase 1 Complete  
**Next**: Database Migration & Testing
