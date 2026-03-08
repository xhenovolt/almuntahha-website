
# Al-Muntahha LMS Complete Implementation Guide

## 📋 System Overview

This document provides a comprehensive guide to the Al-Muntahha Learning Management System (LMS), a scalable platform for Islamic education supporting 100-1000+ simultaneous learners.

**Key Features:**
- Multi-role system (Owner, Teacher, Learner, Admin, Parent)
- Complete lesson management with PDF, video, and voice note support
- Real-time progress tracking and KPI analytics
- Automatic learner grouping by proficiency level
- Payment integration with Munopay
- Cloud media storage with Cloudinary
- Private and group communication

---

## 🚀 Quick Start: Setup Instructions

### Step 1: Supabase Database Setup

#### 1.1 Create Supabase Project
1. Go to https://supabase.com and sign in
2. Create a new project: **Al-Muntahha-LMS**
3. Wait for the project to be ready
4. Note your credentials (shown in Project Keys):
   - **NEXT_PUBLIC_SUPABASE_URL**: Your project URL
   - **NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY**: Anon key

#### 1.2 Upload Database Schema

The schema file is located at: `/database/lms-schema.sql`

**Upload via Supabase Dashboard:**
1. Go to your Supabase project → **SQL Editor**
2. Click **New Query**
3. Paste the entire contents of `lms-schema.sql`
4. Click **Run**
5. Verify no errors appear

**Alternative: Upload via psql CLI**
```bash
# Get your database URL from Supabase settings
psql "postgresql://postgres.[project-id]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres" < database/lms-schema.sql
```

#### 1.3 Verify Schema Creation
After uploading, verify all tables were created:
1. Go to **Table Editor** in Supabase
2. You should see these tables:
   - users, learners, teachers
   - classes, class_enrollments
   - books, chapters, lessons
   - lesson_assignments
   - progress, assignments
   - voice_notes, media
   - performance_analytics
   - learner_groups
   - payments, notifications, messages
   - and more...

---

### Step 2: Environment Configuration

#### 2.1 Update .env.local

```dotenv
# Supabase LMS Database (PRIMARY)
NEXT_PUBLIC_SUPABASE_URL=https://ufnejamcgksoaoiymnuc.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=sb_publishable_cSl73Ed3Qdv0OG3Cb3T2-Q_aTlsJXBU
SUPABASE_SERVICE_ROLE_KEY=[Get from Supabase Settings > API]
SUPABASE_DB_URL=postgresql://postgres.ufnejamcgksoaoiymnuc:YOUR_PASSWORD@aws-1-us-west-1.pooler.supabase.com:6543/postgres

# Cloudinary Media Storage
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=almuntahha_cloud
NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=almuntahha_preset
CLOUDINARY_API_KEY=[Get from Cloudinary Dashboard]
CLOUDINARY_API_SECRET=[Get from Cloudinary Dashboard]

# Existing Neon Database (Website CMS only)
DATABASE_URL=postgresql://neondb_owner:npg_r54DEeBGKWSc@ep-royal-tree-ahwtoiaj-pooler.c-3.us-east-1.aws.neon.tech/muntaha?sslmode=require

# Payment Gateway
MUNOPAY_API_KEY=Mp_key-091143e30ba5c8d5c3bcfe924c1ebbb0-X
MUNOPAY_WEBHOOK_SECRET=2900e03a57bfbeecfa7195f1
MUNOPAY_API_URL=https://payments.munopay.com/api/v1/deposit
```

#### 2.2 Cloudinary Setup

1. Create Cloudinary account at https://cloudinary.com
2. Go to Dashboard and note:
   - Cloud Name
   - API Key
   - API Secret
3. Create Unsigned Upload Preset:
   - Settings → Upload → Add upload preset
   - Name: `almuntahha_preset`
   - Signing Mode: Unsigned
   - Folder: `almuntahha-lms`
4. Update .env.local with these credentials

---

### Step 3: Install Dependencies

```bash
npm install
```

All dependencies are already in `package.json`, including:
- `@supabase/supabase-js` - Database client
- `cloudinary` - Media storage

---

### Step 4: Run Development Server

```bash
npm run dev
```

Visit: http://localhost:3000

---

## 📚 Database Schema Overview

### Core Tables

#### **users**
- Stores user accounts (Owner, Teacher, Learner, Admin, Parent)
- Fields: email, role, language_preference, is_active, etc.

