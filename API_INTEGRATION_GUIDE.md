# 🔌 API INTEGRATION GUIDE - Connecting Frontend to Supabase Backend

## Overview

This guide shows how to integrate your Next.js frontend with the Supabase backend configuration created in migrations.

---

## 1️⃣ INSTALL SUPABASE CLIENT

```bash
npm install @supabase/supabase-js
```

---

## 2️⃣ CREATE SUPABASE CLIENT (Update existing)

**File**: `src/lib/supabase-client.js`

```javascript
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY

export const supabase = createClient(supabaseUrl, supabaseKey)

// For server-side operations, use service role key
export const supabaseAdmin = createClient(
  supabaseUrl,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)
```

---

## 3️⃣ AUTHENTICATION FLOW

### A. Sign Up (Auto-creates Profile)

```javascript
// src/app/api/auth/register/route.js

import { supabase } from '@/lib/supabase-client'

export async function POST(request) {
  const { email, password, fullName } = await request.json()

  try {
    // Sign up user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName // Passed to trigger
        }
      }
    })

    if (authError) throw authError

    // Profile is automatically created by trigger!
    // No need to manually insert

    return Response.json({
      success: true,
      user: authData.user
    }, { status: 201 })
  } catch (error) {
    return Response.json(
      { error: error.message },
      { status: 400 }
    )
  }
}
```

### B. Login

```javascript
// src/app/api/auth/login/route.js

import { supabase } from '@/lib/supabase-client'

export async function POST(request) {
  const { email, password } = await request.json()

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })

    if (error) throw error

    return Response.json({
      success: true,
      user: data.user,
      session: data.session
    })
  } catch (error) {
    return Response.json(
      { error: error.message },
      { status: 401 }
    )
  }
}
```

### C. Get Current User Profile

```javascript
// Anywhere in your app

import { supabase } from '@/lib/supabase-client'

async function getCurrentUserProfile() {
  // Get auth user
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return null

  // Get profile data (with role)
  const { data: profile, error } = await supabase
    .from('profiles')
    .select(`
      *,
      role:roles(name)
    `)
    .eq('id', user.id)
    .single()

  if (error) throw error

  return {
    auth: user,
    profile: profile
  }
}
```

---

## 4️⃣ BOOKS & LESSONS (Read-Only for Learners)

### A. Get All Published Books

```javascript
async function getBooks() {
  const { data, error } = await supabase
    .from('books')
    .select('*')
    .eq('is_published', true)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}
```

### B. Get Lessons for a Book

```javascript
async function getLessons(bookId) {
  const { data, error } = await supabase
    .from('lessons')
    .select('*')
    .eq('book_id', bookId)
    .eq('is_published', true)
    .order('lesson_order', { ascending: true })

  if (error) throw error
  return data
}
```

### C. Create Book (Teachers Only)

```javascript
async function createBook(title, description) {
  const { data: { user } } = await supabase.auth.getUser()

  const { data, error } = await supabase
    .from('books')
    .insert({
      title,
      description,
      created_by: user.id,
      is_published: false // Draft
    })
    .select()

  if (error) throw error
  return data[0]
}
```

---

## 5️⃣ PROGRESS TRACKING

### A. Insert Initial Progress (Learner Starts Lesson)

```javascript
async function startLesson(lessonId) {
  const { data: { user } } = await supabase.auth.getUser()

  const { data, error } = await supabase
    .from('progress')
    .insert({
      learner_id: user.id,
      lesson_id: lessonId,
      status: 'in_progress',
      started_at: new Date().toISOString()
    }, { onConflict: 'learner_id,lesson_id' }) // Upsert
    .select()

  if (error) throw error
  return data[0]
}
```

### B. Complete Lesson

```javascript
async function completeLesson(lessonId) {
  const { data: { user } } = await supabase.auth.getUser()

  const { data, error } = await supabase
    .from('progress')
    .update({
      status: 'completed',
      completed_at: new Date().toISOString()
    })
    .eq('learner_id', user.id)
    .eq('lesson_id', lessonId)
    .select()

  if (error) throw error
  return data[0]
}
```

### C. Get Learner's Progress

```javascript
async function getMyProgress() {
  const { data: { user } } = await supabase.auth.getUser()

  const { data, error } = await supabase
    .from('progress')
    .select(`
      *,
      lesson:lessons(title, book_id)
    `)
    .eq('learner_id', user.id)
    .order('updated_at', { ascending: false })

  if (error) throw error
  return data
}
```

### D. Get Class Progress (Teacher)

