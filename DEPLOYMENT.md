# Deployment Guide - Al-Muntahha CMS + LMS

## Pre-Deployment Checklist

- [ ] All environment variables configured
- [ ] Database migrations run
- [ ] Demo data seeded (or real data imported)
- [ ] SSL certificate configured
- [ ] Cloudinary account verified
- [ ] Email service configured (optional)
- [ ] Payment gateway tested (if enabled)
- [ ] Backup strategy planned
- [ ] Monitoring configured
- [ ] Team notified

## Deployment Options

### 1. Vercel (Recommended for Next.js)

**Easiest & Fastest:**

1. Push code to GitHub
2. Connect Vercel account
3. Import project
4. Add environment variables
5. Deploy (automatic on push)

```bash
# Prerequisites
npm install -g vercel

# Deploy
vercel
# Follow interactive setup
```

**Advantages:**
- Automatic scaling
- Built-in CDN
- One-click rollbacks
- GitHub integration
- Free tier available

### 2. Railway

**Good alternative to Vercel:**

1. Sign up at railway.app
2. Connect GitHub
3. Create new project
4. Add PostgreSQL plugin
5. Add environment variables
6. Deploy

### 3. AWS (EC2/ECS)

**For enterprise deployments:**

```bash
# Build
npm run build

# Start
npm run start

# Use PM2 for process management
npm install -g pm2
pm2 start "npm start" --name almuntahha
pm2 save
pm2 startup
```

### 4. DigitalOcean / Linode

**Mid-range VPS:**

```bash
# SSH into server
ssh root@your_server_ip

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Clone repository
git clone <your-repo> /app/almuntahha
cd /app/almuntahha

# Install dependencies
npm install --production

# Build
npm run build

# Create environment file
nano .env.local
# Add your configuration

# Run migrations
npm run migrate:up

# Seed data
npm run seed

# Install PM2
npm install -g pm2

# Start application
pm2 start npm --name almuntahha -- start
pm2 save

# Configure Nginx
sudo apt-get install nginx
# See Nginx configuration below
```

### 5. Docker Deployment

```dockerfile
# Dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY . .
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
```

```bash
# Build and run
docker build -t almuntahha .
docker run -p 3000:3000 --env-file .env.local almuntahha
```

## Environment Setup by Platform

### Vercel
1. Go to Project Settings
2. Navigate to "Environment Variables"
3. Add each variable:
   - DATABASE_URL
   - CLOUDINARY_CLOUD_NAME
   - CLOUDINARY_API_KEY
   - CLOUDINARY_API_SECRET
4. Deploy

### AWS RDS (Database)

```sql
-- Create database
CREATE DATABASE almuntahha ENCODING 'UTF8';

-- Create user with strong password
CREATE USER almuntahha_user WITH PASSWORD 'strong_password_here';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE almuntahha TO almuntahha_user;
```

Connection string:
```
postgresql://almuntahha_user:password@rds-endpoint:5432/almuntahha
```

### Neon PostgreSQL (Recommended)

1. Sign up at neon.tech
2. Create project
3. Copy connection string
4. Add to environment variables

### Cloudinary Production Setup

1. Upgrade account (if needed)
2. Configure folders: `/almuntahha/courses`, `/almuntahha/pages`
3. Set auto-tagging rules
4. Configure transformation presets
5. Enable security settings
   - Require signed URLs for sensitive content
   - Configure IP whitelist if needed

## Database Migrations in Production

```bash
# Connect to production server
ssh user@production.com
cd /app/almuntahha

# Run migrations
npm run migrate:up

# Verify tables created
psql $DATABASE_URL -c "\dt"

# Seed initial data (admin user, etc.)
npm run seed
```

## Nginx Configuration

```nginx
# /etc/nginx/sites-available/almuntahha

upstream almuntahha {
    server localhost:3000;
}

server {
    listen 80;
    server_name almuntahha.org www.almuntahha.org;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name almuntahha.org www.almuntahha.org;

    ssl_certificate /etc/letsencrypt/live/almuntahha.org/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/almuntahha.org/privkey.pem;

    # Security headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    client_max_body_size 100M;

    location / {
        proxy_pass http://almuntahha;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable site:
```bash
sudo ln -s /etc/nginx/sites-available/almuntahha /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## SSL Certificate (Let's Encrypt)

