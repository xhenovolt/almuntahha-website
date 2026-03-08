#!/bin/bash
# Quick Status Check for Al-Muntahha LMS

clear
echo "╔════════════════════════════════════════════════════════════════════╗"
echo "║                                                                    ║"
echo "║       🕌  Al-Muntahha LMS - Quick Status Check  🕌                ║"
echo "║                                                                    ║"
echo "╚════════════════════════════════════════════════════════════════════╝"
echo ""
echo "📋 Checking system status..."
echo ""

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "❌ .env.local file not found!"
    exit 1
fi

# Load environment variables
source .env.local 2>/dev/null || true

# Check Supabase URL
if [[ -n "$NEXT_PUBLIC_SUPABASE_URL" ]]; then
    echo "✅ Supabase URL: Configured"
else
    echo "❌ Supabase URL: Missing"
fi

# Check Anon Key
if [[ -n "$NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY" ]]; then
    echo "✅ Supabase Anon Key: Configured"
else
    echo "❌ Supabase Anon Key: Missing"
fi

# Check Service Role Key
if [[ -n "$SUPABASE_SERVICE_ROLE_KEY" ]] && [[ ! "$SUPABASE_SERVICE_ROLE_KEY" =~ "YOUR_SERVICE_ROLE_KEY" ]]; then
    echo "✅ Service Role Key: Configured"
else
    echo "⚠️  Service Role Key: PLACEHOLDER - Needs Update"
    echo "   Get from: https://app.supabase.com/project/ufnejamcgksoaoiymnuc/settings/api"
fi

echo ""
echo "─────────────────────────────────────────────────────────────────────"
echo ""

# Check if tables exist using curl
echo "📊 Checking database tables..."
echo ""

ANON_KEY="${NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY}"
SUPABASE_URL="${NEXT_PUBLIC_SUPABASE_URL}"

# Function to check table
check_table() {
    local table=$1
    local response=$(curl -s "${SUPABASE_URL}/rest/v1/${table}?select=count" \
        -H "apikey: ${ANON_KEY}" \
        -H "Prefer: count=exact" 2>&1)
    
    if echo "$response" | grep -q "does not exist"; then
        echo "❌ $table: MISSING"
        return 1
    elif echo "$response" | grep -q "count"; then
        echo "✅ $table: EXISTS"
        return 0
    else
        echo "⚠️  $table: Unknown status"
        return 2
    fi
}

# Check existing tables
check_table "books"
check_table "users"
check_table "lessons"

echo ""

# Check required tables
missing_count=0
check_table "courses" || ((missing_count++))
check_table "enrollments" || ((missing_count++))
check_table "submissions" || ((missing_count++))

echo ""
echo "─────────────────────────────────────────────────────────────────────"
echo ""

if [ $missing_count -gt 0 ]; then
    echo "⚠️  $missing_count required tables are missing"
    echo ""
    echo "📝 To create tables, run the migration:"
    echo "   1. Open: https://app.supabase.com/project/ufnejamcgksoaoiymnuc/sql/new"
    echo "   2. Copy: supabase/migrations/20260308_supabase_missing_tables.sql"
    echo "   3. Paste and click 'Run'"
    echo ""
else
    echo "✅ All required tables exist!"
    echo ""
fi

# Check if dev server is running
echo "🖥️  Checking development server..."
if curl -s http://localhost:3000/api/health > /dev/null 2>&1; then
    echo "✅ Dev server is running on port 3000"
else
    echo "⚠️  Dev server is not running"
    echo "   Start with: npm run dev"
fi

echo ""
echo "─────────────────────────────────────────────────────────────────────"
echo ""
echo "📖 For detailed setup instructions, see: SETUP_STATUS.md"
echo ""

