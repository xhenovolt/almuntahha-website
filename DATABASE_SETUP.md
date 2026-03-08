# Al-Muntahha LMS - Database Setup Guide

## Quick Start

The Al-Muntahha LMS uses **Supabase** as its primary database. To complete the setup, you need to create the missing tables in your Supabase database.

## Step 1: Access Supabase SQL Editor

1. Log in to your Supabase Dashboard: https://app.supabase.com
2. Select your project: `ufnejamcgksoaoiymnuc`
3. Navigate to **SQL Editor** in the left sidebar

## Step 2: Run the Migration

Copy and paste the contents of this file into the SQL Editor:

```
supabase/migrations/20260308_supabase_missing_tables.sql
```

Or run directly:

1. Open the file `supabase/migrations/20260308_supabase_missing_tables.sql`
2. Copy all contents
3. Paste into Supabase SQL Editor
4. Click **Run** to execute

## Step 3: Configure Service Role Key (Required for Admin Operations)

For the admin API endpoints to work properly:

1. In Supabase Dashboard, go to **Settings** > **API**
2. Copy the `service_role` secret key (NOT the anon key)
3. Update your `.env.local` file:

```env
SUPABASE_SERVICE_ROLE_KEY=your-actual-service-role-key
```

⚠️ **Security Warning**: Never expose the service role key in client-side code. It bypasses Row Level Security.

## Tables Created by Migration

The migration creates these tables:

| Table | Purpose |
|-------|---------|
| `courses` | Course catalog with bilingual content |
| `modules` | Course sections/chapters |
| `enrollments` | Student-course enrollments |
| `lesson_progress` | Track lesson completion per student |
| `submissions` | Assignment submissions with grading |
| `cms_content` | Website pages and blog posts |
| `content_categories` | Categories for courses and content |
| `settings` | System settings (superadmin) |
| `daily_work` | Daily assignments for learners |

## Existing Tables (Already in Supabase)

These tables already exist:
- `users` - User accounts
- `profiles` - User profiles
- `roles` - User roles
- `books` - Library books
- `lessons` - Course lessons
- `assignments` - Course assignments
- `progress` - General progress tracking
- `classes` - Class groups
- `teachers` - Teacher profiles
- `learners` - Learner profiles
- `media` - Media files

## Verify Setup

After running the migration, test the API:

```bash
# Start the development server
npm run dev

# Test courses API (should return empty array initially)
curl http://localhost:3000/api/lms/courses

# Test books API
curl http://localhost:3000/api/lms/books
```

## Troubleshooting

### "relation does not exist" error
- The migration hasn't been run. Follow Step 2.

### "permission denied" error  
- Row Level Security is blocking the request
- Make sure `SUPABASE_SERVICE_ROLE_KEY` is set correctly in `.env.local`

### Connection timeout
- Check your Supabase project is active (not paused due to inactivity)
- Verify `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY` are correct

## Environment Variables Checklist

Ensure these are set in `.env.local`:

```env
# Supabase (Required)
NEXT_PUBLIC_SUPABASE_URL=https://ufnejamcgksoaoiymnuc.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Optional: Neon (secondary database, not required)
DATABASE_URL=postgresql://...

# Session
SESSION_SECRET=your-session-secret

# Cloudinary (for media uploads)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

## Next Steps

After setup is complete:

1. **Create a superadmin account** via the registration page
2. **Update user role** in Supabase: Set `role` to `super_admin` for your account in the `users` table
3. **Create courses** through the Teacher Dashboard
4. **Add books** to the library
5. **Invite learners** to enroll in courses

---

For more details, see:
- [README.md](README.md) - Project overview
- [LMS_IMPLEMENTATION_GUIDE.md](LMS_IMPLEMENTATION_GUIDE.md) - Full implementation details
- [API_REFERENCE.md](API_REFERENCE.md) - API documentation
