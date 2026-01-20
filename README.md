# Al-Muntahha Islamic Organization Website & LMS

A world-class, production-grade Islamic Learning Management System (LMS) and organization website for Al-Muntahha, built with Next.js, PostgreSQL, and modern web technologies.

**🎉 Status**: PRODUCTION READY - Learner Experience Complete ✅

---

## 📚 Learner Experience Features

✅ **Advanced Course Catalog** with filtering, search, and sorting  
✅ **Dynamic Course Pages** with full syllabus and instructor profiles  
✅ **Session-Aware Resume** - Continue from where you left off  
✅ **Learner Dashboard** - Track progress and enrolled courses  
✅ **Flexible Pricing** - Free and paid courses  
✅ **Enrollment System** - Modal-based enrollment flow  
✅ **Dark Mode** - Complete dark/light mode support  
✅ **7 Islamic Demo Courses** - Fully seeded and ready  
✅ **Mobile Responsive** - Works perfectly on all devices  

**📖 See [LEARNER_EXPERIENCE.md](./LEARNER_EXPERIENCE.md) for complete feature documentation**

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Set Up Environment
Create `.env.local`:
```env
DATABASE_URL=postgresql://user:password@host:port/database?sslmode=require
NEXT_PUBLIC_SITE_NAME=Al-Muntahha
NEXT_PUBLIC_SITE_DESCRIPTION=Islamic Non-Profit Organization
```

### 3. Populate Database
```bash
npm run seed
```

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000)

## ✨ Features

- **Fully Database-Driven**: All content stored in PostgreSQL
- **Responsive Design**: Mobile-first responsive layout
- **Dark/Light Mode**: Built-in theme switching
- **Multilingual**: Full Arabic/English support
- **Beautiful Animations**: Framer Motion transitions
- **Modern UI**: Tailwind CSS + Shadcn UI + Lucide React
- **Multiple Payment Methods**: WhatsApp, PayPal, Stripe, Bank Transfer
- **Dynamic Pages**: Home, About, Programs, Courses, Donate, Contact

## 🛠 Tech Stack

- **Framework**: Next.js 16.1.3
- **Database**: PostgreSQL (Neon)
- **Styling**: Tailwind CSS v4
- **Components**: Radix UI, Shadcn UI
- **Icons**: Lucide React
- **Animations**: Framer Motion
- **Theme**: next-themes

## 📁 Project Structure

```
src/
├── app/
│   ├── page.js                    # Home page
│   ├── about/page.js              # About page
│   ├── programs/page.js           # Programs listing
│   ├── courses/page.js            # Courses listing
│   ├── donate/page.js             # Donation page
│   ├── contact/page.js            # Contact page
│   ├── layout.js                  # Root layout
│   ├── globals.css                # Global styles
│   └── api/
│       ├── pages/                 # Pages API endpoints
│       ├── programs/              # Programs API endpoints
│       ├── courses/               # Courses API endpoints
│       ├── org-info/              # Organization API
│       └── media/                 # Media API
├── components/
│   ├── Navbar.jsx                 # Navigation bar
│   ├── Footer.jsx                 # Footer
│   ├── HeroSection.jsx            # Hero section
│   ├── ProgramCard.jsx            # Program card
│   ├── CourseCard.jsx             # Course card
│   └── Providers.jsx              # Theme provider
└── lib/
    ├── db.js                      # Database utilities
    └── hooks.js                   # Custom React hooks
```

## 📚 API Routes

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/pages` | GET | Get all published pages |
| `/api/pages/:slug` | GET | Get page by slug |
| `/api/programs` | GET | Get all programs |
| `/api/programs/:slug` | GET | Get program by slug |
| `/api/courses` | GET | Get all courses |
| `/api/courses/:slug` | GET | Get course with modules/lessons |
| `/api/org-info` | GET | Get organization information |
| `/api/media` | GET | Get all media items |

## 🪝 Custom Hooks

```javascript
// Pages
const { pages, loading, error } = useFetchPages();
const { page, loading, error } = useFetchPageBySlug(slug);

// Programs  
const { programs, loading, error } = useFetchPrograms();
const { program, loading, error } = useFetchProgramBySlug(slug);

// Courses
const { courses, loading, error } = useFetchCourses();
const { course, loading, error } = useFetchCourseBySlug(slug);

// Organization
const { orgInfo, loading, error } = useFetchOrgInfo();
const { media, loading, error } = useFetchMedia();
```

## 🎨 Color Palette

**Primary Colors**:
- Dark Navy: `#000814`
- Navy: `#001d3d`
- Blue: `#003566`
- Amber: `#ffc300`, `#ffd60a`

**Secondary Colors**:
- Pink: `#f72585`
- Purple: `#7209b7`
- Blue: `#3a0ca3`, `#4361ee`
- Cyan: `#4cc9f0`

## 📱 Pages

| Page | Route | Features |
|------|-------|----------|
| Home | `/` | Hero, featured programs/courses, CTA |
| About | `/about` | Mission, values, contact info, social links |
| Programs | `/programs` | Program grid, filters, donation CTA |
| Courses | `/courses` | Course grid, pricing, features |
| Donate | `/donate` | Donation amounts, payment methods |
| Contact | `/contact` | Contact form, multiple channels |

## 🚀 Build & Deploy

### Development
```bash
npm run dev
```

### Production Build
```bash
npm run build
npm start
```

### Deploy to Vercel
```bash
vercel
```

## 🔐 Database Notes

- Uses postgres client (native driver)
- Connection pooling: max 20 connections
- Singleton pattern prevents connection exhaustion
- All queries use parameterized statements (SQL injection safe)

## 🐛 Troubleshooting

**Connection Issues**:
- Check `DATABASE_URL` in `.env.local`
- Verify PostgreSQL accessibility
- Check SSL mode configuration

**Dark Mode Issues**:
- Clear browser cache
- Check `next-themes` installation
- Verify `suppressHydrationWarning` in HTML

**Data Not Loading**:
- Visit `/api/pages` to test API
- Run `npm run seed` to populate database
- Check console for errors

## 📞 Support

Refer to the database schema documentation for detailed information about the data structure and relationships.

## 📄 License

Proprietary - Al-Muntahha Islamic Non-Profit Organization

---

**Built with ❤️ for Al-Muntahha**
