# Login Flow Test Guide

## What Was Fixed

1. **Removed dependency on non-existent RPC functions**
   - `getUserRole()` now queries `profiles` table directly instead of calling `get_user_role` RPC
   - `userHasRole()` now uses `getUserRole()` instead of `user_has_role` RPC

2. **Role-based redirect logic**
   - After successful login, system fetches user's role from profiles table
   - Redirects based on role:
     - `super_admin` or `admin` → `/lms/superadmin/dashboard`
     - `teacher` or `instructor` → `/lms/teacher/dashboard`
     - `learner` → `/lms/learner/dashboard`

3. **Navbar simplification in LMS**
   - When pathname starts with `/lms/`, navbar only shows logo, theme toggle, and user menu
   - All navigation links (Home, About, etc.) are hidden in LMS context

## Test Steps

### 1. Verify Dev Server is Running
```bash
curl -s http://localhost:3000 > /dev/null && echo "Server is UP" || echo "Server is DOWN"
```

### 2. Check if You Have Test Users
Open browser console and check Supabase profiles table:
```javascript
// In browser console
const { data } = await supabase.from('profiles').select('*').limit(5);
console.table(data);
```

### 3. Test Login Flow

1. Navigate to: `http://localhost:3000/lms/auth/login`
2. Enter credentials
3. Click "Sign In"
4. **Expected behavior:**
   - Loading state shows
   - After ~500ms, automatic redirect to role-based dashboard
   - URL changes to `/lms/{role}/dashboard`
   - Navbar shows simplified view (just logo + theme + user menu)

### 4. Check Browser Console for Logs

Look for these console logs:
```
[Login Form] Sign in successful, redirecting to: /lms/learner/dashboard
[Login Form] User role: learner - Redirecting to: /lms/learner/dashboard
```

## Troubleshooting

### If redirect doesn't work:

1. **Check if user has a role in profiles table**
   ```sql
   SELECT id, email, role FROM profiles WHERE email = 'your-email@example.com';
   ```

2. **Check browser console for errors**
   - Look for "Error fetching user profile"
   - Look for network errors

3. **Verify migration was run**
   - The `profiles` table must have a `role` column
   - Run: `SELECT column_name FROM information_schema.columns WHERE table_name = 'profiles';`

### If navbar still shows all links in LMS:

1. Check that URL starts with `/lms/`
2. Open React DevTools and verify `pathname` state
3. Check browser console for any component errors

## Common Issues

1. **Profiles table missing `role` column**
   - Solution: Run migration `20260308_create_missing_tables.sql`

2. **User profile doesn't exist**
   - Solution: Sign up creates profile automatically via trigger
   - Manually create: `INSERT INTO profiles (id, email, role) VALUES (auth_user_id, 'email@test.com', 'learner')`

3. **Router.push() not working**
   - Check Next.js router context
   - Try hard refresh: `window.location.href = '/lms/learner/dashboard'`
