# LMS vs CMS Authentication Architecture

## System Architecture Overview

```
┌──────────────────────────────────────────────────────────────────────────┐
│                     AL-MUNTAHHA AUTHENTICATION SYSTEM                    │
└──────────────────────────────────────────────────────────────────────────┘

                              ┌─────────────────┐
                              │   home page     │
                              │   /             │
                              └────────┬────────┘
                                       │
                      ┌────────────────┼────────────────┐
                      │                │                │
            ┌─────────▼────────┐ ┌────▼──────────┐ ┌──▼──────────────┐
            │   /courses       │ │   /programs   │ │   /donate       │
            │   (Browse)       │ │   (Browse)    │ │   (Browse)      │
            └────────┬─────────┘ └───────────────┘ └─────────────────┘
                     │
                     │ User clicks "Enroll" or "Sign In to Enroll"
                     │
                ┌────▼──────────────────────────────────────┐
                │   CourseCard Component                    │
                │   - Checks session state                  │
                │   - handleCourseAccess() handler          │
                │   - useCurrentSession() hook              │
                └────┬──────────────────┬───────────────────┘
                     │                  │
          ┌──────────▼────────┐    ┌───▼─────────────┐
          │   Signed In?      │    │                 │
          │   session check   │    │                 │
          └──┬──────────────┬─┘    │                 │
             │              │      │                 │
         YES │              │ NO   │                 │
             │              │      └─────────────────┘
             │              │
    ┌────────▼──────┐   ┌───▼─────────────────────────┐
    │ Go to course  │   │ useRouter.push()            │
    │ /courses/:    │   │ /lms/auth/login?redirect=   │
    │ slug          │   │ /courses/slug               │
    │               │   └───┬─────────────────────────┘
    │               │       │
    │               │   ┌───▼──────────────────────────┐
    │               │   │ /lms/auth/login page.js      │
    │               │   │ Renders: SharedAuthForm      │
    │               │   │ Props:                       │
    │               │   │  - title: "Al-Muntahha"      │
    │               │   │  - system: "lms"             │
    │               │   │  - dashboard: "/dashboard"   │
    │               │   └───┬──────────────────────────┘
    │               │       │
    │               │   ┌───▼──────────────────────────┐
    │               │   │ SharedAuthForm Component     │
    │               │   │ - Email input                │
    │               │   │ - Password input             │
    │               │   │ - Submit button              │
    │               │   │ - Customizable colors        │
    │               │   └───┬──────────────────────────┘
    │               │       │
    │               │   ┌───▼──────────────────────────┐
    │               │   │ /api/auth/login (POST)       │
    │               │   │ Returns: User session data   │
    │               │   └───┬──────────────────────────┘
    │               │       │
    │               │   ┌───▼──────────────────────────┐
    │               │   │ addSession() - store session │
    │               │   │ router.push(dashboardPath)   │
    │               │   └───┬──────────────────────────┘
    │               │       │
    │               │   ┌───▼──────────────────────────┐
    │               │   │ /dashboard                   │
    │               │   │ (User signed in)             │
    │               │   │ Automatically redirects      │
    │               │   │ to original course:          │
    │               │   │ /courses/slug                │
    │               │   └──────────────────────────────┘
    │               │
    │   ┌───────────▼─────────────────────────────────┐
    │   │ Course Page: /courses/:slug                 │
    │   │ User now has access to course content       │
    │   │ Button changed to blue "Enroll Now"         │
    │   └──────────────────────────────────────────────┘
    │
    └────────────────────────────────┬────────────────┘
                                     │
                            ┌────────▼────────────┐
                            │ POST /api/          │
                            │ enrollments         │
                            │ Create enrollment   │
                            └─────────────────────┘
```

---

## Component Interaction Diagram

