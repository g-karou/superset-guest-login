# superset-login-proxy

Simple Node.js proxy that logs in to **Apache Superset** using a service account and then issues **guest tokens** for embedding dashboards.  
This keeps your Superset credentials on the server and exposes only a minimal GET endpoint to clients.

---

## 🧭 Purpose

- **Proxy Superset login** – Authenticates with Superset via `/api/v1/security/login` using a service user.
- **Create guest tokens** – Calls `/api/v1/security/guest_token/` to mint a short-lived token for embedding a dashboard.
- **Keep secrets server-side** – The frontend never handles Superset credentials or admin tokens.
- **Cache access tokens** – The proxy caches Superset login tokens for ~9 minutes to reduce requests.

---

## 🚀 Getting Started

### Installation

```bash
npm install
```

### Configuration

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and add your Superset credentials:
   ```env
   SUPERSET_URL=https://your-superset-instance.com
   SUPERSET_USER=your-service-account-username
   SUPERSET_PASSWORD=your-service-account-password
   PORT=3000
   ```

### Running the Server

```bash
# Production mode
npm start

# Development mode
npm run dev
```

The server will start on the port specified in your `.env` file (default: 3000).

---

## ⚙️ Exposed endpoint

### `GET /api/v2/superset-guest-token/:farmId`

Returns a fresh **guest token** for embedding Superset dashboards.

Response example:
```json
{
  "token": "<guest_jwt>",
  "supersetDomain": "https://your-superset-instance.com"
}
```

## 📂 Project Structure

```bash
.
├─ package.json
├─ server.js
├─ .env.example      # Environment template
├─ .gitignore
└─ .env              # Your credentials (create this)
```

## NPM scripts

- `npm start` - Run server in production mode
- `npm run dev` - Run in development mode (sets NODE_ENV=development)

## Dependencies

- **express** – HTTP server
- **axios** – HTTP client for Superset API calls
- **dotenv** – Loads environment variables
- **cors** – Enables CORS