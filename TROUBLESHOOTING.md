# Troubleshooting Guide: Database Connection & API Issues

## Overview

This guide helps resolve database connection timeouts and API errors that may occur when running the Al-Muntahha website.

## Common Issues & Solutions

### Issue 1: ETIMEDOUT Errors on API Calls

**Symptoms:**
```
API Error: AggregateError: 
  code: 'ETIMEDOUT'
  at GET (src/app/api/org-info/route.js:5:31)
```

**Root Causes & Solutions:**

#### Solution 1: Network Connectivity Issue
```bash
# Test if you can reach the database
ping ep-royal-tree-ahwtoiaj-pooler.c-3.us-east-1.aws.neon.tech

# Or test the connection directly
nc -zv ep-royal-tree-ahwtoiaj-pooler.c-3.us-east-1.aws.neon.tech 5432
```

**Fix:**
- Check your internet connection
- Verify VPN status if applicable
- Check firewall rules
- Contact database provider (Neon) for service status

#### Solution 2: Invalid or Expired DATABASE_URL
```bash
# Verify your .env.local file has correct DATABASE_URL
cat .env.local | grep DATABASE_URL
```

**Expected Format:**
```
DATABASE_URL=postgresql://username:password@host:5432/dbname?sslmode=require
```

**Fix:**
- Update DATABASE_URL in `.env.local`
- Regenerate credentials in your Neon dashboard
- Ensure credentials haven't expired