```
                        ┌──────────────────────────────┐
                        │      Navbar.jsx              │
                        │  ┌────────────────────────┐  │
                        │  │ if !session:           │  │
                        │  │   Show LMS | CMS btns  │  │
                        │  │ else:                  │  │
                        │  │   Show user avatar     │  │
                        │  └────────────────────────┘  │
                        └──┬──────────────────┬────────┘
                           │                  │
                  ┌────────▼────────┐  ┌─────▼──────────────┐
                  │ /lms/auth/login │  │ /cms/auth/login    │
                  │                 │  │                    │
                  │ Uses:           │  │ Uses:              │
                  │ SharedAuthForm  │  │ SharedAuthForm     │
                  │ system="lms"    │  │ system="cms"       │
                  │                 │  │                    │
                  │ Styling:        │  │ Styling:           │
                  │ Amber gradient  │  │ Blue gradient      │
                  │ Learning badge  │  │ CMS badge          │
                  └────────┬────────┘  └─────┬──────────────┘
                           │                 │
                           └────────┬────────┘
                                    │
                    ┌───────────────▼────────────────────┐
                    │  SharedAuthForm Component          │
                    │  ┌─────────────────────────────┐   │
                    │  │ Props:                      │   │
                    │  │ - title                     │   │
                    │  │ - subtitle                  │   │
                    │  │ - system ("lms" or "cms")   │   │
                    │  │ - registerPath              │   │
                    │  │ - dashboardPath             │   │
                    │  │ - system-specific colors    │   │
                    │  └─────────────────────────────┘   │
                    │  ┌─────────────────────────────┐   │
                    │  │ Renders:                    │   │
                    │  │ - Logo with badge           │   │
                    │  │ - Email/Password form       │   │
                    │  │ - System-specific styling   │   │
                    │  │ - Error messages            │   │
                    │  │ - Forgot password link      │   │
                    │  │ - Register link             │   │
                    │  └─────────────────────────────┘   │
                    └───────────────┬────────────────────┘
                                    │
                  ┌─────────────────┴──────────────────┐
                  │                                    │
            ┌─────▼────────────┐              ┌───────▼───────┐
            │ Sign in success  │              │ Form error    │
            │ handleSubmit()   │              │ Shows message │
            └─────┬────────────┘              └───────────────┘
                  │
         ┌────────▼──────────────┐
         │ POST /api/auth/login  │
         │ { email, password,    │
         │   system }            │
         └────────┬──────────────┘
                  │
         ┌────────▼──────────────┐
         │ addSession()          │
         │ Store in localStorage │
         └────────┬──────────────┘
                  │
         ┌────────▼──────────────┐
         │ router.push()         │
         │ Navigate to           │
         │ dashboardPath         │
         └──────────────────────┘


            ┌──────────────────────────────┐
            │     CourseCard.jsx           │
            │                              │
            │ handleCourseAccess() {       │
            │   if (!session) {            │
            │     → /lms/auth/login?       │
            │        redirect=course       │
            │   } else {                   │
            │     → /courses/slug          │
            │   }                          │
            │ }                            │
            │                              │
            │ Dependencies:                │
            │ - useCurrentSession()        │
            │ - useRouter()                │
            │ - useRouter.push()           │
            └──────────────────────────────┘
```

---

## Data Flow Diagram

