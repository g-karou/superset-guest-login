import express from "express";
import axios from "axios";
import dotenv from "dotenv";
import cors from "cors";

dotenv.config();

const {
  SUPERSET_URL,
  SUPERSET_USER,
  SUPERSET_PASSWORD,
  PORT = 3000,
} = process.env;

if (!SUPERSET_URL || !SUPERSET_USER || !SUPERSET_PASSWORD) {
  console.error("❌ Missing required env vars: SUPERSET_URL, SUPERSET_USER, SUPERSET_PASSWORD");
  process.exit(1);
}

// Cache for Superset access token to avoid repeated logins
let supersetToken = { token: "", expires: 0 };

async function getSupersetAccessToken() {
  const now = Date.now();
  // Return cached token if still valid
  if (supersetToken.token && now < supersetToken.expires) {
    console.log("🟢 Using cached Superset access token");
    return supersetToken.token;
  }

  console.log("🔵 Fetching new Superset access token...");
  const loginUrl = `${SUPERSET_URL}/api/v1/security/login`;
  const body = {
    provider: "db",
    username: SUPERSET_USER,
    password: SUPERSET_PASSWORD,
    refresh: true,
  };

  try {
    console.log("➡️ POST", loginUrl, JSON.stringify(body, null, 2));
    const { data } = await axios.post(loginUrl, body, {
      headers: { "Content-Type": "application/json" },
      timeout: 10000,
    });

    console.log("✅ /security/login response raw:", data);

    const token = data?.access_token || data?.token;
    if (!token) {
      console.error("❌ No access_token in Superset response:", data);
      throw new Error("Missing access_token");
    }

    // Cache token for 9 minutes
    supersetToken = {
      token,
      expires: now + 9 * 60 * 1000,
    };
    console.log("✅ Superset access token cached until:", new Date(supersetToken.expires).toISOString());
    return token;
  } catch (err) {
    console.error("❌ Superset login failed");
    if (err.response) {
      console.error("Status:", err.response.status);
      console.error("Body:", err.response.data);
    } else {
      console.error(err.message);
    }
    throw err;
  }
}

// Express server setup
const app = express();
app.use(cors());

app.get("/api/v2/superset-guest-token", async (req, res) => {

  try {
    const access = await getSupersetAccessToken();

    // Guest token payload - customize user info and resources as needed
    const payload = {
      user: {
        username: "",
        first_name: "",
        last_name: "",
        roles: [],
      },
      resources: [],
      rls: [],
    };

    const guestUrl = `${SUPERSET_URL}/api/v1/security/guest_token/`;
    console.log("➡️ POST", guestUrl);
    console.log("📦 Payload:", JSON.stringify(payload, null, 2));

    const { data } = await axios.post(guestUrl, payload, {
      headers: {
        Authorization: `Bearer ${access}`,
        "Content-Type": "application/json",
      },
      timeout: 10000,
    });

    console.log("✅ Guest token response raw:", data);

    if (!data?.token) {
      console.error("❌ Superset did not return token:", data);
      return res.status(502).json({ error: "Invalid Superset response", body: data });
    }

    console.log("✅ Guest token created successfully (length:", data.token.length, ")");
    res.json({ 
      token: data.token, 
      supersetDomain: SUPERSET_URL 
    });
  } catch (err) {
    console.error("❌ Guest token request failed");
    if (err.response) {
      console.error("Status:", err.response.status);
      console.error("Headers:", err.response.headers);
      console.error("Body:", err.response.data);
    } else {
      console.error(err.message);
    }
    res.status(500).json({
      error: "Failed to create guest token",
      details: err.response?.data || err.message,
    });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Superset proxy (GET) running at http://localhost:${PORT}`);
});
