# Azure Deployment Guide for Currenty Backend

## Prerequisites

1. Azure for Students account
2. Azure CLI installed
3. Git repository with the backend code

## Deployment Steps

### 1. Create Azure Web App

```bash
# Login to Azure
az login

# Create resource group
az group create --name currenty-rg --location westeurope

# Create App Service plan (Free tier for students)
az appservice plan create \
  --name currenty-plan \
  --resource-group currenty-rg \
  --sku F1 \
  --is-linux

# Create Web App
az webapp create \
  --name currenty-backend \
  --resource-group currenty-rg \
  --plan currenty-plan \
  --runtime "NODE|20-lts"
```

### 2. Configure Environment Variables

```bash
# Set environment variables in Azure
az webapp config appsettings set \
  --name currenty-backend \
  --resource-group currenty-rg \
  --settings \
    SUPABASE_URL="https://mlmxzwsixtucawnabcrk.supabase.co" \
    SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
    SUPABASE_DB_URL="postgresql://..." \
    JWT_SECRET="YOUR_SECURE_JWT_SECRET_MIN_32_CHARS" \
    PORT="8080" \
    NODE_ENV="production" \
    FRONTEND_URL="https://your-frontend.azurewebsites.net"
```

### 3. Deploy from Git

```bash
# Configure local Git deployment
az webapp deployment source config-local-git \
  --name currenty-backend \
  --resource-group currenty-rg

# Get deployment credentials
az webapp deployment list-publishing-credentials \
  --name currenty-backend \
  --resource-group currenty-rg

# Add Azure remote and push
git remote add azure https://<deployment-user>@currenty-backend.scm.azurewebsites.net/currenty-backend.git
git push azure main
```

### 4. Alternative: Deploy from GitHub

```bash
# Connect GitHub repository
az webapp deployment source config \
  --name currenty-backend \
  --resource-group currenty-rg \
  --repo-url https://github.com/your-username/currenty-backend \
  --branch main \
  --manual-integration
```

## Configuration for Azure

### Package.json Engines

Ensure `package.json` specifies Node version:

```json
{
  "engines": {
    "node": ">=20.0.0"
  }
}
```

### Startup Command

Azure automatically detects `index.js` as the entry point. If needed, set manually:

```bash
az webapp config set \
  --name currenty-backend \
  --resource-group currenty-rg \
  --startup-file "node index.js"
```

## CORS Configuration

Update `FRONTEND_URL` in environment variables to match your React frontend URL:

```bash
az webapp config appsettings set \
  --name currenty-backend \
  --resource-group currenty-rg \
  --settings FRONTEND_URL="https://your-frontend.azurewebsites.net"
```

## Monitoring and Logs

### View application logs

```bash
# Enable logging
az webapp log config \
  --name currenty-backend \
  --resource-group currenty-rg \
  --application-logging filesystem \
  --level information

# Stream logs
az webapp log tail \
  --name currenty-backend \
  --resource-group currenty-rg
```

### Application Insights (Optional)

```bash
# Create Application Insights
az monitor app-insights component create \
  --app currenty-insights \
  --location westeurope \
  --resource-group currenty-rg

# Link to Web App
az webapp config appsettings set \
  --name currenty-backend \
  --resource-group currenty-rg \
  --settings APPINSIGHTS_INSTRUMENTATIONKEY="<instrumentation-key>"
```

## Testing Deployment

After deployment, test the API:

```bash
# Health check
curl https://currenty-backend.azurewebsites.net/api/health

# Get currencies
curl https://currenty-backend.azurewebsites.net/api/currencies

# Register user (example)
curl -X POST https://currenty-backend.azurewebsites.net/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.pl","password":"test1234"}'
```

## Troubleshooting

### Check logs
```bash
az webapp log tail --name currenty-backend --resource-group currenty-rg
```

### Restart the app
```bash
az webapp restart --name currenty-backend --resource-group currenty-rg
```

### Check configuration
```bash
az webapp config appsettings list \
  --name currenty-backend \
  --resource-group currenty-rg
```

## Cost Optimization

- Use F1 (Free) tier for development/testing
- Upgrade to B1 (Basic) for production if needed
- Free tier limitations:
  - 60 CPU minutes/day
  - 1 GB RAM
  - 1 GB storage
  - Custom domain not available

## Security Recommendations

1. Generate strong JWT_SECRET (min 32 characters)
2. Enable HTTPS only
3. Set proper CORS origin (not wildcard in production)
4. Use Azure Key Vault for secrets (advanced)
5. Enable Azure AD authentication (advanced)

## Backend URL

After deployment, your backend will be available at:
```
https://currenty-backend.azurewebsites.net
```

Share this URL with the frontend team for integration.
