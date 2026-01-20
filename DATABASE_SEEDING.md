# Database Seeding Guide

## Overview

The Al-Muntahha website can run in two modes:

1. **Development Mode (Current)** - Using fallback mock data (no database required)
2. **Live Mode** - Using real PostgreSQL database with actual data

This guide explains how to set up and seed your database for the live experience.

## Prerequisites

- PostgreSQL database (or Neon for hosted option)
- Valid `DATABASE_URL` in `.env.local`
- Network access to your database

## Quick Start

### Option 1: Seed with Complete Schema (Recommended)

This script creates all tables and populates them with realistic demo data:

```bash
npm run seed:complete
```

This will:
- ✅ Create all required tables
- ✅ Insert organization settings
- ✅ Add 4 pages
- ✅ Add 8 programs/initiatives
- ✅ Add 6 courses with pricing
- ✅ Add sample testimonials
- ✅ Set up all foreign keys and relationships

**Expected Output:**
```
🌱 Starting database seed...

📋 Creating settings table...
🏢 Inserting organization settings...
📖 Inserting pages...
🎯 Creating programs table...
🎓 Inserting courses...
💰 Creating pricing_plans table...
💳 Inserting pricing plans...
💝 Creating donations table...
✅ Creating course_enrollments table...
⭐ Creating testimonials table...
💬 Inserting testimonials...

✅ Database seeded successfully!

📊 Summary:
   ✓ Settings table populated
   ✓ 4 Pages created
   ✓ 6 Courses created with pricing
   ✓ 8 Programs created
   ✓ 3 Testimonials added

🚀 Your website is now ready to display live data!
```

### Option 2: Verify Database Connection First

Before seeding, test your connection:

```bash
# Test connection
psql $DATABASE_URL -c "SELECT NOW();"
```

If this fails, you'll need to fix your DATABASE_URL or database access.

## Database Structure

After seeding, your database will have these tables:

### 1. `settings` Table
Stores organization configuration:
```
- org_name_en/ar (Organization name)
- org_description_en/ar (Description)
- phone, email, address
- Social media links
- Payment information
```

### 2. `cms_content` Table
Stores pages and programs:
```
- Home page
- About page
- Contact page
- 8 Program/Service descriptions
```

### 3. `courses` Table
Stores course information:
```
- 6 complete courses
- Instructor names
- Duration and level
- Featured courses marked
- Enrollment counts
```

### 4. `pricing_plans` Table
Stores course pricing:
```
- Price for each course
- Billing cycle (one-time, monthly, etc.)
- Active status
```

### 5. `donations` Table
Tracks donations (optional):
```
- Amount and currency
- Donor information
- Payment ID
- Status tracking
```

### 6. `course_enrollments` Table
Tracks student enrollments:
```
- Student email
- Course ID
- Payment ID
- Enrollment date
```

### 7. `testimonials` Table
Stores user testimonials:
```
- Author information
- Rating and comment
- Associated course/program
- Approval status
```

## Sample Data Included

### Pages
- **Home** - Landing page content
- **About Us** - Organization history and mission
- **Contact** - Contact information
- **Privacy Policy** - Privacy policy text

### Programs (Services/Initiatives)
1. Community Education Initiative (450 participants)
2. Youth Development Program (320 participants)
3. Interfaith Dialogue Forum (180 participants)
4. Social Services & Charity (600 participants)
5. Women Empowerment Initiative (210 participants)
6. Islamic Counseling Services (95 participants)
7. Masjid Maintenance & Sustainability (280 participants)
8. Online Learning Platform (1,200 participants)

### Courses
1. **Quranic Studies Fundamentals** - $99.99 (Beginner, 12 weeks)
2. **Islamic History & Civilization** - $79.99 (Beginner, 10 weeks)
3. **Islamic Finance 101** - $129.99 (Intermediate, 8 weeks)
4. **Arabic Language Basics** - $89.99 (Beginner, 16 weeks)
5. **Islamic Ethics & Values** - $49.99 (All Levels, 6 weeks)
6. **Hadith Studies & Methodology** - $149.99 (Advanced, 14 weeks)

### Testimonials
- 3 sample testimonials from happy students
- Ratings and detailed reviews
- Associated courses

## Verifying Your Data

After seeding, verify everything worked:

```bash
# Check settings
psql $DATABASE_URL -c "SELECT * FROM settings LIMIT 5;"

# Check pages
psql $DATABASE_URL -c "SELECT title, slug FROM cms_content WHERE type = 'page';"

# Check courses
psql $DATABASE_URL -c "SELECT title, price FROM courses JOIN pricing_plans ON courses.id = pricing_plans.course_id;"

# Check programs
psql $DATABASE_URL -c "SELECT title, participants FROM programs;"
```