#### **learners**
- Extends user table with learner-specific data
- Fields: guardian_info, admission_date, proficiency_level

#### **teachers**
- Extends user table with teacher-specific data
- Fields: specialization, qualification, experience_years

#### **classes**
- Learning groups managed by teachers
- Fields: name, level, max_students, schedule_json

#### **books**
- Islamic curriculum (Quran, Hadith, Fiqh, Aqidah, etc.)
- Fields: title, book_type, total_chapters, language

#### **chapters**
- Subdivisions of books
- Fields: chapter_number, title, content_text

#### **lessons**
- Individual learning units with content
- Fields: content_type (text/pdf/video/audio), content_url, youtube_video_id

#### **progress**
- Tracks learner progress on each lesson
- Fields: status, completion_percentage, manual_score, auto_score

#### **assignments**
- Learner submissions for homework/assessments
- Fields: submission_type, marks_obtained, is_graded

#### **performance_analytics**
- Aggregated KPIs: completion %, average score, proficiency level

#### **payments**
- Subscription tracking (10K UGX/month)
- Fields: amount, payment_status, subscription_month/year

#### **learner_groups**
- Auto-grouped learners by proficiency level
- Fields: proficiency_level, class_id, book_id

---

## 🔐 Authentication & RBAC

### Role Permissions

| Role | Permissions |
|------|-------------|
| **Owner** | All admin functions, modify system settings |
| **Admin** | Manage users, view all analytics, process payments |
| **Teacher** | Upload lessons, mark progress, grade assignments, create groups |
| **Learner** | View lessons, submit assignments, track progress |
| **Parent** | View child's progress and lessons |

### Authentication Flow

```javascript
// Register
POST /api/lms/auth/register
{
  email, password, firstName, lastName, role,
  phoneNumber, guardianName, dateOfBirth, etc.
}

// Login
POST /api/lms/auth/login
{ email, password }

// Get current user
const user = await getCurrentUser();
```

---

## 🎯 API Endpoints Reference

### Authentication
- `POST /api/lms/auth/register` - Register new user
- `POST /api/lms/auth/login` - Login user
- `POST /api/lms/auth/logout` - Logout

### Classes
- `GET /api/lms/classes` - Get all classes
- `POST /api/lms/classes` - Create class
- `GET /api/lms/classes/[id]` - Get class details
- `PUT /api/lms/classes/[id]` - Update class

### Lessons
- `GET /api/lms/lessons?bookId=X` - Get lessons for a book
- `POST /api/lms/lessons` - Create lesson
- `PUT /api/lms/lessons/[id]` - Update lesson
- `DELETE /api/lms/lessons/[id]` - Delete lesson

### Progress
- `GET /api/lms/progress?learnerId=X` - Get learner progress
- `POST /api/lms/progress` - Mark lesson progress
- `PUT /api/lms/progress` - Update progress (grade)

### Assignments
- `GET /api/lms/assignments` - Get assignments
- `POST /api/lms/assignments/submit` - Submit assignment
- `PUT /api/lms/assignments/grade` - Grade assignment

### Media
- `POST /api/lms/media/upload` - Track uploaded media
- Voice notes automatically tracked via media upload

### Analytics
- `GET /api/lms/analytics?type=learner&id=X` - Get learner analytics
- `GET /api/lms/analytics?type=class&id=X` - Get class analytics
- `POST /api/lms/analytics/learner-groups` - Auto-group learners

---

## 🖥️ Frontend Components

### Available LMS Components

#### **AdminDashboard**
```jsx
import AdminDashboard from '@/components/lms/AdminDashboard';
<AdminDashboard />
```

#### **TeacherDashboard**
```jsx
import TeacherDashboard from '@/components/lms/TeacherDashboard';
<TeacherDashboard />
```

#### **LearnerDashboard**
```jsx
import LearnerDashboard from '@/components/lms/LearnerDashboard';
<LearnerDashboard />
```

#### **MediaUploader**
```jsx
import { MediaUploader, VoiceNoteRecorder } from '@/components/lms/MediaUploader';

// File upload
<MediaUploader 
  fileType="pdf"
  onUploadComplete={(data) => console.log(data)}
  lessonId={lesson.id}
/>

// Voice note recording
<VoiceNoteRecorder 
  onRecordComplete={(data) => console.log(data)}
  lessonId={lesson.id}
/>
```

---

## 📊 Progress Tracking & Analytics

### KPI Calculation