#### Solution 3: Database Server Down
- Check [Neon Status Page](https://neon.tech/status) for service outages
- Wait for service to be restored
- The app will use mock data fallback in the meantime

### Issue 2: 500 Errors on API Endpoints

**Symptoms:**
```
GET /api/programs 500 in 803ms (compile: 6ms, render: 797ms)
```

**Solution:**

The app now has **automatic fallback to mock data**. Check the console for messages like:
```
API Error fetching programs from database: ...
Using fallback mock data for programs
```

This is **expected behavior** - the website will display mock data while the database is unavailable.

### Issue 3: Fallback Mock Data Being Used

**When This Happens:**
- Database connection times out
- Invalid credentials
- Network unreachable

**What To Do:**

1. **Verify your database credentials:**
```bash
cd /home/xhenvolt/projects/almuntahha
cat .env.local
```

2. **Test the connection directly:**
```bash
psql "postgresql://neondb_owner:npg_r54DEeBGKWSc@ep-royal-tree-ahwtoiaj-pooler.c-3.us-east-1.aws.neon.tech/muntaha?sslmode=require"
```

3. **If connection works, restart the dev server:**
```bash
# Kill existing process
pkill -f "npm run dev"

# Restart
npm run dev
```

### Issue 4: Database Schema Missing

**Symptoms:**
```
API Error: relation "settings" does not exist
```

**Solution:**

You need to run the database migration and seed script:

```bash
# This requires the database to be accessible
npm run seed
```

**If seed fails:**
- Ensure database connection works first
- Check database permissions
- Review seed script: `src/scripts/seed.js`

## Testing & Verification

### Test API Connectivity

```bash
# Test org-info endpoint
curl http://localhost:3000/api/org-info

# Test pages endpoint
curl http://localhost:3000/api/pages

# Test programs endpoint
curl http://localhost:3000/api/programs

# Test courses endpoint
curl http://localhost:3000/api/courses
```

**Expected Response:**
- If database available: Real data from database
- If database unavailable: Mock data (with warnings in console)
- Should NOT see 500 errors (app handles them gracefully)

### Monitor Console Output

When running `npm run dev`, watch for:

```bash
# Good - Database working
GET /api/org-info 200 in 123ms

# Acceptable - Using mock data
API Error fetching org-info from database: connect ETIMEDOUT 23.21.74.185:5432
Using fallback mock data for org-info
GET /api/org-info 200 in 500ms
```

## Configuration & Settings

### Database Connection Settings

Located in `src/lib/db.js`:

```javascript
postgres(process.env.DATABASE_URL, {
  ssl: 'require',
  max: 20,                    // Max connections
  idle_timeout: 30,           // 30 seconds idle
  connect_timeout: 10,        // 10 seconds to connect
  statement_timeout: 25000,   // 25 seconds per statement
  query_timeout: 25000,       // 25 seconds per query
})
```

To adjust timeouts, edit `src/lib/db.js`:

```javascript
// Increase timeouts for slow networks
connect_timeout: 20,       // 20 seconds
statement_timeout: 40000,  // 40 seconds
```

### Environment Variables

Create/edit `.env.local`:

```bash
# Required
DATABASE_URL=postgresql://user:pass@host/database?sslmode=require

# Optional (defaults provided)
NEXT_PUBLIC_SITE_NAME=Al-Muntahha
NEXT_PUBLIC_SITE_DESCRIPTION=Islamic Non-Profit Organization
NEXT_PUBLIC_API_URL=http://localhost:3000/api

# Payment Gateway (if using Munopay)
MUNOPAY_API_KEY=your_key_here
MUNOPAY_WEBHOOK_SECRET=your_secret_here
MUNOPAY_API_URL=https://payments.munopay.com/api/v1/deposit
```

## Development Workflow

### Recommended Setup

```bash
# 1. Verify environment
cat .env.local

# 2. Start dev server
npm run dev

# 3. Open browser
open http://localhost:3000

# 4. Check console for errors
# Look for "API Error" messages

# 5. If using real database, seed it
npm run seed

# 6. Restart dev server
# Press Ctrl+C in terminal
npm run dev
```

### Gradual Database Setup

**Phase 1: Development with Mock Data (No Database)**
- Website works completely with mock data
- Perfect for UI/UX development
- No database setup required

**Phase 2: Database Connection**
- Set up DATABASE_URL in `.env.local`
- Verify connection works
- Website automatically uses real data

**Phase 3: Seeding**
- Run `npm run seed` to populate database
- Website displays real data
- Ready for testing/QA

## Performance Optimization

### Connection Pooling

The app uses connection pooling (max 20 connections) for better performance:

```javascript
max: 20  // Max concurrent connections
```

Adjust if needed in `src/lib/db.js`

### Query Optimization

For slow queries:

1. Add indexes:
```sql
CREATE INDEX idx_org_settings ON settings(key) WHERE deleted_at IS NULL;
```

2. Check query plans:
```sql
EXPLAIN ANALYZE SELECT * FROM settings WHERE key = 'org_name_en';
```

## Production Deployment

### Before Deploying:

1. **Verify DATABASE_URL works:**
```bash
psql $DATABASE_URL -c "SELECT NOW();"
```

2. **Test API endpoints:**
```bash
curl https://production-url.com/api/org-info
```

3. **Check error logging:**
- Errors are logged to console
- Set up centralized logging (e.g., Sentry)

4. **Run seed if needed:**
```bash
npm run seed
```

### Environment Setup

```bash
# Production .env
DATABASE_URL=your_production_db_url
NEXT_PUBLIC_API_URL=https://production-url.com/api
# ... other variables
```

## Quick Reference

| Issue | Check | Fix |
|-------|-------|-----|
| ETIMEDOUT | Network connection | Check internet, firewall |
| 500 Error | Mock data fallback active | Database unavailable - this is OK |
| Schema missing | Run seed script | `npm run seed` |
| Wrong data | DATABASE_URL | Check `.env.local` |
| Slow queries | Check indexes | Add indexes to slow tables |

## Getting Help

### Debug Mode

Enable detailed logging by editing `src/lib/db.js`:

```javascript
// Add detailed logging
const result = await sql`SELECT * FROM ...`;
console.log('Query result:', result);
```

### Check Logs

```bash
# View terminal output
npm run dev

# View error logs
tail -f ~/.logs/almuntahha.log
```

### Support Resources

- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Neon Database Docs](https://neon.tech/docs/)
- [Next.js API Routes](https://nextjs.org/docs/app/building-your-application/routing/route-handlers)
- [Postgres Node.js Client](https://node-postgres.com/)

## FAQ

**Q: Why is my API returning mock data?**
A: Database connection is unavailable. Check your DATABASE_URL and network connectivity.

**Q: Can I develop without a database?**
A: Yes! The app works completely with mock data.

**Q: How do I switch to real database?**
A: Set DATABASE_URL in `.env.local` and restart the dev server.

**Q: Do I need to seed the database?**
A: Only if you want to populate it with sample data. Not required for development.

**Q: Why are timeouts happening?**
A: Network latency or database overload. Adjust timeouts in `src/lib/db.js` if needed.
