# Al-Muntahha LMS API Documentation

## 🔗 Base URL
```
http://localhost:3000/api/lms
```

All endpoints require proper authentication via Supabase Auth tokens (passed in Authorization header or Supabase session).

---

## 📚 Table of Contents
1. [Authentication](#authentication)
2. [Classes](#classes)
3. [Lessons](#lessons)
4. [Progress](#progress)
5. [Assignments](#assignments)
6. [Analytics](#analytics)
7. [Media](#media)
8. [Error Handling](#error-handling)

---

## 🔐 Authentication

### Register User
**Endpoint:** `POST /auth/register`

**Request Body:**
```json
{
  "email": "learner@example.com",
  "password": "SecurePassword123!",
  "firstName": "Muhammad",
  "lastName": "Ahmed",
  "role": "learner",
  "phoneNumber": "256700123456",
  "country": "Uganda",
  "languagePreference": "en",
  "guardianName": "Ahmed Mohammed",
  "guardianEmail": "guardian@example.com",
  "guardianPhone": "256700123457",
  "dateOfBirth": "2010-01-15",
  "ageGroup": "9-12"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": "User registered successfully",
  "user": {
    "id": "uuid",
    "email": "learner@example.com",
    "first_name": "Muhammad",
    "last_name": "Ahmed",
    "role": "learner",
    "created_at": "2025-03-01T10:30:00Z"
  }
}
```

**Error Response (400):**
```json
{
  "error": "Missing required fields: email, password, firstName, lastName"
}
```

---

### Login User
**Endpoint:** `POST /auth/login`

**Request Body:**
```json
{
  "email": "learner@example.com",
  "password": "SecurePassword123!"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Login successful",
  "user": {
    "id": "uuid",
    "email": "learner@example.com"
  },
  "session": {
    "access_token": "eyJhbGc...",
    "refresh_token": "...",
    "expires_in": 3600,
    "expires_at": 1709289000
  }
}
```

**Error Response (401):**
```json
{
  "error": "Invalid email or password"
}
```

---

## 📚 Classes

### Get All Classes
**Endpoint:** `GET /classes`

**Query Parameters:**
```
?role=teacher    (optional, filter by teacher)
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "Quran Level 1",
      "description": "Introduction to Quranic studies",
      "level": "Beginner",
      "teacher_id": "uuid",
      "teacher": {
        "id": "uuid",
        "user": {
          "first_name": "Ahmed"
        }
      },
      "max_students": 30,
      "current_student_count": 15,
      "start_date": "2025-03-01",
      "end_date": "2025-06-30",
      "schedule_json": {
        "days": ["Monday", "Wednesday"],
        "time": "18:00-19:00"
      },
      "is_active": true,
      "created_at": "2025-03-01T10:30:00Z",
      "enrollments": [
        {
          "count": 15
        }
      ]
    }
  ]
}
```

---

### Create Class
**Endpoint:** `POST /classes`

**Request Body:**
```json
{
  "name": "Quran Level 1",
  "description": "Introduction to Quranic studies",
  "level": "Beginner",
  "teacherId": "uuid",
  "maxStudents": 30,
  "startDate": "2025-03-01",
  "endDate": "2025-06-30",
  "scheduleJson": {
    "days": ["Monday", "Wednesday"],
    "time": "18:00-19:00"
  }
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Quran Level 1",
    "description": "Introduction to Quranic studies",
    "level": "Beginner",
    "teacher_id": "uuid",
    "max_students": 30,
    "start_date": "2025-03-01",
    "is_active": true,
    "created_at": "2025-03-01T10:30:00Z"
  }
}
```

**Error Response (400):**
```json
{
  "error": "Missing required fields: name, level, teacherId"
}
```

---

## 📖 Lessons

### Get Lessons for a Book
**Endpoint:** `GET /lessons`

**Query Parameters:**
```
?bookId=uuid           (required)
?learnerId=uuid        (optional, includes progress)
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "book_id": "uuid",
      "chapter_id": "uuid",
      "title": "Introduction to Quran",
      "description": "Overview of Quranic sciences",
      "content_type": "pdf",
      "content_url": "https://res.cloudinary.com/...",
      "youtube_video_id": null,
      "has_assignment": true,
      "assignment_title": "Reflection on Surah Al-Fatiha",
      "assignment_description": "Write a reflection on the meaning of Surah Al-Fatiha",
      "sequence_order": 1,
      "is_published": true,
      "created_at": "2025-03-01T10:30:00Z",
      "progress": [
        {
          "id": "uuid",
          "learner_id": "uuid",
          "status": "in_progress",
          "completion_percentage": 50,
          "manual_score": null,
          "auto_score": null,
          "started_at": "2025-03-01T11:00:00Z",
          "completed_at": null
        }
      ]
    }
  ]
}
```

---

### Create Lesson
**Endpoint:** `POST /lessons`

**Request Body:**
```json
{
  "bookId": "uuid",
  "chapterId": "uuid",
  "title": "Introduction to Quran",
  "description": "Overview of Quranic sciences",
  "contentType": "pdf",
  "contentUrl": "https://res.cloudinary.com/...",
  "contentText": null,
  "youtubeVideoId": null,
  "hasAssignment": true,
  "assignmentTitle": "Reflection on Surah Al-Fatiha",
  "assignmentDescription": "Write a reflection...",
  "sequenceOrder": 1
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "book_id": "uuid",
    "title": "Introduction to Quran",
    "content_type": "pdf",
    "is_published": false,
    "created_at": "2025-03-01T10:30:00Z"
  }
}
```

---

## 📊 Progress

### Get Learner Progress
**Endpoint:** `GET /progress`

**Query Parameters:**
```
?learnerId=uuid     (optional)
?lessonId=uuid      (optional)
?bookId=uuid        (optional)
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "learner_id": "uuid",
      "lesson_id": "uuid",
      "status": "in_progress",
      "completion_percentage": 50,
      "manual_score": null,
      "auto_score": 85,
      "started_at": "2025-03-01T11:00:00Z",
      "completed_at": null,
      "time_spent_seconds": 3600,
      "created_at": "2025-03-01T10:30:00Z"
    }
  ]
}
```

---

### Update Lesson Progress
**Endpoint:** `POST /progress`

**Request Body:**
```json
{
  "learnerId": "uuid",
  "lessonId": "uuid",
  "status": "in_progress",  // not_started, in_progress, completed, submitted
  "completionPercentage": 75,
  "manualScore": null,
  "timeSpentSeconds": 3600
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "learner_id": "uuid",
    "lesson_id": "uuid",
    "status": "in_progress",
    "completion_percentage": 100,
    "time_spent_seconds": 3600,
    "updated_at": "2025-03-01T11:30:00Z"
  }
}
```

---

### Grade Lesson (Teacher)
**Endpoint:** `PUT /progress`

**Request Body:**
```json
{
  "learnerId": "uuid",
  "lessonId": "uuid",
  "manualScore": 85
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "learner_id": "uuid",
    "lesson_id": "uuid",
    "manual_score": 85,
    "updated_at": "2025-03-01T12:00:00Z"
  }
}
```

---

## ✏️ Assignments

### Get Assignments
**Endpoint:** `GET /assignments`

**Query Parameters:**
```
?learnerId=uuid      (optional)
?lessonId=uuid       (optional)
?isGraded=true|false (optional)
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "learner_id": "uuid",
      "lesson_id": "uuid",
      "submission_type": "text",
      "submission_text": "My answer to the assignment...",
      "submission_url": null,
      "submission_date": "2025-03-01T12:00:00Z",
      "marks_obtained": null,
      "total_marks": 100,
      "feedback_text": null,
      "is_graded": false,
      "graded_at": null,
      "lesson": {
        "title": "Lesson Title",
        "assignment_title": "Assignment Title"
      }
    }
  ]
}
```

---

### Submit Assignment
**Endpoint:** `POST /assignments/submit`

**Request Body:**
```json
{
  "learnerId": "uuid",
  "lessonId": "uuid",
  "submissionType": "text",  // text, pdf, voice_note, video, document
  "submissionText": "My answer to the assignment...",
  "submissionUrl": null,
  "cloudinaryPublicId": null
}
```

**Or for file submission:**
```json
{
  "learnerId": "uuid",
  "lessonId": "uuid",
  "submissionType": "pdf",
  "submissionText": null,
  "submissionUrl": "https://res.cloudinary.com/...",
  "cloudinaryPublicId": "almuntahha-lms/assignment-123"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "learner_id": "uuid",
    "lesson_id": "uuid",
    "submission_type": "text",
    "submission_text": "My answer...",
    "submission_date": "2025-03-01T12:00:00Z",
    "is_graded": false
  }
}
```

---

### Grade Assignment
**Endpoint:** `PUT /assignments/grade`

**Request Body:**
```json
{
  "assignmentId": "uuid",
  "marksObtained": 85,
  "feedbackText": "Excellent work! You demonstrated clear understanding.",
  "feedbackAudioUrl": "https://res.cloudinary.com/..."
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "assignment_id": "uuid",
    "marks_obtained": 85,
    "total_marks": 100,
    "feedback_text": "Excellent work!",
    "is_graded": true,
    "graded_at": "2025-03-01T13:00:00Z"
  }
}
```

---

## 📈 Analytics

### Get Learner Analytics
**Endpoint:** `GET /analytics?type=learner&id=uuid`

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "learner_id": "uuid",
    "first_name": "Muhammad",
    "last_name": "Ahmed",
    "email": "learner@example.com",
    "total_lessons_assigned": 20,
    "lessons_completed": 15,
    "completion_percentage": 75.0,
    "average_score": 82.5,
    "last_activity": "2025-03-01T14:00:00Z"
  }
}
```

---

### Get Class Performance
**Endpoint:** `GET /analytics?type=class&id=uuid`

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "class_id": "uuid",
    "class_name": "Quran Level 1",
    "teacher_id": "uuid",
    "teacher_name": "Ahmed Mohammed",
    "total_learners": 20,
    "total_lessons_assigned": 50,
    "avg_completion_percentage": 72.5,
    "avg_score": 79.8
  }
}
```

---

### Get Book Analytics
**Endpoint:** `GET /analytics?type=book&id=uuid`

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "book_id": "uuid",
    "title": "Introduction to Quran",
    "total_chapters": 10,
    "total_lessons": 50,
    "learners_started": 45,
    "learners_completed": 32,
    "overall_completion_rate": 71.1
  }
}
```

---

### Get Teacher Analytics
**Endpoint:** `GET /analytics?type=teacher&id=uuid`

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "totalClasses": 3,
    "totalLearners": 60,
    "avgCompletionPercentage": "68.50",
    "avgScore": "76.80",
    "classes": [
      {
        "class_id": "uuid",
        "class_name": "Quran Level 1",
        "total_learners": 20,
        "total_lessons_assigned": 50,
        "avg_completion_percentage": 72.5,
        "avg_score": 79.8
      }
    ]
  }
}
```

---

### Auto-Group Learners
**Endpoint:** `POST /analytics/learner-groups`

**Request Body:**
```json
{
  "classId": "uuid"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": "Learner groups created automatically",
  "data": [
    {
      "id": "uuid",
      "group_name": "Advanced Learners",
      "proficiency_level": "advanced",
      "is_active": true,
      "memberCount": 8
    },
    {
      "id": "uuid",
      "group_name": "Intermediate Learners",
      "proficiency_level": "intermediate",
      "is_active": true,
      "memberCount": 7
    },
    {
      "id": "uuid",
      "group_name": "Beginner Learners",
      "proficiency_level": "beginner",
      "is_active": true,
      "memberCount": 5
    }
  ]
}
```

---

## 📤 Media

### Upload/Track Media
**Endpoint:** `POST /media/upload`

**Request Body:**
```json
{
  "fileName": "lesson-material.pdf",
  "fileType": "pdf",
  "fileSizeBytes": 102400,
  "mimeType": "application/pdf",
  "cloudinaryPublicId": "almuntahha-lms/lesson-123",
  "cloudinaryUrl": "https://res.cloudinary.com/...",
  "duration": null,
  "width": null,
  "height": null,
  "tags": ["quran", "level1"],
  "lessonId": "uuid",
  "bookId": null,
  "isPublic": true,
  "isVoiceNote": false
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "uploaded_by_user_id": "uuid",
    "file_name": "lesson-material.pdf",
    "file_type": "pdf",
    "file_size_bytes": 102400,
    "cloudinary_public_id": "almuntahha-lms/lesson-123",
    "cloudinary_url": "https://res.cloudinary.com/...",
    "lesson_id": "uuid",
    "created_at": "2025-03-01T10:30:00Z"
  }
}
```

---

### Upload Voice Note
**Request Body:**
```json
{
  "fileName": "voice-note-2025-03-01.mp3",
  "fileType": "audio",
  "fileSizeBytes": 45678,
  "mimeType": "audio/mp3",
  "cloudinaryPublicId": "almuntahha-lms/voice-notes/note-123",
  "cloudinaryUrl": "https://res.cloudinary.com/...",
  "duration": 120,
  "isVoiceNote": true,
  "voiceNoteLessonId": "uuid"
}
```

---

## 🛡️ Error Handling

### Standard Error Response

**400 Bad Request:**
```json
{
  "error": "Description of what went wrong"
}
```

**401 Unauthorized:**
```json
{
  "error": "Unauthorized"
}
```

**403 Forbidden:**
```json
{
  "error": "User does not have required role"
}
```

**404 Not Found:**
```json
{
  "error": "Resource not found"
}
```

**500 Internal Server Error:**
```json
{
  "error": "An unexpected error occurred"
}
```

---

## 🔐 Authentication Headers

All requests (except /auth/register) should include:

```
Authorization: Bearer {access_token}
```

Or the Supabase session will be automatically managed if using the web client.

---

## ⏱️ Rate Limiting

- **Registration**: 10 attempts per hour per IP
- **Login**: 50 attempts per hour per IP (Brute force protection)
- **General API**: 1000 requests per hour per user

---

## 📋 Pagination

Endpoints that return lists support pagination:

```javascript
// Get with pagination
GET /lessons?bookId=uuid&limit=10&offset=0

Response includes:
{
  "success": true,
  "data": [...],
  "pagination": {
    "limit": 10,
    "offset": 0,
    "total": 50
  }
}
```

---

## 🔄 Response Format

All responses follow this format:

**Success:**
```json
{
  "success": true,
  "data": {...} or [...],
  "message": "Optional message"
}
```

**Error:**
```json
{
  "error": "Error message",
  "code": "optional_error_code"
}
```

---

## 💡 Examples

### Complete Learning Flow

**1. Register as Learner**
```bash
curl -X POST http://localhost:3000/api/lms/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "learner@example.com",
    "password": "Secure123!",
    "firstName": "Muhammad",
    "lastName": "Ahmed",
    "role": "learner"
  }'
```

**2. Login**
```bash
curl -X POST http://localhost:3000/api/lms/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "learner@example.com",
    "password": "Secure123!"
  }'
```

**3. Get Available Lessons**
```bash
curl http://localhost:3000/api/lms/lessons?bookId=UUID \
  -H "Authorization: Bearer TOKEN"
```

**4. Start a Lesson**
```bash
curl -X POST http://localhost:3000/api/lms/progress \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{
    "learnerId": "UUID",
    "lessonId": "UUID",
    "status": "in_progress"
  }'
```

**5. Submit Assignment**
```bash
curl -X POST http://localhost:3000/api/lms/assignments/submit \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{
    "learnerId": "UUID",
    "lessonId": "UUID",
    "submissionType": "text",
    "submissionText": "My answer..."
  }'
```

---

**Version**: 1.0.0  
**Last Updated**: March 2025  
**Status**: Production Ready