The system automatically calculates:
1. **Completion Percentage** - % of lessons completed
2. **Average Score** - Mean of all assignment/quiz scores
3. **Proficiency Level** - beginner/intermediate/advanced based on formula:
   ```
   score = (completion % × 0.6) + (average score × 0.4)
   ```
4. **Time Spent** - Total hours engaged with content
5. **Ranking** - Position within class/book

### Running Analytics Functions

```javascript
import { 
  updateLearnerKPIs, 
  autoGroupLearners, 
  calculateClassRanking,
  generateLearnerReport 
} from '@/lib/progress-analytics';

// Update KPIs for a learner
await updateLearnerKPIs(learnerId);

// Auto-group learners by proficiency
await autoGroupLearners(classId);

// Calculate rankings
await calculateClassRanking(classId);

// Generate detailed report
const report = await generateLearnerReport(learnerId);
```

---

## 💾 Cloudinary Media Management

### Supported File Types
- **PDFs**: Lesson materials, books
- **Images**: Visual content, profile photos
- **Videos**: Either hosted on YouTube (linked) or uploaded to Cloudinary
- **Audio**: Voice notes, pronunciation guides

### Upload Example

```javascript
import { MediaUploader } from '@/components/lms/MediaUploader';

<MediaUploader 
  fileType="pdf"
  maxSizeMB={100}
  lessonId={lesson.id}
  onUploadComplete={(media) => {
    console.log('Uploaded:', media.cloudinary_url);
  }}
/>
```

### Cloudinary API Functions

```javascript
import {
  uploadPDF,
  uploadImage,
  uploadVideo,
  uploadVoiceNote,
  deleteFile,
  getVideoStreamUrl
} from '@/lib/cloudinary-media';

// Upload video
const result = await uploadVideo(file, 'lesson-video.mp4');

// Get optimized stream URL
const url = getVideoStreamUrl(result.publicId, 'auto');

// Delete file
await deleteFile(publicId, 'video');
```

---

## 💳 Payment Integration

### Payment Flow

```javascript
import { recordPayment } from '@/lib/supabase-client';

// Record payment
const payment = await recordPayment({
  learner_id: learnerId,
  amount: 10000, // UGX
  currency: 'UGX',
  payment_method: 'mobile_money',
  subscription_month: 3,
  subscription_year: 2025,
  payment_status: 'active',
  transaction_id: 'MUNO12345'
});

// Update learner status
await updateLearnerProfile(learnerId, {
  is_enrolled: true,
  enrollment_end_date: ...
});
```

### Monthly Subscription (10K UGX)
- Automatically tracked in `payments` table
- Status updates trigger learner access control
- Allows for monthly billing cycles and reports

---

## 🔄 Workflow Examples

### Teacher Creating & Assigning a Lesson

```javascript
// 1. Create lesson
const lesson = await submitLesson({
  bookId: book.id,
  chapterId: chapter.id,
  title: 'Introduction to Fiqh',
  contentType: 'pdf',
  contentUrl: cloudinaryUrl,
  hasAssignment: true
});

// 2. Assign to class
await assignLessonToClass(lesson.id, class.id);

// 3. Upload assignment rubric
await uploadMedia(lesson.id, assignmentPDF);
```

### Learner Completing Lesson

```javascript
// 1. View lesson
const lesson = await getLesson(lessonId);

// 2. Mark as started
await updateLessonProgress(learnerId, lessonId, {
  status: 'in_progress'
});

// 3. Submit assignment
await submitAssignment({
  learnerId,
  lessonId,
  submissionType: 'text',
  submissionText: 'My answer...'
});

// 4. Submit voice note
await recordVoiceNote({
  learner_id: learnerId,
  lesson_id: lessonId,
  media_url: cloudinaryUrl
});

// 5. Mark completed
await updateLessonProgress(learnerId, lessonId, {
  status: 'completed'
});
```

### Teacher Grading Submissions

```javascript
// Get pending submissions
const assignments = await getLearnerAssignments(learnerId);

// Grade assignment
await gradeAssignment(assignmentId, {
  marks_obtained: 85,
  feedbackText: 'Excellent work!',
  feedbackAudioUrl: voiceNoteUrl
});

// System automatically recalculates KPIs
await updateLearnerKPIs(learnerId);
```

---

## 📈 Scaling & Performance

### Optimized for 1000+ Learners

