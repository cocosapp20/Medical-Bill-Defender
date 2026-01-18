# Deploy Medical Bill Defender to Railway

This guide walks you through deploying the Medical Bill Defender application to Railway.

## Prerequisites

1. A [Railway account](https://railway.app)
2. [Railway CLI](https://docs.railway.app/develop/cli) (optional but recommended)
3. Your code pushed to a GitHub repository

## Quick Deploy

### Step 1: Create a New Project

1. Go to [Railway Dashboard](https://railway.app/dashboard)
2. Click **New Project**
3. Select **Deploy from GitHub repo**
4. Connect your GitHub account and select this repository

### Step 2: Add PostgreSQL Database

1. In your project, click **New**
2. Select **Database** → **PostgreSQL**
3. Railway will automatically create and configure the database
4. The `DATABASE_URL` environment variable will be auto-injected

### Step 3: Deploy Backend Service

1. Click **New** → **GitHub Repo**
2. Select this repository
3. In settings, set:
   - **Root Directory**: `backend`
   - **Service Name**: `backend`

4. Add these environment variables in the service settings:
   ```
   APP_NAME=Medical Bill Defender
   ENVIRONMENT=production
   DEBUG=false
   SECRET_KEY=<generate with: openssl rand -hex 32>
   JWT_SECRET_KEY=<generate with: openssl rand -hex 32>
   CORS_ORIGINS=https://<your-frontend-url>.up.railway.app
   ```

5. Link the PostgreSQL database:
   - Go to **Variables** tab
   - Click **Add Reference**
   - Select the PostgreSQL service
   - Add `DATABASE_URL`

### Step 4: Deploy Frontend Service

1. Click **New** → **GitHub Repo**
2. Select this repository again
3. In settings, set:
   - **Root Directory**: `frontend`
   - **Service Name**: `frontend`

4. Add these environment variables:
   ```
   NEXT_PUBLIC_API_URL=https://<your-backend-url>.up.railway.app
   ```

### Step 5: Run Database Migrations

1. Go to the backend service
2. Click on **Settings** → **Commands**
3. Run a one-time command:
   ```bash
   alembic upgrade head
   ```

Or use Railway CLI:
```bash
railway run --service backend alembic upgrade head
```

### Step 6: Seed Initial Data (Optional)

To seed procedure and hospital data:
```bash
railway run --service backend python scripts/seed_pricing_data.py
```

## Environment Variables Reference

### Backend Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string (auto-injected) |
| `SECRET_KEY` | Yes | App secret key for encryption |
| `JWT_SECRET_KEY` | Yes | JWT signing secret |
| `CORS_ORIGINS` | Yes | Frontend URL(s), comma-separated |
| `ENVIRONMENT` | No | `production` or `development` |
| `DEBUG` | No | `true` or `false` |
| `STRIPE_SECRET_KEY` | No | Stripe API key for payments |
| `OPENAI_API_KEY` | No | OpenAI key for AI features |

### Frontend Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Yes | Backend API URL |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | No | Stripe publishable key |

## Custom Domains

1. Go to your service **Settings**
2. Under **Networking**, click **Generate Domain** or add a custom domain
3. For custom domains, add the provided CNAME record to your DNS

## Monitoring

Railway provides built-in:
- **Logs**: Real-time logs for each service
- **Metrics**: CPU, memory, and network usage
- **Deployments**: Rollback to previous deployments

## Costs

Railway pricing (as of 2024):
- **Hobby Plan**: $5/month credit (good for testing)
- **Pro Plan**: $20/month + usage
- **PostgreSQL**: ~$5-10/month for small instances

Estimated costs for this app:
- Small traffic: ~$10-20/month
- Medium traffic: ~$30-50/month

## Troubleshooting

### Build Fails

Check the build logs for errors. Common issues:
- Missing environment variables
- Package version conflicts

### Database Connection Issues

Ensure `DATABASE_URL` is properly linked from the PostgreSQL service.

### CORS Errors

Make sure `CORS_ORIGINS` in the backend includes your frontend URL.

### Health Check Fails

The backend exposes `/health` endpoint. Ensure it's accessible:
```bash
curl https://your-backend.up.railway.app/health
```

## CLI Deployment (Alternative)

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Link to project
railway link

# Deploy backend
cd backend
railway up

# Deploy frontend
cd ../frontend
railway up
```

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                    Railway                           │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  │
│  │  Frontend   │  │   Backend   │  │  PostgreSQL │  │
│  │  (Next.js)  │─▶│  (FastAPI)  │─▶│  (Database) │  │
│  └─────────────┘  └─────────────┘  └─────────────┘  │
│        │                 │                          │
│        ▼                 ▼                          │
│   *.up.railway.app  *.up.railway.app                │
└─────────────────────────────────────────────────────┘
```