```bash
# Install Certbot
sudo apt-get install certbot python3-certbot-nginx

# Get certificate
sudo certbot certonly --nginx -d almuntahha.org -d www.almuntahha.org

# Auto-renew
sudo certbot renew --dry-run
```

## Monitoring & Logging

### PM2 Monitoring

```bash
# Install PM2 monitoring
pm2 install pm2-logrotate

# View logs
pm2 logs almuntahha

# Monitor in real-time
pm2 monit
```

### Sentry (Error Tracking)

```bash
# Install Sentry SDK
npm install @sentry/nextjs
```

Create `sentry.client.config.js`:
```javascript
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 1.0,
});
```

### Uptime Monitoring

Use services like:
- UptimeRobot (free tier)
- PagerDuty
- Datadog
- New Relic

## Backups

### Database Backups

```bash
# Daily backup script
#!/bin/bash
BACKUP_DIR="/backups/almuntahha"
DATE=$(date +%Y%m%d_%H%M%S)

pg_dump $DATABASE_URL | gzip > $BACKUP_DIR/db_$DATE.sql.gz

# Keep only last 30 days
find $BACKUP_DIR -name "*.sql.gz" -mtime +30 -delete
```

Schedule with cron:
```bash
# Backup every day at 2 AM
0 2 * * * /scripts/backup.sh
```

### Cloudinary Backups

Enable versioning in Cloudinary settings (keeps versions of replaced files)

## Performance Optimization

### Database
```sql
-- Check slow queries
SELECT query, calls, mean_time FROM pg_stat_statements 
ORDER BY mean_time DESC 
LIMIT 10;

-- Rebuild indexes if needed
REINDEX DATABASE almuntahha;
```

### Caching
```javascript
// Enable caching headers for static assets
// Configured in next.config.mjs
```

### CDN
- Use Cloudinary for images
- Use Vercel/Netlify CDN for static assets
- Configure appropriate cache headers

## Rollback Procedure

### Vercel
1. Go to Deployments
2. Click three dots on previous deployment
3. Click "Redeploy"

### Traditional Server
```bash
# Using git
git checkout previous-version-hash
npm run build
pm2 restart almuntahha

# Or using backups
# Restore from backup
npm run migrate:down
npm run migrate:up
```

## Post-Deployment

1. **Verify**
   - [ ] Homepage loads
   - [ ] Login works
   - [ ] Can create content (CMS)
   - [ ] Can create course (LMS)
   - [ ] Images load via Cloudinary

2. **Monitor**
   - [ ] Check error logs
   - [ ] Monitor CPU/Memory
   - [ ] Check database connections
   - [ ] Verify backups running

3. **Notify**
   - [ ] Team announcement
   - [ ] User communication if needed
   - [ ] Stakeholder update

4. **Document**
   - [ ] Deployment date/time
   - [ ] Version deployed
   - [ ] Any issues encountered
   - [ ] Resolution notes

## Troubleshooting

### Database Connection Issues
```bash
# Test connection
psql $DATABASE_URL -c "SELECT version();"

# Check connection limits
psql $DATABASE_URL -c "SELECT datname, count FROM pg_stat_activity;"
```

### Out of Memory
```bash
# Increase Node memory limit
NODE_OPTIONS=--max-old-space-size=2048 npm start
```

### SSL Certificate Issues
```bash
# Verify certificate
openssl s_client -connect almuntahha.org:443

# Renew
sudo certbot renew --force-renewal
```

### Slow Performance
```bash
# Check database
npm run migrate:up  # Ensure migrations current
SELECT * FROM pg_stat_statements ORDER BY mean_time DESC;

# Check application
pm2 logs almuntahha
```

## Production Checklist

- [ ] Database backed up
- [ ] SSL certificate valid
- [ ] Environment variables secure
- [ ] Error tracking configured
- [ ] Monitoring in place
- [ ] Team access configured
- [ ] Documentation updated
- [ ] Deployment logged
- [ ] Stakeholders notified
- [ ] Post-deployment testing complete

---

**Need Help?** See IMPLEMENTATION_GUIDE.md or open an issue.