1. **Database Indexing**: Proper indexes on frequently queried columns
2. **Connection Pooling**: Supabase handles connection pooling automatically
3. **Async Processing**: Voice notes and file uploads handled asynchronously
4. **CDN**: Cloudinary provides CDN for all Media
5. **Caching**: Consider Redis for frequently accessed data

### Optimization Tips

```javascript
// Batch queries when possible
const lessons = await getBookLessons(bookId);
const progress = await getLessonProgress(learnerId, lessonId);

// Use proper pagination
const courses = await getCourses(limit: 10, offset: 0);

// Cache static data
const settings = await getSystemSettings(); // Cache for 1 hour
```

---

## 🧪 Testing the System

### Test User Accounts

Create test users through the registration API:

```javascript
// Admin
POST /api/lms/auth/register
{
  email: "admin@almuntahha.com",
  password: "AdminPass123!",
  firstName: "Admin",
  lastName: "User",
  role: "admin"
}

// Teacher
{
  email: "teacher@almuntahha.com",
  password: "TeacherPass123!",
  firstName: "Ahmed",
  lastName: "Teacher",
  role: "teacher",
  specialization: "Quran"
}

// Learner
{
  email: "learner@almuntahha.com",
  password: "LearnerPass123!",
  firstName: "Muhammad",
  lastName: "Learner",
  role: "learner",
  guardianName: "Ahmed",
  dateOfBirth: "2010-01-15"
}
```

### Test Workflow

1. ✅ Register as admin, teacher, learner
2. ✅ Create class as teacher
3. ✅ Create book and lessons
4. ✅ Assign lessons to class
5. ✅ Enroll learner in class
6. ✅ View lessons as learner
7. ✅ Submit assignment
8. ✅ Grade assignment as teacher
9. ✅ View progress and analytics
10. ✅ Record payment for learner

---

## 🚨 Troubleshooting

### Common Issues

**Issue: "Supabase credentials not found"**
- Solution: Verify .env.local has NEXT_PUBLIC_SUPABASE_URL and key
- Restart dev server after env changes

**Issue: "Table does not exist"**
- Solution: Verify schema was uploaded completely
- Check Supabase Dashboard > Table Editor

**Issue: "Cloudinary upload fails"**
- Solution: Verify CLOUDINARY_API_KEY in .env
- Check upload preset is set to "Unsigned"

**Issue: "File too large"**
- Solution: Increase MAX_SIZE in MediaUploader (default 100MB)
- For videos, split into smaller files

---

## 📝 System Settings

Access and modify system settings:

```javascript
import { getSystemSettings, updateSystemSetting } from '@/lib/supabase-client';

// Get all settings
const settings = await getSystemSettings();

// Update setting
await updateSystemSetting('monthly_subscription_fee_ugx', '12000');

// Available settings:
// - monthly_subscription_fee_ugx (default: 10000)
// - max_learners_per_class (default: 30)
// - max_voice_note_size_mb (default: 50)
// - assignment_grace_period_hours (default: 24)
// - notification_email_enabled (default: true)
```

---

## 📞 Support & Maintenance

### Regular Maintenance Tasks

1. **Weekly**: Monitor active sessions, clean up old sessions
2. **Monthly**: Generate performance reports, review KPIs
3. **Quarterly**: Archive old progress data, optimize database
4. **Annually**: Backup entire database, review security

### Monitoring

Check Supabase Dashboard for:
- Database size and usage
- Connection pool status
- Query performance
- Realtime subscription stats

---

## 🎓 Additional Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Cloudinary Documentation](https://cloudinary.com/documentation)
- [Next.js Documentation](https://nextjs.org/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

---

## ✅ Deployment Checklist

- [ ] Supabase project created and schema uploaded
- [ ] .env.local configured with all credentials
- [ ] Cloudinary account set up with upload preset
- [ ] Dependencies installed (`npm install`)
- [ ] Application tested locally (`npm run dev`)
- [ ] Test accounts created (admin, teacher, learner)
- [ ] Basic workflow tested (create class, lesson, submit assignment)
- [ ] Analytics and KPI calculation verified
- [ ] Payment integration configured
- [ ] Backups configured in Supabase
- [ ] SSL/HTTPS certificate configured (production)
- [ ] Rate limiting and security headers configured
- [ ] Email notifications configured (optional)
- [ ] Performance monitoring set up

---

**Last Updated**: March 2025  
**Version**: 1.0.0  
**Status**: Production Ready

