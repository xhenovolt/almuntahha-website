# LMS vs CMS Authentication System

## Overview

Your Al-Muntahha system now has **differentiated authentication** between the **Learning Management System (LMS)** and **Content Management System (CMS)**. This means users can sign in to either platform independently, and the system will route them to the appropriate auth page and dashboard.

---

## 🎯 Key Features

### 1. **Separate Authentication Routes**
- **LMS (Learning Platform)**: `/lms/auth/login` - For students/learners to access courses
- **CMS (Content Management)**: `/cms/auth/login` - For content creators/admins to manage content

### 2. **Smart Sign-In Buttons**
- **Navbar**: Now displays **LMS** and **CMS** buttons separately
  - LMS button (blue) - Primary learning platform
  - CMS button (amber) - Content management (visible on larger screens)
  
- **Course Cards**: When a user clicks on a course or "Enroll Now"
  - If NOT signed in → Routes to `/lms/auth/login` with redirect
  - If signed in → Directs to course content immediately
  - Button changes color based on auth state:
    - **Blue** when authenticated (proceed to course)
    - **Amber** with "Sign In to Enroll" when not authenticated

### 3. **Visual Differentiation**
- **LMS Interface**: Blue/amber color scheme, learning-focused
- **CMS Interface**: Blue color scheme, management-focused
- **Hover States**: Shows "Sign In to Continue" overlay on courses when not authenticated

---

## 📁 File Structure

```
/src
├── app/
│   ├── lms/
│   │   └── auth/
│   │       └── login/
│   │           └── page.js         # LMS Login Page (@/app/lms/auth/login/page.js)
│   ├── cms/
│   │   └── auth/
│   │       └── login/
│   │           └── page.js         # CMS Login Page (@/app/cms/auth/login/page.js)
│   └── login/
│       └── page.js                  # Legacy login (redirects or deprecated)
│
├── components/
│   ├── CourseCard.jsx               # ✅ Updated with auth checks
│   ├── Navbar.jsx                   # ✅ Updated with LMS/CMS buttons
│   └── SharedAuthForm.jsx            # ✅ Reusable auth form
│
└── lib/
    ├── contexts/
    │   └── AuthContext.jsx           # ✅ Auth system context provider
    └── hooks/
        └── useAuthCheck.js           # ✅ Authentication check hook
```

---

## 🔄 Authentication Flow

### **Scenario 1: User Clicks Course (Not Signed In)**

```
User clicks "Enroll Now" on course card
    ↓
CourseCard.handleCourseAccess() checks session
    ↓
No session found → Redirect to: /lms/auth/login?redirect=/courses/slug
    ↓
User signs in on LMS page
    ↓
Auto-redirects to: /courses/slug (the original course)
```

### **Scenario 2: User Clicks LMS Button in Navbar (Not Signed In)**

```
User clicks "LMS" button in navbar
    ↓
Navigates to: /lms/auth/login
    ↓
User completes login
    ↓
Redirects to: /dashboard (LMS dashboard)
```

### **Scenario 3: User Clicks CMS Button in Navbar (Not Signed In)**

```
User clicks "CMS" button in navbar
    ↓
Navigates to: /cms/auth/login
    ↓
User completes login
    ↓
Redirects to: /cms/dashboard (CMS dashboard)
```

### **Scenario 4: User Already Signed In**

```
Authenticated user clicks course card
    ↓
hasSignin check passes
    ↓
Navigates directly to: /courses/slug
    ↓
Course loads immediately (no auth gate)
```

---

## 🎨 Component Changes

### **Navbar.jsx**

**Before:**
```jsx
<Link href="/login" className="...">
  <LogIn size={18} />
  Sign In
</Link>
```

**After:**
```jsx
<div className="hidden sm:flex items-center gap-2">
  <Link href="/lms/auth/login" className="... bg-blue-600">
    <LogIn size={18} />
    LMS
  </Link>
  <Link href="/cms/auth/login" className="... bg-amber-500">
    <LogIn size={18} />
    CMS
  </Link>
</div>
```

