# 🚀 Run Database Migration - Al-Muntahha LMS

The LMS requires several database tables to function. You need to run the migration to create them.

## ✅ Recommended Method: Supabase Dashboard (Easiest)

This is the fastest and most reliable method:

### Step-by-Step:

1. **Open Supabase SQL Editor:**
   - Go to: https://app.supabase.com/project/ufnejamcgksoaoiymnuc/sql/new
   - You'll see a blank SQL editor

2. **Copy the Migration SQL:**
   - Open: `supabase/migrations/20260308_supabase_missing_tables.sql`
   - Select all (Ctrl+A) and copy (Ctrl+C)

3. **Paste and Run:**
   - Paste into the Supabase SQL Editor
   - Click the green **"Run"** button
   - Wait for execution (should take 10-30 seconds)

4. **Verify Success:**
   - You should see: `Success. No rows returned`
   - Check the Tables tab to see the new tables

---

## 🔧 Alternative Method: Command Line (psql)

If you prefer command line:

### Prerequisites:
- PostgreSQL client (`psql`) must be installed
- You need your Supabase database password

### Get Your Database Password:

1. Go to: https://app.supabase.com/project/ufnejamcgksoaoiymnuc/settings/database
2. Scroll to "Database password"
3. Click **"Reset database password"** if you don't have it saved
4. Copy the new password

### Add Password to .env.local:

```bash
# Add this line to .env.local
SUPABASE_DB_PASSWORD=your-actual-password-here
```

### Run Migration:

```bash
./scripts/run-migration.sh
```

---

## 📋 What Tables Will Be Created?

The migration creates these tables:

| Table | Purpose |
|-------|---------|
| `courses` | Course catalog with bilingual content (Arabic/English) |
| `modules` | Course sections/chapters within courses |
| `enrollments` | Student enrollments in courses with progress tracking |
| `lesson_progress` | Individual lesson completion tracking per student |
| `submissions` | Assignment submissions with grading support |
| `cms_content` | Website pages and blog posts (CMS) |
| `content_categories` | Categories for courses and CMS content |
| `settings` | System-wide settings (superadmin only) |
| `daily_work` | Daily assignments for learners |

It also:
- ✅ Adds missing columns to existing tables (lessons, assignments, users, books)
- ✅ Creates default categories (Quran, Hadith, Fiqh, etc.)
- ✅ Inserts default system settings
- ✅ Sets up Row Level Security (RLS) policies

---

## ✅ After Migration

### 1. Verify Tables Were Created:

Go to: https://app.supabase.com/project/ufnejamcgksoaoiymnuc/editor

You should now see these new tables in the sidebar.

### 2. Update Service Role Key (Required):

For admin API endpoints to work:

1. Go to: https://app.supabase.com/project/ufnejamcgksoaoiymnuc/settings/api
2. Find "Project API keys" section
3. Copy the **service_role** secret key (click eye icon to reveal)
4. Update `.env.local`:

```env
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...your-key-here
```

⚠️ **Important**: Never expose this key in client-side code - it bypasses all security!

### 3. Restart Development Server:

```bash
# Kill any running server
pkill -f "next dev"

# Start fresh
npm run dev
```

### 4. Test the APIs:

```bash
# Should return empty array (success!)
curl http://localhost:3000/api/lms/courses

# Should return empty array
curl http://localhost:3000/api/lms/books

# Test assignments
curl http://localhost:3000/api/lms/assignments?courseId=test
```

### 5. Access the Dashboards:

- **Teacher Dashboard**: http://localhost:3000/lms/dashboard?role=teacher
- **Learner Dashboard**: http://localhost:3000/lms/dashboard?role=learner
- **Admin Dashboard**: http://localhost:3000/lms/dashboard?role=superadmin

---

## 🐛 Troubleshooting

### "relation already exists" errors
✅ **Normal!** These appear if tables were partially created before. Safe to ignore.

### "permission denied for schema public"
❌ Your service role key may be incorrect or missing. Update it in `.env.local`.

### "Could not find the table 'public.courses'"
❌ Migration hasn't been run yet. Follow the Supabase Dashboard method above.

### API returns "Invalid API key"
❌ Your `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` is still the placeholder. Get the real key from Supabase settings.

### Connection timeout
❌ Your Supabase project may be paused. Go to the dashboard to wake it up.

---

## 🎯 Quick Start After Migration

1. **Create a user account** at: http://localhost:3000/auth/register
2. **Manually set your user as superadmin** in Supabase:
   - Go to Table Editor → `users` table
   - Find your user and set `role = 'super_admin'`
3. **Create your first course** through the Teacher Dashboard
4. **Upload books** to the library
5. **Invite learners** to enroll

---

## 📚 Need More Help?

- **Database Schema**: See [SCHEMA_REFERENCE.md](SCHEMA_REFERENCE.md)
- **API Documentation**: See [API_REFERENCE.md](API_REFERENCE.md)
- **Full Setup Guide**: See [DATABASE_SETUP.md](DATABASE_SETUP.md)
- **LMS Implementation**: See [LMS_IMPLEMENTATION_GUIDE.md](LMS_IMPLEMENTATION_GUIDE.md)

---

**Ready to run the migration?** → Use the Supabase Dashboard method above (easiest) 🚀