```
                    User on /courses page
                            │
                            ▼
        ┌──────────────────────────────────────┐
        │  Browser calls useCurrentSession()   │
        │  ┌────────────────────────────────┐  │
        │  │ Checks multi-user-session.js:  │  │
        │  │ - Session in localStorage?     │  │
        │  │ - Active session object?       │  │
        │  └────────────────────────────────┘  │
        └──────────────────┬───────────────────┘
                           │
                 ┌─────────┴─────────┐
                 │                   │
            ┌────▼────────┐    ┌─────▼────────┐
            │ Session      │    │ No Session   │
            │ found        │    │ (null)       │
            └────┬────────┘    └─────┬────────┘
                 │                   │
        ┌────────▼────────┐   ┌──────▼──────────────┐
        │ CourseCard:     │   │ CourseCard:         │
        │ - session = obj │   │ - session = null    │
        │ - Show blue btn │   │ - Show amber btn    │
        │ "Enroll Now"    │   │ "Sign In to Enroll" │
        └────┬────────────┘   └──────┬──────────────┘
             │                        │
        ┌────▼────────────────────────▼──────┐
        │  User clicks course button         │
        └────┬─────────────────────────┬─────┘
             │                         │
        ┌────▼────────┐         ┌──────▼──────────────┐
        │ onClick (no │         │ onClick (no session)│
        │ auth gate)  │         │                    │
        │             │         │ href property:     │
        │ router.push │         │ /lms/auth/login?   │
        │ /courses/   │         │ redirect=/courses/ │
        │ slug        │         │ slug               │
        └────┬────────┘         └──────┬──────────────┘
             │                         │
        ┌────▼────────┐         ┌──────▼──────────────┐
        │ Go to course│         │ Go to login        │
        │ immediately │         │ Show signin form    │
        └─────────────┘         └──────┬──────────────┘
                                      │
                            ┌────────▼───────────┐
                            │ User enters        │
                            │ email/password     │
                            └────────┬───────────┘
                                    │
                            ┌────────▼───────────┐
                            │ POST /api/auth/    │
                            │ login              │
                            └────────┬───────────┘
                                    │
                            ┌────────▼───────────┐
                            │ Response: User obj │
                            │ + auth token       │
                            └────────┬───────────┘
                                    │
                            ┌────────▼───────────┐
                            │ addSession()       │
                            │ Store to storage   │
                            └────────┬───────────┘
                                    │
                            ┌────────▼───────────┐
                            │ router.push()      │
                            │ /dashboard         │
                            │ (from dashboardPath│
                            │ prop)              │
                            └────────┬───────────┘
                                    │
                            ┌────────▼───────────┐
                            │ Page loads, detects│
                            │ redirect param:    │
                            │ ?redirect=/courses/│
                            │ slug               │
                            └────────┬───────────┘
                                    │
                            ┌────────▼───────────┐
                            │ Auto-redirect to   │
                            │ /courses/slug      │
                            └────────┬───────────┘
                                    │
                            ┌────────▼───────────┐
                            │ Course page loads  │
                            │ User can now       │
                            │ access content     │
                            └────────────────────┘
```

---

## Authentication State Machine

```
┌──────────────────────────────────────────────────────────┐
│             AUTHENTICATION STATE MACHINE                 │
└──────────────────────────────────────────────────────────┘

                    ┌──────────────────┐
                    │   NOT SIGNED IN   │
                    │   session = null  │
                    └────┬─────────┬────┘
                         │         │
        ┌────────────────┘         └────────────────┐
        │                                            │
        │ Click "LMS" ->                │ Click "CMS" ->
        │ /lms/auth/login           │ /cms/auth/login
        │                                            │
        │  ┌─────────────────────────┐              │
        │  │  SIGNING IN (LMS Page)  │              │
        │  │  Entering credentials   │              │
        │  └────────────┬────────────┘              │
        │               │                            │
        │               │ Submit form                │
        │               ▼                            │
        │  ┌─────────────────────────┐              │
        │  │  AUTHENTICATING         │              │
        │  │  Server validates       │              │
        │  │  Credentials            │              │
        │  └────────┬────────────────┘              │
        │           │                               │
        │     ┌─────┴─────┐                        │
        │     │           │                        │
        │     │ Success   │ Failure               │
        │     ▼           ▼                        │
        │  ┌────────┐  ┌────────────────┐         │
        │  │ SIGNED │  │ Error shown    │         │
        │  │ IN     │  │ Stay on login  │         │
        │  │ LMS    │  │ Clear password │         │
        │  └───┬────┘  └────────────────┘         │
        │      │            │                     │
        │      │            └────────┐            │
        │      │                     │            │
        │      │ User can now:       │ User tries │
        │      │ - Access courses    │ again      │
        │      │ - View dashboards   └────┬───────┘
        │      │ - See user avatar        │
        │      │   in navbar               │
        │      │                          │
        │      │ Click sign out ◄─────────┘
        │      │                          │
        │      └──────────┬───────────────┘
        │                 │
        │  ┌──────────────▼──────────────┐
        │  │  SIGNING OUT               │
        │  │  Clear session from storage│
        │  └──────────────┬──────────────┘
        │                 │
        │  ┌──────────────▼──────────────┐
        │  │  SIGNED OUT                 │
        │  │  Return to: NOT SIGNED IN   │
        │  └─────────────────────────────┘
        │                                  
        └──────────────────────────────────┘


            Similarly for CMS:
            "CMS" button → /cms/auth/login → /cms/dashboard after signin
```

---

## URL Routing Map