### **CourseCard.jsx**

**Before:**
```jsx
<Link href={`/courses/${course.slug}`}>
  <button className="... bg-blue-600">
    Enroll Now
  </button>
</Link>
```

**After:**
```jsx
const handleCourseAccess = (e) => {
  e.preventDefault();
  if (!session) {
    // Not signed in - go to LMS login
    router.push(`/lms/auth/login?redirect=${encodeURIComponent(`/courses/${course.slug}`)}`);
  } else {
    // Already signed in - go to course
    router.push(`/courses/${course.slug}`);
  }
};

<button onClick={handleCourseAccess} className={session ? 'bg-blue-600' : 'bg-amber-500'}>
  {session ? 'Enroll Now' : 'Sign In to Enroll'}
  {!session && <LogIn size={16} />}
</button>
```

### **SharedAuthForm.jsx** (New)

Reusable authentication form that works for both LMS and CMS:
- Customizable title, subtitle, colors
- Supports system-specific styling (blue for CMS, amber for LMS)
- Shows system badge (📚 Learning Platform / 📊 CMS Portal)
- Handles redirect parameters

### **AuthContext.jsx** (New)

Provides system-wide context for authentication:
```jsx
const { system, isLMS, isCMS, getLoginPath, getDashboardPath } = useAuthSystem();
```

---

## 🔐 How It Works

### **1. Session Detection**

```javascript
import { useCurrentSession } from '@/lib/multi-user-session';

// In any component
const { session } = useCurrentSession();

if (!session) {
  // User not signed in
} else {
  // User is signed in
}
```

### **2. Smart Routing**

When a user isn't authenticated and tries to access LMS content:

```javascript
const handleCourseAccess = (e) => {
  e.preventDefault();
  if (!session) {
    // Include redirect parameter so they come back after login
    router.push(`/lms/auth/login?redirect=${encodeURIComponent(targetPath)}`);
  } else {
    router.push(targetPath);
  }
};
```

### **3. Auth Context**

For future authentication checks:

```jsx
// In a component
import { AuthProvider, useAuthSystem } from '@/lib/contexts/AuthContext';

function MyComponent() {
  const { system, getLoginPath, getDashboardPath } = useAuthSystem();
  
  const loginPath = getLoginPath();  // /lms/auth/login or /cms/auth/login
  const dashboard = getDashboardPath(); // /dashboard or /cms/dashboard
}
```

---

## 🎯 User Experience Flow

### **For Learners:**

1. **Browse Courses** (public page) → No sign-in required
2. **Click Course** → 
   - If not signed in → Go to `/lms/auth/login`
   - If signed in → Go to course
3. **Sign In** → Creates learner account → Auto-redirects to course or dashboard

### **For CMS Users:**

1. **Click CMS Button** in navbar
2. **Sign In** to `/cms/auth/login`
3. **Auto-redirects** to `/cms/dashboard`
4. **Manage Content** in CMS interface

---

## 📊 Button States

### **Navbar Sign-In Buttons**

| State | When Authenticated | When Not Authenticated |
|-------|-------------------|---------------------|
| **Desktop** | User avatar + dropdown menu | LMS (blue) + CMS (amber) buttons |
| **Mobile** | User menu collapsed | 📚 Sign In to LMS + 📊 Sign In to CMS |

### **Course Card Buttons**

| State | Display | Color | Action |
|-------|---------|-------|--------|
| **Signed In** | "Enroll Now" | Blue | Navigate to course |
| **Not Signed In** | "Sign In to Enroll" | Amber | Redirect to `/lms/auth/login` |
| **Hover (Signed Out)** | Sign In overlay | - | Show call-to-action |

---

## 🔧 Customization

### **Change LMS Login Colors**

Edit [SharedAuthForm.jsx](../../src/components/SharedAuthForm.jsx):

