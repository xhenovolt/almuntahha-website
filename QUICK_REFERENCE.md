# Quick Reference Guide

## 🚀 Start Development Immediately

```bash
npm install          # Install dependencies (1 min)
npm run seed         # Populate database (30 sec)
npm run dev          # Start dev server (10 sec)
```
Visit: http://localhost:3000

## 📁 Where Things Are

| Need to... | Location |
|-----------|----------|
| Edit home page | `src/app/page.js` |
| Edit nav/footer | `src/components/Navbar.jsx` or `Footer.jsx` |
| Add new page | `src/app/[pagename]/page.js` |
| Add new component | `src/components/NewComponent.jsx` |
| Add API endpoint | `src/app/api/[resource]/route.js` |
| Change colors | `src/app/globals.css` |
| Add database data | `scripts/seed.js` |
| Fetch data in component | Use hooks from `lib/hooks.js` |
| Connect to DB | Import `sql` from `lib/db.js` |

## 🎨 Most Used Hooks

```javascript
// In any 'use client' component:
import { useFetchPrograms, useFetchCourses, useFetchOrgInfo } from '@/lib/hooks';

const { programs, loading, error } = useFetchPrograms();
const { courses, loading, error } = useFetchCourses();
const { orgInfo, loading, error } = useFetchOrgInfo();
```

## 📊 Most Used Components

```jsx
// Navbar with theme toggle
<Navbar />

// Footer with org info
<Footer />

// Program card
<ProgramCard program={program} index={0} />

// Course card
<CourseCard course={course} index={0} />

// Hero section
<HeroSection />
```

## 🛠️ Most Used Tailwind Classes

```html
<!-- Containers -->
<div className="max-w-7xl mx-auto px-4">

<!-- Text sizing -->
<h1 className="text-4xl font-bold">
<p className="text-lg text-gray-600">

<!-- Grid layouts -->
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">

<!-- Buttons -->
<button className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">

<!-- Dark mode -->
<div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">

<!-- Animations with Framer -->
<motion.div initial={{}} animate={{}} transition={{}}>
```

## 🌐 API Quick Test

Open in browser:
- `http://localhost:3000/api/pages` - Test pages API
- `http://localhost:3000/api/programs` - Test programs API
- `http://localhost:3000/api/courses` - Test courses API
- `http://localhost:3000/api/org-info` - Test org settings

## 🔧 Common Tasks

### Add new page
```javascript
// src/app/newpage/page.js
'use client';
import { motion } from 'framer-motion';

export default function NewPage() {
  return (
    <div className="py-16 px-4">
      <h1 className="text-4xl font-bold">New Page</h1>
    </div>
  );
}
```

### Add new API endpoint
```javascript
// src/app/api/myresource/route.js
import sql from '@/lib/db';

export async function GET() {
  try {
    const data = await sql`SELECT * FROM my_table`;
    return Response.json(data);
  } catch (error) {
    return Response.json({ error: 'Error message' }, { status: 500 });
  }
}
```

### Use database in component
```javascript
'use client';
import sql from '@/lib/db';

// In useEffect:
const data = await sql`SELECT * FROM table WHERE id = ${id}`;
```

## 📱 Responsive Design

```html
<!-- Mobile: 1 col, Tablet: 2 col, Desktop: 3 col -->
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">

<!-- Text sizes -->
<h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl">

<!-- Padding -->
<div className="p-4 sm:p-6 md:p-8 lg:p-12">
```

## 🌙 Dark Mode

All components automatically support dark mode:
```html
<!-- Light: bg-white, Dark: bg-slate-900 -->
<div className="bg-white dark:bg-slate-900">
  <!-- Light: text-black, Dark: text-white -->
  <p className="text-slate-900 dark:text-white">
```

## 🔄 Database Updates

### Method 1: Modify seed.js
```javascript
// scripts/seed.js - Add to data arrays, then:
npm run seed
```

### Method 2: Direct SQL
```sql
-- Connect to database
psql $DATABASE_URL

-- Then run SQL
INSERT INTO table_name (...) VALUES (...);
UPDATE table_name SET ... WHERE ...;
```

## 🎯 Color Palette

Use these hex codes for consistency:
- Primary: `#003566` (blue), `#ffc300` (amber)
- Dark: `#000814`, `#001d3d`
- Secondary: `#f72585` (pink), `#7209b7` (purple), `#4cc9f0` (cyan)

## 📦 Dependencies

Main packages already installed:
- `next` - React framework
- `react` - UI library
- `tailwindcss` - Styling
- `framer-motion` - Animations
- `lucide-react` - Icons
- `postgres` - Database client
- `next-themes` - Dark mode
- `@radix-ui/*` - UI components

## ❓ Quick Troubleshooting

| Problem | Solution |
|---------|----------|
| Port 3000 in use | `lsof -ti:3000 \| xargs kill -9` |
| Database error | Check `.env.local` DATABASE_URL |
| Dark mode not working | Clear cache, refresh page |
| Data not loading | Check `/api/pages` in browser |
| Build fails | Run `npm install` again |
| Image not showing | Check URL is accessible |

## 📖 Command Reference

```bash
npm run dev        # Start development server
npm run build      # Build for production
npm start          # Start production server
npm run seed       # Populate database
npm run lint       # Check code quality
npm install        # Install dependencies
npm update         # Update dependencies
```

## 🎓 Learn More

- **Next.js**: https://nextjs.org/docs
- **React**: https://react.dev
- **Tailwind**: https://tailwindcss.com
- **Framer**: https://framer.com/motion
- **Postgres**: https://www.postgresql.org/docs/

## 🚀 Deploy Easily

### Vercel (Recommended)
```bash
npm install -g vercel
vercel login
vercel
```

### Docker
```bash
docker build -t almuntahha .
docker run -p 3000:3000 almuntahha
```

## ✅ Pre-Deployment Checklist

- [ ] Run `npm run build` - no errors
- [ ] Visit `http://localhost:3000` - loads
- [ ] Check all pages visible in nav
- [ ] Test API endpoints return data
- [ ] Dark mode toggle works
- [ ] Responsive on mobile
- [ ] All images load
- [ ] Forms submit
- [ ] No console errors (F12)

---

**Need more help?** See `SETUP.md` for detailed guide or `COMPLETION.md` for project overview.