```
┌────────────────────────────────────────────────────────────────┐
│                   URL ROUTING MAP                              │
└────────────────────────────────────────────────────────────────┘

PUBLIC ROUTES (No Auth Required):
├── /                        → Home page
├── /about                   → About page
├── /programs                → Programs listing
├── /courses                 → Course browsing
├── /courses/:slug           → Course details (public)
├── /donate                  → Donation page
└── /contact                 → Contact page

AUTHENTICATION ROUTES:
├── /login                   → Legacy (deprecated)
├── /lms/auth/login         → LMS login (MAIN)
│   └── Query params:
│       ?redirect=/courses/slug   → Auto-redirect after login
└── /cms/auth/login         → CMS login
    └── Query params:
        ?redirect=/cms/dashboard  → Auto-redirect after login

LMS PROTECTED ROUTES:
├── /dashboard              → LMS User Dashboard
├── /courses/:slug/lessons  → Course lessons (gated)
└── /enrollments/:id        → User enrollments

CMS PROTECTED ROUTES:
├── /cms/dashboard          → CMS Admin Dashboard
├── /cms/pages              → Page management
├── /cms/media              → Media library
└── /cms/content            → Content editor

REDIRECT FLOW:
1. User on /courses (unsigned)
2. Clicks "Enroll"
3. Redirects to /lms/auth/login?redirect=/courses/my-course
4. User signs in
5. Automatically goes to /courses/my-course
```

---

## Component Props & Integration

```
┌────────────────────────────────────────────────────────────────┐
│                  COMPONENT INTEGRATION GUIDE                   │
└────────────────────────────────────────────────────────────────┘

1. CourseCard.jsx
   ├── Props:
   │   ├── course (object) - Course data
   │   ├── index (number) - For animation delay
   │   └── viewMode (string) - "grid" or "list"
   │
   ├── Hooks Used:
   │   ├── useCurrentSession() → Gets session state
   │   └── useRouter() → Navigation
   │
   └── Key Function:
       handleCourseAccess(e)
       ├── Check: if (!session)
       ├── True: router.push(/lms/auth/login?redirect=...)
       └── False: router.push(/courses/slug)

2. Navbar.jsx
   ├── Hooks Used:
   │   └── useCurrentSession() → Gets session state
   │
   ├── Conditional Render:
   │   ├── if (session): Show user avatar + dropdown
   │   └── else: Show LMS and CMS signin buttons
   │
   └── Links:
       ├── LMS: href="/lms/auth/login"
       └── CMS: href="/cms/auth/login"

3. SharedAuthForm.jsx
   ├── Props:
   │   ├── title (string) - Page title
   │   ├── subtitle (string) - Page subtitle
   │   ├── registerPath (string) - Sign up link
   │   ├── dashboardPath (string) - Redirect after login
   │   └── system (string) - "lms" or "cms"
   │
   ├── Hooks Used:
   │   ├── useState() - Form inputs
   │   └── useRouter() - Navigation
   │
   └── Color Scheme by System:
       ├── LMS: Amber (from-amber-400 to-amber-500)
       └── CMS: Blue (from-blue-400 to-blue-500)

4. AuthContext.jsx
   ├── Exports:
   │   ├── AuthProvider (component)
   │   └── useAuthSystem() (hook)
   │
   ├── Context Value:
   │   ├── system: "lms" | "cms"
   │   ├── isLMS: boolean
   │   ├── isCMS: boolean
   │   ├── getLoginPath(): string
   │   ├── getRegisterPath(): string
   │   └── getDashboardPath(): string
   │
   └── Usage:
       const { system, getLoginPath } = useAuthSystem();

5. useAuthCheck.js Hook
   ├── Parameters:
   │   └── system (string) - "lms" (default) or "cms"
   │
   ├── Returns Object:
   │   ├── isAuthenticated: boolean
   │   ├── session: object | null
   │   ├── requireAuth(path): boolean
   │   └── checkAndNavigate(path): void
   │
   └── Usage:
       const { isAuthenticated, session } = useAuthCheck('lms');
       if (!isAuthenticated) { /* require login */ }
```

---

**Last Updated:** March 1, 2026
**Architecture Version:** 1.0
**Auth System:** LMS/CMS Differentiated
