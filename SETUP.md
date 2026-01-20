# Al-Muntahha Website - Complete Setup Guide

## 📖 Overview

This guide provides step-by-step instructions for setting up, running, and deploying the Al-Muntahha Islamic Organization website - a fully database-driven Next.js application.

## ⚙️ System Requirements

- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher
- **PostgreSQL**: Available (Neon recommended for cloud hosting)
- **Git**: For version control
- **Text Editor**: VS Code recommended

## 🚀 Installation Steps

### Step 1: Clone or Extract Project

```bash
# Navigate to your projects directory
cd ~/projects

# Extract the almuntahha project (if downloaded as zip)
# or clone from git
git clone [repository-url]
cd almuntahha
```

### Step 2: Install Node Dependencies

```bash
npm install
```

This installs all required packages including:
- Next.js 16.1.3
- React 19.2.3
- Tailwind CSS v4
- Framer Motion
- Lucide React
- postgres (native PostgreSQL driver)
- next-themes
- All Radix UI components

### Step 3: Set Up PostgreSQL Database

#### Option A: Using Neon (Recommended)

1. Visit [neon.tech](https://neon.tech)
2. Sign up for free account
3. Create new project
4. Copy connection string from dashboard
5. Should look like: `postgresql://user:password@host:port/database?sslmode=require`

#### Option B: Local PostgreSQL

1. Install PostgreSQL locally
2. Create new database: `createdb almuntahha`
3. Connection string: `postgresql://localhost/almuntahha`

#### Option C: Docker PostgreSQL

```bash
docker run --name almuntahha-db -e POSTGRES_DB=almuntahha -e POSTGRES_PASSWORD=password -p 5432:5432 -d postgres:15
```

### Step 4: Configure Environment Variables

Create file `.env.local` in project root:

```env
# ============ Database ============
DATABASE_URL=postgresql://neondb_owner:npg_xxxxx@ep-xxxx.c-3.us-east-1.aws.neon.tech/almuntahha?sslmode=require

# ============ Site Configuration ============
NEXT_PUBLIC_SITE_NAME=Al-Muntahha
NEXT_PUBLIC_SITE_DESCRIPTION=Islamic Non-Profit Organization Supporting Community and Knowledge

# ============ Optional ============
NODE_ENV=development
```

**Important Variables**:

| Variable | Required | Default | Example |
|----------|----------|---------|---------|
| `DATABASE_URL` | ✅ Yes | - | `postgresql://...` |
| `NEXT_PUBLIC_SITE_NAME` | ❌ No | Al-Muntahha | Your organization name |
| `NEXT_PUBLIC_SITE_DESCRIPTION` | ❌ No | - | Your description |
| `NODE_ENV` | ❌ No | development | development/production |

### Step 5: Populate Database with Initial Data

The seed script will create:
- ✅ Organization settings (name, email, phone, social links)
- ✅ 6 Pages (home, about, programs, courses, donate, contact)
- ✅ 8 Programs (Ramadhan, Qurbani, Iftar, etc.)
- ✅ 6 Courses with modules and lessons
- ✅ Sample media with images

Run seed script:

```bash
npm run seed
```

**Output should show**:
```
🌱 Starting database seeding...
📝 Creating organization settings...
✅ Completed: Created X settings
📝 Creating pages...
✅ Completed: Created 6 pages
📝 Creating programs...
✅ Completed: Created 8 programs
... (more items)
✨ Database seeding completed successfully!
```

⚠️ **Troubleshooting Seed**:

If seed fails:
1. Verify `DATABASE_URL` is correct
2. Check database is accessible
3. For Neon: verify SSL mode is enabled
4. Check PostgreSQL is running
5. Review error message in console

## 🎯 Running the Website

### Development Mode

```bash
npm run dev
```

Then open your browser:
- **Homepage**: http://localhost:3000
- **API Pages**: http://localhost:3000/api/pages
- **Hot Reload**: Changes auto-refresh in browser

### Production Mode

```bash
# Build optimized version
npm run build

# Start production server
npm start
```

## 🧪 Testing the Setup

After `npm run dev`, verify everything works:

### 1. Test Homepage
- Open http://localhost:3000
- Should see animated hero section
- Programs and courses should display
- Theme toggle button should work

### 2. Test API Endpoints

Open these URLs in browser (should return JSON):

```
http://localhost:3000/api/pages
http://localhost:3000/api/pages/home
http://localhost:3000/api/programs
http://localhost:3000/api/courses
http://localhost:3000/api/org-info
http://localhost:3000/api/media
```

### 3. Test Dark Mode
- Click theme toggle (moon/sun icon) in navbar
- Website should switch to dark mode
- Colors should change appropriately

### 4. Test Responsive Design
- Press F12 to open developer tools
- Click responsive device icon
- Test mobile, tablet, desktop views

### 5. Test Database Connection
- Check browser console (F12)
- Should see no "DATABASE_ERROR" messages
- Data should load without errors

## 🌐 Understanding the Architecture

### Frontend Structure
```
Request Flow:
User Browser → Next.js Page Component → Custom Hook → Fetch API
              ↓
         Database ← API Route Handler ← SQL Query
```

### Key Files

**Database Connection** (`lib/db.js`):
- Singleton postgres client
- Connection pooling (max 20)
- Query helper functions

**Custom Hooks** (`lib/hooks.js`):
- `useFetchPages()` - Get all pages
- `useFetchPageBySlug(slug)` - Get single page
- `useFetchPrograms()` - Get all programs
- `useFetchCourses()` - Get all courses
- `useFetchOrgInfo()` - Get org information
- `useFetchMedia()` - Get media items

**API Routes** (`app/api/`):
- Server-side SQL queries
- Parameterized queries (safe from injection)
- JSON response format

**Components** (`components/`):
- Reusable React components
- Use client directive for interactivity
- Styled with Tailwind CSS

**Pages** (`app/`):
- Home, About, Programs, Courses, Donate, Contact
- Dynamic data from hooks
- Responsive layouts

## 📝 Updating Content

### Method 1: Database Direct (Advanced)

Connect to database and run SQL:

```sql
-- Add new program
INSERT INTO cms_content (title_en, title_ar, content_en, content_ar, slug, type, status)
VALUES (
  'New Program',
  'برنامج جديد',
  'Program content...',
  'محتوى البرنامج...',
  'new-program',
  'post',
  'published'
);

-- Update organization name
UPDATE settings SET value = 'New Name' WHERE key = 'org_name_en';

-- Add new course
INSERT INTO courses (title_en, title_ar, description_en, slug, status)
VALUES (
  'New Course',
  'كورس جديد',
  'Description...',
  'new-course',
  'published'
);
```

### Method 2: Modify Seed Script (Easy)

Edit `scripts/seed.js` to add more content:

```javascript
// Add to programsData array
{
  title_en: 'New Program',
  title_ar: 'برنامج جديد',
  content_en: 'Description...',
  content_ar: 'الوصف...',
  slug: 'new-program',
  type: 'post',
  status: 'published'
}
```

Then run: `npm run seed`

## 🚀 Deployment

### Deploy to Vercel (Recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Login to Vercel
vercel login

# Deploy
vercel
```

**Or connect GitHub**:
1. Push code to GitHub
2. Visit vercel.com
3. Import project from GitHub
4. Add environment variables
5. Auto-deploy on push

### Deploy to Other Services

**AWS (EC2)**:
```bash
# SSH into instance
ssh -i key.pem ec2-user@instance-ip

# Clone and setup
git clone [repo]
cd almuntahha
npm install
npm run build
npm start
```

**Docker Deployment**:
```bash
# Create Dockerfile
docker build -t almuntahha .
docker run -p 3000:3000 almuntahha
```

**Environment on Production**:
```
DATABASE_URL=postgresql://... (your production DB)
NODE_ENV=production
```

## 🔒 Security Best Practices

1. **Never commit `.env.local`**: Add to `.gitignore`
2. **Use strong passwords**: For database credentials
3. **Enable SSL**: For database connection (default in Neon)
4. **Validate inputs**: On API routes
5. **Rate limiting**: Consider adding for APIs
6. **CORS headers**: Configure if needed

## 📚 File Locations Reference

| Component | Location | Purpose |
|-----------|----------|---------|
| Home Page | `src/app/page.js` | Homepage content |
| About Page | `src/app/about/page.js` | About section |
| Navbar | `src/components/Navbar.jsx` | Navigation |
| Footer | `src/components/Footer.jsx` | Footer |
| Styles | `src/app/globals.css` | Global CSS |
| Database Util | `lib/db.js` | DB connection |
| Hooks | `lib/hooks.js` | Data fetching |
| Seed Script | `scripts/seed.js` | Initial data |
| Dependencies | `package.json` | Node packages |

## 🐛 Common Issues & Solutions

### Issue: "Cannot find module 'postgres'"

**Solution**: Run `npm install`

### Issue: "Database connection refused"

**Solution**:
1. Check DATABASE_URL is correct
2. Verify PostgreSQL is running
3. Check network/firewall
4. Test connection string

### Issue: "Port 3000 already in use"

**Solution**: 
```bash
# Kill process using port 3000
lsof -ti:3000 | xargs kill -9

# Or use different port
npm run dev -- -p 3001
```

### Issue: "Dark mode not working"

**Solution**:
1. Clear browser cache
2. Check `next-themes` is installed
3. Hard refresh (Ctrl+Shift+R)
4. Check `suppressHydrationWarning` in layout

### Issue: "Images not loading"

**Solution**:
1. Check image URLs in database
2. Verify Unsplash URLs are accessible
3. Check browser console for errors
4. Verify CORS not blocking

## 📞 Getting Help

**Check these resources**:
1. README.md in project root
2. Database schema documentation
3. API route handlers for query examples
4. Component code for usage patterns
5. Browser console (F12) for errors

**Common commands reference**:

```bash
# Development
npm run dev           # Start dev server
npm run build        # Build for production
npm start            # Start production server
npm run seed         # Populate database
npm run lint         # Check code quality

# Database
npm run seed         # Run seed script
psql $DATABASE_URL   # Connect to PostgreSQL

# Troubleshooting
node -v              # Check Node version
npm -v               # Check npm version
cat .env.local       # View environment variables
```

## ✅ Setup Checklist

Before considering setup complete:

- [ ] Node.js 18+ installed
- [ ] Project extracted/cloned
- [ ] `npm install` completed
- [ ] `.env.local` created with DATABASE_URL
- [ ] PostgreSQL accessible
- [ ] `npm run seed` successful
- [ ] `npm run dev` starts without errors
- [ ] http://localhost:3000 loads
- [ ] Pages display content from database
- [ ] API endpoints return JSON
- [ ] Dark mode toggle works
- [ ] Responsive design working

## 🎉 You're Ready!

Your Al-Muntahha website is now fully set up and running. 

**Next steps**:
1. Explore the website
2. Update content in database
3. Customize colors/styling
4. Deploy to production
5. Set up continuous deployment

---

**For detailed documentation**, see:
- Database schema docs
- Component documentation  
- API endpoint reference
- Deployment guides

**Built with ❤️ for Al-Muntahha Islamic Organization**