## Testing with the Website

After seeding:

1. **Restart the dev server:**
   ```bash
   # Stop current server (Ctrl+C)
   npm run dev
   ```

2. **Visit the website:**
   Open `http://localhost:3000`

3. **Check API endpoints:**
   - `http://localhost:3000/api/org-info` - Should show organization data
   - `http://localhost:3000/api/pages` - Should show 4 pages
   - `http://localhost:3000/api/programs` - Should show 8 programs
   - `http://localhost:3000/api/courses` - Should show 6 courses with pricing

4. **Console output should show:**
   ```
   GET /api/org-info 200 in Xms
   GET /api/pages 200 in Xms
   GET /api/programs 200 in Xms
   GET /api/courses 200 in Xms
   ```

   (No "Using fallback mock data" messages = database working!)

## Troubleshooting

### Error: `write CONNECT_TIMEOUT`
- Database server is not accessible
- Check your DATABASE_URL
- Verify firewall/network settings
- Check database service is running

### Error: `relation "settings" does not exist`
- Seed script failed partially
- Try running seed:complete again
- Or manually drop tables and start fresh:
  ```bash
  psql $DATABASE_URL -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
  npm run seed:complete
  ```

### Error: `permission denied`
- Database user doesn't have create table permission
- Contact your database administrator
- Or use different database credentials

### Website Still Shows Mock Data
- Database seed may have failed silently
- Check the console output for errors
- Try restarting dev server
- Verify API endpoints respond with real data (not mock)

## Customizing Data

### Edit Organization Info

Edit the organization settings directly in database:

```bash
psql $DATABASE_URL

-- Update organization name
UPDATE settings SET value = 'Your Organization Name' WHERE key = 'org_name_en';

-- Update email
UPDATE settings SET value = 'your-email@example.com' WHERE key = 'email';

-- Verify changes
SELECT key, value FROM settings WHERE key LIKE '%org_name%' OR key LIKE '%email%';
```

### Add New Course

```bash
psql $DATABASE_URL

INSERT INTO courses (title, slug, description, content, instructor, duration_weeks, level, status, featured, enrolled)
VALUES (
  'Your Course Title',
  'your-course-slug',
  'Course description',
  'Full course content here...',
  'Instructor Name',
  12,
  'Beginner',
  'active',
  TRUE,
  0
);

-- Get the course ID
SELECT id FROM courses WHERE slug = 'your-course-slug';

-- Add pricing (replace 123 with actual course ID)
INSERT INTO pricing_plans (course_id, name, price, billing_cycle, status)
VALUES (123, 'Full Access', 99.99, 'once', 'active');
```

### Add New Program

```bash
psql $DATABASE_URL

INSERT INTO programs (title, slug, description, content, status, featured, participants)
VALUES (
  'Your Program Name',
  'your-program-slug',
  'Program description',
  'Full program details...',
  'active',
  TRUE,
  0
);
```

## Resetting Database

To start fresh:

```bash
# Delete all data (keep schema)
psql $DATABASE_URL -c "DELETE FROM testimonials; DELETE FROM course_enrollments; DELETE FROM donations; DELETE FROM pricing_plans; DELETE FROM courses; DELETE FROM programs; DELETE FROM cms_content; DELETE FROM settings;"

# Or drop everything and reseed
psql $DATABASE_URL -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
npm run seed:complete
```

## Best Practices

1. **Regular Backups** - Always backup your database
   ```bash
   pg_dump $DATABASE_URL > backup.sql
   ```

2. **Test Before Production** - Verify all data is correct before deploying

3. **Keep Development Data Fresh** - Reseed occasionally with latest templates

4. **Monitor Testimonials** - Review user submissions before publishing

5. **Update Course Pricing** - Keep pricing current and competitive

## Next Steps

✅ Database seeded
✅ Data verified in APIs
✅ Website showing live data

Now you can:
- Customize content through database
- Add more courses and programs
- Manage student enrollments
- Process donations
- Collect testimonials

## Support

For database issues:
- Check `TROUBLESHOOTING.md`
- Review PostgreSQL logs
- Verify DATABASE_URL format
- Test connection with `psql` directly

For API issues:
- Check `PAYMENT_INTEGRATION.md`
- Review console output
- Test endpoints manually with `curl`

---

**Last Updated:** January 20, 2026
**Version:** 1.0.0
