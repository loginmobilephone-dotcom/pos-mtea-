# Cloudflare Pages + D1 Setup Guide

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

## Step 2: Run Migrations

```bash
# Run migrations locally first to test
wrangler d1 execute pos-db --file=./migrations/0001_initial_schema.sql
wrangler d1 execute pos-db --file=./migrations/0002_seed_data.sql

# Then run on remote
wrangler d1 execute pos-db --file=./migrations/0001_initial_schema.sql --remote
wrangler d1 execute pos-db --file=./migrations/0002_seed_data.sql --remote
```

## Step 3: Configure GitHub Secrets

Go to your GitHub repository Settings → Secrets and variables → Actions and add:

| Secret | Description |
|--------|-------------|
| `CLOUDFLARE_API_TOKEN` | Cloudflare API token with Pages, D1 permissions |
| `CLOUDFLARE_ACCOUNT_ID` | Your Cloudflare account ID |

### Creating Cloudflare API Token
1. Go to Cloudflare Dashboard → My Profile → API Tokens
2. Create Custom Token with permissions:
   - Account: Cloudflare Pages (Edit)
   - Account: D1 (Edit)
3. Save and copy the token

### Finding Account ID
1. Go to Cloudflare Dashboard
2. Select your account
3. Account ID is in the URL or on the right sidebar

## Step 4: Configure Environment Variables (per environment)

In Cloudflare Pages dashboard:
1. Go to your project → Settings → Environment variables
2. Switch between **Production** and **Preview** tabs to set variables separately per environment

### Build-time variables (available during `npm run build`)

| Variable | Production value | Preview value |
|----------|-----------------|---------------|
| `NODE_ENV` | `production` | `production` |

### Runtime variables (must be set per environment)

| Variable | Production value | Preview value |
|----------|-----------------|---------------|
| `JWT_SECRET` | Strong random string (32+ chars) | Strong random string (can differ from prod) |

Generate a JWT secret:
```bash
openssl rand -base64 32
```

Use a **different** secret for Production and Preview — they can be changed separately later.

## Step 5: Create Cloudflare Pages project

1. Cloudflare Dashboard → Pages → Create project
2. Connect Git → select `loginmobilephone-dotcom/pos-mtea-`
3. Build command: `npm run build`
4. Build output directory: `.next/standalone`
5. Add environment variables per the table above
6. Save and deploy

## Step 6: Deploy

Push to main branch:
```bash
git add .
git commit -m "Setup Cloudflare Pages + D1"
git push origin main
```

GitHub Actions will automatically:
1. Build the Next.js app
2. Deploy to Cloudflare Pages
3. Run D1 migrations

## Step 7: Verify Deployment

1. Check GitHub Actions for successful deployment
2. Visit your Cloudflare Pages URL (e.g., `https://pos-mtea.pages.dev`)
3. Test login with:
   - Admin: `admin` / `admin123`
   - Kasir: `kasir` / `kasir123`

## Local Development

```bash
# Install dependencies
npm install

# Start local dev server (uses local SQLite)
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
- `images` - Base64-encoded product images

## Free Tier Limits

| Resource | Limit |
|----------|-------|
| Cloudflare Pages | Unlimited requests, bandwidth |
| D1 Database | 5 GB storage, 5M reads/day |
| Workers | 100,000 requests/day |

These limits are sufficient for demo/client presentation.