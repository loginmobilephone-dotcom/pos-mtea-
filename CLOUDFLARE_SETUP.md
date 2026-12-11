# Cloudflare Pages + D1 + R2 Setup Guide

## Prerequisites
1. Cloudflare account
2. GitHub repository with this code
3. Wrangler CLI installed locally (`npm install -g wrangler`)

## Step 1: Create D1 Database

```bash
# Login to Cloudflare
wrangler login

# Create D1 database
wrangler d1 create pos-db
```

Copy the `database_id` from the output and update `wrangler.jsonc`:
```json
"d1_databases": [
  {
    "binding": "DB",
    "database_name": "pos-db",
    "database_id": "your-actual-database-id-here"
  }
]
```

## Step 2: Create R2 Bucket

```bash
# Create R2 bucket for file uploads
wrangler r2 bucket create pos-uploads
```

## Step 3: Run Migrations

```bash
# Run migrations locally first to test
wrangler d1 execute pos-db --file=./migrations/0001_initial_schema.sql
wrangler d1 execute pos-db --file=./migrations/0002_seed_data.sql

# Then run on remote
wrangler d1 execute pos-db --file=./migrations/0001_initial_schema.sql --remote
wrangler d1 execute pos-db --file=./migrations/0002_seed_data.sql --remote
```

## Step 4: Configure GitHub Secrets

Go to your GitHub repository Settings → Secrets and variables → Actions and add:

| Secret | Description |
|--------|-------------|
| `CLOUDFLARE_API_TOKEN` | Cloudflare API token with Pages, D1, R2 permissions |
| `CLOUDFLARE_ACCOUNT_ID` | Your Cloudflare account ID |

### Creating Cloudflare API Token
1. Go to Cloudflare Dashboard → My Profile → API Tokens
2. Create Custom Token with permissions:
   - Account: Cloudflare Pages (Edit)
   - Account: D1 (Edit)
   - Account: R2 (Edit)
   - Zone: Zone Settings (Read) - optional for custom domains
3. Save and copy the token

### Finding Account ID
1. Go to Cloudflare Dashboard
2. Select your account
3. Account ID is in the URL or on the right sidebar

## Step 5: Configure Environment Variables

In Cloudflare Pages dashboard:
1. Go to your project → Settings → Environment variables
2. Add these variables:

| Variable | Value |
|----------|-------|
| `JWT_SECRET` | Strong random string (32+ chars) |
| `NODE_ENV` | `production` |
| `NEXT_PUBLIC_R2_PUBLIC_URL` | `https://pub-xxxxx.r2.dev` (your R2 public URL) |

## Step 6: Deploy

Push to main branch:
```bash
git add .
git commit -m "Setup Cloudflare Pages + D1 + R2"
git push origin main
```

GitHub Actions will automatically:
1. Build the Next.js app
2. Deploy to Cloudflare Pages
3. Run D1 migrations

## Step 7: Verify Deployment

1. Check GitHub Actions for successful deployment
2. Visit your Cloudflare Pages URL (e.g., `https://pos-app.pages.dev`)
3. Test login with:
   - Admin: `admin` / `admin123`
   - Kasir: `kasir` / `kasir123`

## Local Development

```bash
# Install dependencies
npm install

# Start local dev server with D1/R2 bindings
wrangler pages dev .vercel/output/static --binding=DB=pos-db --binding=R2=pos-uploads

# Or use Next.js dev server (uses local SQLite)
npm run dev
```

## Database Schema

The app uses these tables:
- `stores` - Store information
- `users` - Admin/Kasir users with bcrypt passwords
- `categories` - Menu categories
- `menu_items` - Drinks with R/L pricing
- `toppings` - Toppings with prices
- `transactions` - Sales transactions
- `transaction_items` - Items in each transaction
- `transaction_toppings` - Toppings on items

## Troubleshooting

### Build fails with "better-sqlite3"
- Ensure `serverExternalPackages: ["better-sqlite3"]` is in `next.config.ts`
- Cloudflare Pages uses the D1 adapter, not better-sqlite3

### D1 connection errors
- Verify `database_id` in `wrangler.jsonc` matches your D1 database
- Check that GitHub secrets are set correctly

### R2 upload fails
- Verify bucket name in `wrangler.jsonc` matches created bucket
- Check `NEXT_PUBLIC_R2_PUBLIC_URL` is set correctly

### Login fails
- Ensure `JWT_SECRET` is set in Cloudflare Pages environment variables
- Check that seed users were created via migration 0002

## Free Tier Limits

| Resource | Limit |
|----------|-------|
| Cloudflare Pages | Unlimited requests, bandwidth |
| D1 Database | 5 GB storage, 5M reads/day |
| R2 Storage | 10 GB, zero egress fees |
| Workers | 100,000 requests/day |

These limits are sufficient for demo/client presentation.