```javascript
async function getClassProgress(bookId) {
  const { data, error } = await supabase
    .from('progress')
    .select(`
      learner_id,
      status,
      manual_score,
      auto_score,
      learner:profiles(full_name)
    `)
    .eq('lesson.book_id', bookId)
    .order('learner_id', { ascending: true })

  // Note: This query may need adjustment based on your schema
  if (error) throw error
  return data
}
```

---

## 6️⃣ VOICE NOTES

### A. Upload Voice Note

```javascript
async function uploadVoiceNote(audioBlob, lessonId) {
  const { data: { user } } = await supabase.auth.getUser()
  const fileName = `${Date.now()}.wav`
  const filePath = `${user.id}/${fileName}`

  // 1. Upload to storage
  const { error: uploadError } = await supabase.storage
    .from('voice_notes')
    .upload(filePath, audioBlob, {
      cacheControl: '3600',
      upsert: false
    })

  if (uploadError) throw uploadError

  // 2. Get public URL
  const { data } = supabase.storage
    .from('voice_notes')
    .getPublicUrl(filePath)

  // 3. Save metadata to database
  const { data: voiceNote, error: dbError } = await supabase
    .from('voice_notes')
    .insert({
      learner_id: user.id,
      lesson_id: lessonId,
      file_path: filePath,
      duration_seconds: 60 // Calculate from audio
    })
    .select()

  if (dbError) throw dbError
  return voiceNote[0]
}
```

### B. Get My Voice Notes

```javascript
async function getMyVoiceNotes() {
  const { data: { user } } = await supabase.auth.getUser()

  const { data, error } = await supabase
    .from('voice_notes')
    .select('*')
    .eq('learner_id', user.id)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}
```

---

## 7️⃣ MESSAGES (Private Chat)

### A. Send Message

```javascript
async function sendMessage(receiverId, content) {
  const { data: { user } } = await supabase.auth.getUser()

  const { data, error } = await supabase
    .from('messages')
    .insert({
      sender_id: user.id,
      receiver_id: receiverId,
      content
    })
    .select()

  if (error) throw error
  return data[0]
}
```

### B. Get Conversation

```javascript
async function getConversation(otherUserId) {
  const { data: { user } } = await supabase.auth.getUser()

  const { data, error } = await supabase
    .from('messages')
    .select(`
      *,
      sender:profiles(full_name),
      receiver:profiles(full_name)
    `)
    .or(`and(sender_id.eq.${user.id},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${user.id})`)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data
}
```

### C. Mark Message as Read

```javascript
async function markAsRead(messageId) {
  const { error } = await supabase
    .from('messages')
    .update({
      is_read: true,
      read_at: new Date().toISOString()
    })
    .eq('id', messageId)

  if (error) throw error
}
```

---

## 8️⃣ PAYMENTS & SUBSCRIPTIONS

### A. Record Payment

```javascript
async function recordPayment(userId, amount, method) {
  const { data, error } = await supabase
    .from('payments')
    .insert({
      user_id: userId,
      amount,
      method,
      status: 'pending'
    })
    .select()

  if (error) throw error
  return data[0]
}
```

### B. Check if Learner has Active Subscription

```javascript
async function hasActiveSubscription(userId) {
  const { data, error } = await supabase.rpc(
    'learner_has_active_subscription',
    { learner_id: userId }
  )

  if (error) throw error
  return data // boolean
}
```

### C. Verify Access Before Showing Lesson

```javascript
useEffect(() => {
  async function checkAccess() {
    const userRole = userProfile?.role?.name // from context/state

    // Non-learners always have access
    if (userRole !== 'learner') {
      setHasAccess(true)
      return
    }

    // Learners need active subscription
    const hasSubscription = await hasActiveSubscription(user.id)
    setHasAccess(hasSubscription)
  }

  checkAccess()
}, [user.id, userProfile])
```

---

## 9️⃣ HANDLING RLS POLICY ERRORS

When a policy blocks an operation, you'll get an error like:
```
new row violates row-level security policy for table "progress"
```

**Solution**: Check user's role and permissions

```javascript
async function uploadAssignment(lessonId, file) {
  const { data: { user } } = await supabase.auth.getUser()

  try {
    const { data, error } = await supabase
      .from('assignments')
      .insert({
        learner_id: user.id,
        lesson_id: lessonId,
        file_path: '...',
        status: 'submitted'
      })
      .select()

    if (error) {
      if (error.message.includes('row-level security')) {
        throw new Error('You do not have permission to submit assignments')
      }
      throw error
    }

    return data[0]
  } catch (error) {
    console.error('Assignment error:', error.message)
    // Show user-friendly error
  }
}
```

---

## 1️⃣0️⃣ REAL-TIME SUBSCRIPTIONS (Optional)

Subscribe to live updates:

