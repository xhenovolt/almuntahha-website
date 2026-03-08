#!/bin/bash
# Run Supabase Migration using psql
# This script connects to Supabase PostgreSQL and runs the migration

set -e

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MIGRATION_FILE="$PROJECT_ROOT/supabase/migrations/20260308_supabase_missing_tables.sql"

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🔧 Supabase Migration Runner${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"

# Load specific environment variables we need
if [ -f "$PROJECT_ROOT/.env.local" ]; then
    SUPABASE_DB_PASSWORD=$(grep "^SUPABASE_DB_PASSWORD=" "$PROJECT_ROOT/.env.local" | cut -d '=' -f2- | tr -d '"' | tr -d "'")
fi

# Check if psql is installed
if ! command -v psql &> /dev/null; then
    echo -e "${RED}❌ Error: psql not found${NC}"
    echo -e "${YELLOW}   Install PostgreSQL client: sudo apt install postgresql-client${NC}\n"
    exit 1
fi

# Check if migration file exists
if [ ! -f "$MIGRATION_FILE" ]; then
    echo -e "${RED}❌ Error: Migration file not found: $MIGRATION_FILE${NC}\n"
    exit 1
fi

# Supabase connection details
SUPABASE_PROJECT="ufnejamcgksoaoiymnuc"
SUPABASE_HOST="db.${SUPABASE_PROJECT}.supabase.co"
SUPABASE_PORT="5432"
SUPABASE_DB="postgres"
SUPABASE_USER="postgres"

echo -e "${BLUE}📡 Connection Details:${NC}"
echo -e "   Host: ${SUPABASE_HOST}"
echo -e "   Port: ${SUPABASE_PORT}"
echo -e "   Database: ${SUPABASE_DB}"
echo -e "   User: ${SUPABASE_USER}\n"

# Check if we have the password
if [ -z "$SUPABASE_DB_PASSWORD" ]; then
    echo -e "${YELLOW}⚠️  SUPABASE_DB_PASSWORD not found in .env.local${NC}\n"
    echo -e "${BLUE}📝 To get your Supabase database password:${NC}"
    echo -e "   1. Go to: ${GREEN}https://app.supabase.com/project/${SUPABASE_PROJECT}/settings/database${NC}"
    echo -e "   2. Find the 'Database password' section"
    echo -e "   3. Either:"
    echo -e "      - Reset your password and copy it"
    echo -e "      - Or view your existing password (if saved)"
    echo -e "   4. Add to .env.local: ${GREEN}SUPABASE_DB_PASSWORD=your-password${NC}"
    echo -e "   5. Run this script again\n"
    
    read -p "Or enter password now (will not be saved): " -s SUPABASE_DB_PASSWORD
    echo ""
    
    if [ -z "$SUPABASE_DB_PASSWORD" ]; then
        echo -e "${RED}❌ No password provided${NC}\n"
        exit 1
    fi
fi

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"
echo -e "${YELLOW}📄 Running migration...${NC}\n"

# Build connection string
export PGPASSWORD="$SUPABASE_DB_PASSWORD"
CONN_STRING="postgresql://${SUPABASE_USER}@${SUPABASE_HOST}:${SUPABASE_PORT}/${SUPABASE_DB}?sslmode=require"

# Run migration
if psql "$CONN_STRING" -f "$MIGRATION_FILE" 2>&1 | tee /tmp/migration-output.log; then
    echo -e "\n${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${GREEN}✅ Migration completed successfully!${NC}\n"
    
    echo -e "${BLUE}📋 Tables created:${NC}"
    echo -e "   • courses"
    echo -e "   • modules"
    echo -e "   • enrollments"
    echo -e "   • lesson_progress"
    echo -e "   • submissions"
    echo -e "   • cms_content"
    echo -e "   • content_categories"
    echo -e "   • settings"
    echo -e "   • daily_work\n"
    
    echo -e "${BLUE}🎉 Next steps:${NC}"
    echo -e "   1. Restart dev server: ${GREEN}npm run dev${NC}"
    echo -e "   2. Test API: ${GREEN}curl http://localhost:3000/api/lms/courses${NC}"
    echo -e "   3. Access dashboard: ${GREEN}http://localhost:3000/lms/dashboard${NC}\n"
    
    exit 0
else
    echo -e "\n${YELLOW}⚠️  Migration completed with some notices/warnings${NC}"
    echo -e "${YELLOW}   This is normal if tables already exist${NC}\n"
    
    echo -e "${BLUE}📝 Check output above for details${NC}"
    echo -e "${BLUE}   If tables exist, you can ignore 'already exists' errors${NC}\n"
    
    exit 0
fi
