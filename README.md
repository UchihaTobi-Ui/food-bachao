# Food Bachao — Team TORRENT (SciX India Hackathon)

**AI-Powered Smart Food Waste Reduction and Sustainable Redistribution Ecosystem for Institutional Kitchens and Food Processing Units**

- **Live Deployment:** https://food-bachao.vercel.app/
- **Team:** TORRENT
- **Institution:** Techno Main Salt Lake, Kolkata
- **Category:** Engineering (SciX India Hackathon)
- **Slogan:** *Don't Just Manage Food Waste. Predict It, Prevent It and Redistribute Surplus.*

## Key Features
- **Dual Role-Separated Interfaces:**
  - **Admin Governance UI**: Dark-forest sidebar, cross-institution control centre, 7 KPI cards, 14-day waste & redistribution trends, AI prediction vs. actual validation, FSSAI audit trail, Kolkata NGO network map, CSV export, 8-step live judge walkthrough, and an Admin-only **Admin Console** (API key vault, Google OAuth Client ID, Admin Google email allowlist, access policies, and audit logs).
  - **User Portal UI**: Streamlined workspace for **Kitchen Staff** (Log Meal Batch, AI Meal Forecast, Stock & Expiry, FSSAI Safety) and **NGO Partners** (ranked NGO matches & 6-stage pickup lifecycle), plus an **AI Operations Advisor** chat panel and **Save Snapshot** bookmarks.
- **Google Sign-In & Role-Based Sessions**: OAuth 2.0 ID token verification with an Admin email allowlist, `scrypt` Admin passcode setup/login, User sign-in, and HMAC-SHA256 `HttpOnly` cookie sessions (`food_bachao_session`).
- **AI Operations Advisor**: Powered by Google Gemini (`gemini-3.5-flash-lite`) and Groq (`openai/gpt-oss-20b`) via server environment variables (`GEMINI_API_KEY`, `GROQ_API_KEY`), with automatic multi-provider and empirical fallback.
- **ML Demand Forecasting**: Pure-NumPy `RandomForestRegressor` predicting meal demand and tight preparation quantities (`+2.5%` buffer) to prevent over-production before cooking starts.
- **FSSAI 2019 Safety & SWM Rules 2026 Compliance**: Human-in-the-loop safety checklist (temperature, `<4h` window, sensory, packaging, staff sign-off); unsuitable food routes to `GreenLoop Compost & Biogas Co-op`.

## One-Click Launch
Double-click `Start-Food-Bachao.bat` in `D:\scix-food-waste-ecosystem\` to launch the backend + built React UI at **`http://127.0.0.1:8000/`**.

## Manual Development Mode
```powershell
# Terminal 1 - Backend
cd D:\scix-food-waste-ecosystem\backend
D:\scix-food-waste-ecosystem\venv\Scripts\uvicorn.exe app:app --host 127.0.0.1 --port 8000

# Terminal 2 - Frontend (optional hot-reload dev mode)
cd D:\scix-food-waste-ecosystem\frontend
npm.cmd run dev
```