```javascript
// Subscribe to lessons
const subscription = supabase
  .from('lessons')
  .on('*', payload => {
    console.log('Change received!', payload)
  })
  .subscribe()

// Unsubscribe when component unmounts
return () => subscription.unsubscribe()
```

---

## 1️⃣1️⃣ ERROR HANDLING

```javascript
async function safeOperation(operation) {
  try {
    return await operation()
  } catch (error) {
    if (error.message?.includes('401')) {
      // Not authenticated
      redirectToLogin()
    } else if (error.message?.includes('row-level security')) {
      // Permission denied by RLS
      showError('You do not have permission to access this')
    } else if (error.message?.includes('23505')) {
      // Unique constraint violation
      showError('This record already exists')
    } else if (error.message?.includes('23503')) {
      // Foreign key constraint violation
      showError('Referenced data does not exist')
    } else {
      // Generic error
      showError(error.message)
    }
  }
}
```

---

## 🎯 COMPLETE EXAMPLE: Lesson Page

```javascript
// src/app/lessons/[id]/page.js

'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase-client'
import VoiceRecorder from '@/components/VoiceRecorder'

export default function LessonPage({ params }) {
  const [lesson, setLesson] = useState(null)
  const [progress, setProgress] = useState(null)
  const [hasAccess, setHasAccess] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error('Not authenticated')

        // Get lesson
        const { data: lesson } = await supabase
          .from('lessons')
          .select('*')
          .eq('id', params.id)
          .single()

        setLesson(lesson)

        // Check subscription
        const userRole = 'learner' // Get from auth
        if (userRole !== 'learner') {
          setHasAccess(true)
        } else {
          const { data } = await supabase.rpc(
            'learner_has_active_subscription',
            { learner_id: user.id }
          )
          setHasAccess(data)
        }

        // Get or create progress
        const { data: prog } = await supabase
          .from('progress')
          .select('*')
          .eq('learner_id', user.id)
          .eq('lesson_id', params.id)
          .maybeSingle()

        if (!prog) {
          // Create progress
          const { data: newProg } = await supabase
            .from('progress')
            .insert({
              learner_id: user.id,
              lesson_id: params.id,
              status: 'in_progress',
              started_at: new Date().toISOString()
            })
            .select()
            .single()

          setProgress(newProg)
        } else {
          setProgress(prog)
        }
      } catch (error) {
        console.error('Error loading lesson:', error)
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [params.id])

  if (loading) return <div>Loading...</div>
  if (!hasAccess) return <div>You need an active subscription to access this lesson</div>
  if (!lesson) return <div>Lesson not found</div>

  return (
    <div>
      <h1>{lesson.title}</h1>
      
      {/* Display content based on type */}
      {lesson.content_type === 'youtube' && (
        <iframe src={`https://www.youtube.com/embed/${lesson.youtube_video_id}`} />
      )}
      {lesson.content_type === 'pdf' && (
        <iframe src={lesson.content_url} />
      )}
      {lesson.content_type === 'text' && (
        <div>{lesson.content_url}</div>
      )}

      {/* Progress tracking */}
      <button onClick={async () => {
        await supabase
          .from('progress')
          .update({ status: 'completed' })
          .eq('id', progress.id)
      }}>
        Mark Complete
      </button>

      {/* Voice submission */}
      <VoiceRecorder lessonId={lesson.id} />
    </div>
  )
}
```

---

## 📚 DATABASE OPERATIONS SUMMARY

| Operation | Table | RLS Check | Example |
|-----------|-------|-----------|---------|
| Read own data | profiles | `id = auth.uid()` | Get my profile |
| Read all data | profiles | `role IN ('owner', 'admin_staff')` | Admin view all users |
| Insert progress | progress | `learner_id = auth.uid()` | Start lesson |
| Update score | progress | `role IN ('teacher', 'owner')` | Grade assignment |
| Read own messages | messages | `sender_id OR receiver_id = auth.uid()` | View chat |
| Upload file | storage | `path starts with user_id/` | Voice note upload |

---

## ✅ INTEGRATION CHECKLIST

- [ ] Install @supabase/supabase-js
- [ ] Create supabase-client.js
- [ ] Implement sign up (with auto profile)
- [ ] Implement login
- [ ] Get current user profile
- [ ] Fetch books and lessons
- [ ] Start and complete lessons
- [ ] Upload voice notes
- [ ] Send messages
- [ ] Check subscription status
- [ ] Handle RLS errors gracefully
- [ ] Test with multiple roles (learner, teacher, admin)
- [ ] Test payment gating
- [ ] Test real-time subscriptions (optional)

---

**Integration Complete** ✅  
Your Next.js app is ready to connect to the Supabase backend!