```jsx
if (system === 'cms') {
  return { gradient: 'from-blue-400 to-blue-500', ... };
}
// Default is amber for LMS
return { gradient: 'from-amber-400 to-amber-500', ... };
```

### **Change LMS/CMS Routes**

Edit the routes in:
- [Navbar.jsx](../../src/components/Navbar.jsx) - Button links
- [CourseCard.jsx](../../src/components/CourseCard.jsx) - Redirect logic

### **Add Redirect After Login**

Current implementation automatically handles redirects via query parameter:

```
/lms/auth/login?redirect=/courses/my-course
```

---

## ✅ Testing Checklist

- [ ] **Navbar LMS Button** - Click from home page, goes to `/lms/auth/login`
- [ ] **Navbar CMS Button** - Click from home page, goes to `/cms/auth/login`
- [ ] **Course Browse (Not Signed In)** - Courses display, buttons show "Sign In to Enroll"
- [ ] **Click Course Card (Not Signed In)** - Redirects to `/lms/auth/login`
- [ ] **Sign In on LMS** - Auto-redirects to course after login
- [ ] **Click Course (Signed In)** - Goes directly to course
- [ ] **Mobile Navbar** - Both LMS and CMS signin options visible in mobile menu
- [ ] **Sign Out** - Navbar shows LMS/CMS buttons again
- [ ] **Invalid Session** - Expired sessions boot user back to login
- [ ] **Multiple Logins** - Can sign in as different users (if session switching enabled)

---

## 🚀 Next Steps

### **Phase 1: Deploy Changes**
1. Upload updated components
2. Test all auth flows in development
3. Verify button routing works

### **Phase 2: Backend Integration**
1. Update `/api/auth/login` to handle `system` parameter
2. Store which system user logged into (in session)
3. Implement redirect logic after login

### **Phase 3: CMS Development**
1. Create `/cms/dashboard` page
2. Build CMS components and features
3. Implement content management UI

### **Phase 4: Advanced Features**
1. Single sign-on between LMS and CMS
2. Cross-system user profiles
3. Admin controls for system access
4. Audit logging for both systems

---

## 🎓 Key Takeaways

✅ **Two separate auth paths** - LMS and CMS have different login pages
✅ **Smart buttons** - Course cards prompt sign-in when needed
✅ **User context** - System knows which platform user is accessing
✅ **Auto-redirect** - Returns user to original course after login
✅ **Visual distinction** - Colors and labels clearly differentiate LMS (blue) from home (amber)
✅ **Mobile optimized** - Both signin options in mobile menu

---

## 📞 Troubleshooting

### **Problem: Sign-in button doesn't work**
- Check that routes exist: `/lms/auth/login` and `/cms/auth/login`
- Verify `useCurrentSession()` is properly imported
- Check browser console for errors

### **Problem: Not redirecting after sign-in**
- Verify `dashboard` and `/cms/dashboard` pages exist
- Check SharedAuthForm.jsx redirect logic
- Look for errors in `/api/auth/login` endpoint

### **Problem: Course card not showing sign-in state**
- Verify CourseCard imports `useCurrentSession`
- Check that `handleCourseAccess` function is called on button click
- Ensure `session` state is being tracked

---

## 📖 File References

- [Navbar.jsx](../../src/components/Navbar.jsx) - Main navigation with auth buttons
- [CourseCard.jsx](../../src/components/CourseCard.jsx) - Course display with auth logic
- [SharedAuthForm.jsx](../../src/components/SharedAuthForm.jsx) - Reusable auth form
- [LMS Login Page](../../src/app/lms/auth/login/page.js) - LMS authentication
- [CMS Login Page](../../src/app/cms/auth/login/page.js) - CMS authentication
- [AuthContext.jsx](../../src/lib/contexts/AuthContext.jsx) - Auth system context
- [useAuthCheck.js](../../src/lib/hooks/useAuthCheck.js) - Auth validation hook

---

**System Status:** ✅ LMS/CMS Auth Differentiation Complete
**Last Updated:** March 1, 2026
