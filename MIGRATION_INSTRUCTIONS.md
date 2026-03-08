# Database Migration Instructions

## The database migration MUST be run before using the LMS features.

The LMS requires 9 additional tables that don't exist yet:
- `courses` - Course information
- `modules` - Course modules/sections  
- `enrollments` - Student enrollment records
- `lesson_progress` - Lesson completion tracking
- `submissions` - Assignment submissions
- `cms_content` - CMS page content
- `content_categories` - Content categorization
- `settings` - System settings
- `daily_work` - Daily work assignments

## Option 1: Automatic Migration (Recommended if service role key is configured)

```bash
node scripts/apply-migration-supabase.mjs
```

**Note:** This requires `SUPABASE_SERVICE_ROLE_KEY` to be set in `.env.local`

## Option 2: Manual Migration via Supabase Dashboard (Most Reliable)

1. **Go to Supabase SQL Editor:**
   ```
   https://supabase.com/dashboard/project/_/sql/new
   ```
   (Replace `_` with your project ID: `ufnejamcgksoaoiymnuc`)

2. **Open the migration file:**
   ```bash
   cat supabase/migrations/20260308_supabase_missing_tables.sql
   ```

3. **Copy the entire SQL content**

4. **Paste into Supabase SQL Editor**

5. **Click "Run" button**

6. **Verify tables were created:**
   - Go to Table Editor
   - You should see: courses, modules, enrollments, etc.

## Option 3: Using Supabase CLI (If installed)

```bash
# Link your project
supabase link --project-ref ufnejamcgksoaoiymnuc

# Apply migration
supabase db push
```

## Verification

After running migration, verify tables exist:

```bash
# Check via script
node scripts/verify-setup.mjs

# Or check via API
curl "https://ufnejamcgksoaoiymnuc.supabase.co/rest/v1/courses?select=count" \
  -H "apikey: YOUR_ANON_KEY" \
  -H "Authorization: Bearer YOUR_ANON_KEY"
```

Expected response: `[{"count":0}]` (not an error message)

## Troubleshooting

### "Service role key is placeholder"
Update `.env.local` with your actual service role key from:
```
https://supabase.com/dashboard/project/_/settings/api
```

### "Connection timeout"
Use **Option 2 (Manual Migration)** - most reliable method

### "Table already exists"
Migration has already been run. You're good to go!

## After Migration

Once tables are created:

1. **Start dev server:**
   ```bash
   npm run dev
   ```

2. **Access LMS:**
   - Superadmin: `http://localhost:3000/lms/superadmin/dashboard`
   - Teacher: `http://localhost:3000/lms/teacher/dashboard`
   - Learner: `http://localhost:3000/lms/learner/dashboard`

3. **Create your first course:**
   - Go to `/lms/courses/create`
   - Fill in course details
   - Add lessons and assignments

---

**Questions?** Check the logs from the migration script for detailed error messages.
