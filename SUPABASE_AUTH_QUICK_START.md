# ⚡ Supabase Auth - Quick Setup (5 Minutes)

## 🎯 What's Done

✅ Supabase authentication fully integrated
✅ Signup/Login pages created
✅ Automatic profile creation on signup
✅ Database security (RLS) enabled
✅ Session management working

---

## 🚀 Get Started in 3 Steps

### **Step 1: Add Environment Variables** (2 min)

Create `.env.local` in project root:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://ufnejamcgksoaoiymnuc.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=paste_your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=paste_your_service_key_here
```

**Get keys from:** https://app.supabase.com → ufnejamcgksoaoiymnuc → Settings → API

### **Step 2: Start Dev Server** (1 min)

```bash
npm run dev
```

### **Step 3: Test It** (2 min)

1. **Sign Up:** http://localhost:3000/lms/auth/register
2. **Sign In:** http://localhost:3000/lms/auth/login
3. **Check:** See navbar avatar when logged in

---

## 📍 Available URLs

| Page | URL |
|------|-----|
| LMS Login | `/lms/auth/login` |
| LMS Register | `/lms/auth/register` |
| CMS Login | `/cms/auth/login` |
| CMS Register | `/cms/auth/register` |

---

## 🔑 Where to Get Keys

1. Go to: https://app.supabase.com
2. Click project: **ufnejamcgksoaoiymnuc**
3. Left menu: **Settings** → **API**
4. Copy:
   - **anon public** → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY`
   - **service_role secret** → `SUPABASE_SERVICE_ROLE_KEY`

---

## ✅ What to Expect

### **Sign Up Flow**
```
1. Fill form (Name, Email, Password)
2. Click "Create Account"
3. ✅ See success message
4. ✅ Auto-redirect to login
5. ✅ Profile created in database
```

### **Sign In Flow**
```
1. Enter email & password
2. Click "Sign In"
3. ✅ Verified by Supabase
4. ✅ Session created
5. ✅ Redirect to dashboard
6. ✅ Navbar shows your name + avatar
```

### **Sign Out**
```
1. Click avatar in navbar
2. Click "Sign Out"
3. ✅ Session cleared
4. ✅ Redirect to home
5. ✅ Navbar shows LMS/CMS buttons again
```

---

## 📋 Troubleshooting (2 min)

### **"Sign up button doesn't work"**
→ Check `.env.local` has correct keys
→ Restart dev server: `npm run dev`

### **"Login says 'invalid credentials'"**
→ Email must be real email format
→ Password min 6 characters
→ Email must have been registered first

### **"No profile created after signup"**
→ Check Supabase Dashboard → SQL Editor
→ Run: `SELECT * FROM profiles LIMIT 5;`
→ Should see your registered user

### **"Can't see changes in database"**
→ Refresh page in Supabase Dashboard
→ Check you're on "postgres" database
→ Check "public" schema

---

## 🧪 Quick Test Cases

- [ ] Can register with valid email
- [ ] Email validation works (rejects bademail)
- [ ] Password strength works (min 6 chars)
- [ ] Login works with registered user
- [ ] Invalid credentials show error
- [ ] Navbar shows avatar when signed in
- [ ] Sign out clears session
- [ ] Can register again with different email

---

## 💡 Key Files

| File | What |
|------|------|
| `src/lib/supabase-auth.js` | All auth functions |
| `src/components/SharedAuthForm.jsx` | Login form |
| `src/components/SharedRegisterForm.jsx` | Register form |
| `src/app/lms/auth/login/page.js` | LMS login page |
| `src/app/lms/auth/register/page.js` | LMS register |
| `src/app/cms/auth/login/page.js` | CMS login page |
| `src/app/cms/auth/register/page.js` | CMS register |
| `.env.local` | Your API keys |

---

## 📚 Next: Create Dashboards

After auth works, create:

1. **`/src/app/dashboard/page.js`** - LMS dashboard
2. **`/src/app/cms/dashboard/page.js`** - CMS dashboard

These will be shown after users sign in.

---

## 🎉 Done!

Your LMS auth is now powered by Supabase. Users can:
- ✅ Sign up safely
- ✅ Sign in securely
- ✅ Auto-get profile
- ✅ Access courses as authenticated users

**See:** SUPABASE_AUTH_INTEGRATION.md for details
