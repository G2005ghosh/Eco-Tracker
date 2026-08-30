# 🌍 EcoTracker

EcoTracker is a modern Smart City portal that enables citizens to report local environmental and infrastructure issues. The application features an interactive map, community gamification, AI-powered image analysis, and a robust admin dashboard for civic management.

## ✨ Key Features

### 👨‍💻 For Citizens
- **Interactive Map Portal:** View, upvote, and comment on issues reported by others in your community.
- **Issue Reporting:** Drop pins directly on the map to report Waste, Infrastructure, Water, or Public Property issues.
- **AI Auto-Categorization:** Upload a photo of the incident, and our local AI model (LLaVA) will automatically categorize it and assess its severity.
- **Gamification & Leaderboard:** Earn points and badges for reporting and resolving issues. Compete on the community leaderboard.
- **PWA Support:** Install the app on your mobile device for a native-like experience.
- **Persistent Sessions:** Seamlessly refresh or open new tabs without losing your authenticated session.

### 🛡️ For Administrators
- **Admin Dashboard:** Get a bird's-eye view of all reports with rich, interactive charts and analytics.
- **Issue Management:** Update the status of reports, add resolution notes, and notify citizens.
- **User Management:** Monitor active users and suspend accounts if necessary.
- **Data Export:** Export issue reports to CSV for external processing and record-keeping.
- **Automated Email Alerts:** (Configurable via SMTP) Notify reporters automatically when their issue's status is updated.

### 🤖 Autonomous AI Suite
- **📸 AI Before & After Verifier:** Automatically compares the original issue photo with the cleanup photo when marking an issue "Resolved", generating a cleanup quality score (via LLaVA).
- **🛡️ Auto-Cluster & Ticket Consolidation:** Detects if multiple users report the same issue in the same area and merges them into a single Master Ticket to prevent duplicates.
- **⚡ Zero-Touch Municipal Work Order Generator:** AI automatically generates a printable municipal dispatch sheet containing recommended crew size, contractor type, equipment, and safety hazards.
- **⏰ Autonomous SLA Watchdog:** A background scanner automatically escalates issues to "Critical" priority if they breach their resolution timeframe SLA.
- **💬 AI Civic Auto-Responder:** An official AI bot automatically answers citizens' questions in the comments section based on the current issue status.
- **🗺️ Predictive Hazard Forecasting:** Projects a glowing heat map on the main portal, predicting future potential hazards based on current report trends.
- **🎙️ Multilingual Voice-to-Text Reporting:** Uses browser-native SpeechRecognition to instantly transcribe voice reports in any language, passing the transcript to the AI to auto-populate the report form.
- **🚚 AI Route Optimization for Cleanup Crews:** Calculates the most efficient driving path between all open actionable issues using Haversine distances and a Greedy TSP algorithm, generating an interactive route map.
- **📡 Simulated IoT Sensor Integration:** Fetches simulated real-time smart city telemetry (Air Quality, Water Pressure, Noise, Drainage) and renders color-coded, pulsing nodes on the Leaflet map.
- **💰 AI Budget & Cost Estimator:** The AI acts as a municipal accountant, calculating estimated maintenance costs and labor budgets for every Work Order, which roll up into a live YTD Financial module on the admin dashboard.

### 📱 100% Mobile & Android Ready
All features (including the AI Suite) are fully responsive and optimized for mobile devices, including small Android phones. 
- **Voice Reporting:** Uses native Android/iOS microphone dialogs and automatically detects the device's system language for multilingual support. *(Note: Voice reporting requires an HTTPS connection in production).*
- **Camera Integration:** Tap the new 📷 Camera button to instantly open your phone's rear camera to capture and auto-categorize an issue on the go.
- **Responsive Overlays:** The Route Optimizer slides up as a native-feeling bottom sheet, and map overlays dynamically adapt to small screens.

## 🛠️ Tech Stack

- **Frontend:** React 18, Vite, React Router, Leaflet (Maps), Recharts, HTML5 Canvas (Particle animations).
- **Backend:** Python, Flask, PyMongo, JWT Auth, Flask-Limiter, Werkzeug.
- **Database:** MongoDB Atlas.
- **AI Integration:** Ollama (running the `llava` vision model locally for private image analysis).

---

## 🚀 Local Development Setup

### 1. Prerequisites
- **Node.js** (v16+)
- **Python** (3.9+)
- **MongoDB Atlas** account (or local MongoDB)
- **Ollama** installed locally (if you wish to use the AI Image Analysis feature)

### 2. Backend Setup
Navigate to the `backend` directory and set up your environment:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
```

Create a `.env` file in the `backend` directory:
```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET_KEY=your_super_secret_jwt_key
PORT=5000
```

Start the Flask server:
```powershell
.\venv\Scripts\python.exe run.py
```

### 3. Frontend Setup
Open a new terminal, navigate to the `frontend` directory:

```powershell
cd frontend
npm install
```

Create a `.env` file in the `frontend` directory:
```env
VITE_API_URL=http://localhost:5000/api
```

Start the Vite dev server:
```powershell
npm run dev
```

### 4. AI Setup (Optional)
To enable the "Auto-Categorize with AI" button, ensure Ollama is installed on your machine, and download the LLaVA vision model:

```bash
ollama pull llava
```
The Flask backend will automatically route image analysis requests to your local Ollama instance at `http://localhost:11434`.

---

## ☁️ Deployment (Render.com)

EcoTracker is 100% configured to be deployed on [Render](https://render.com) for both the Frontend and Backend. Render handles monorepos seamlessly, allowing you to deploy both services from the exact same GitHub repository.

### Step 1: Deploy the Backend (Web Service)
1. In your Render Dashboard, click **New +** > **Web Service**.
2. Connect your GitHub repository.
3. Configure the service:
   * **Name:** `ecotracker-api` (or similar)
   * **Root Directory:** `backend`
   * **Environment:** `Python`
   * **Build Command:** `pip install -r requirements.txt`
   * **Start Command:** `gunicorn -w 2 -b 0.0.0.0:$PORT run:app`
4. Add these **Environment Variables**:
   * `MONGODB_URI` = `your_atlas_connection_string`
   * `JWT_SECRET_KEY` = `generate_a_long_random_string`
   * `CLIENT_ORIGIN` = *(Leave blank for now, you will update this in Step 3)*
5. Click **Create Web Service**. Wait for it to deploy and copy the backend URL (e.g., `https://ecotracker-api.onrender.com`).

### Step 2: Deploy the Frontend (Static Site)
1. In your Render Dashboard, click **New +** > **Static Site**.
2. Connect the same GitHub repository.
3. Configure the service:
   * **Name:** `ecotracker-web` (or similar)
   * **Root Directory:** `frontend`
   * **Build Command:** `npm install --legacy-peer-deps && npm run build`
   * **Publish Directory:** `dist`
4. Add these **Environment Variables**:
   * `VITE_API_URL` = `https://ecotracker-api.onrender.com/api` *(Use the URL from Step 1 + /api)*
   * `NPM_CONFIG_LEGACY_PEER_DEPS` = `true` *(Critical to fix Leaflet map dependency conflicts during Render's auto-install)*
5. **Important for React Router:** Go to the "Redirects/Rewrites" tab of your Static Site settings in Render and add a rule:
   * Source: `/*`
   * Destination: `/index.html`
   * Action: `Rewrite`
6. Click **Create Static Site**. Wait for it to deploy and copy the frontend URL (e.g., `https://ecotracker-web.onrender.com`).

### Step 3: Link Them Together (CORS)
1. Go back to your **Backend Web Service** settings in Render.
2. Under Environment Variables, update `CLIENT_ORIGIN` to your exact Frontend URL (e.g., `https://ecotracker-web.onrender.com`).
3. Render will automatically redeploy the backend with the correct CORS permissions. You're done!

> **Note on AI Features in Production:** The AI Auto-Categorization feature relies on a local GPU running Ollama. On Render's free tier, this is disabled gracefully. Users will see a polite message that the AI feature is offline in production, but all manual reporting features will continue to work perfectly.

---

## 🔒 Authentication Flow
The application uses JSON Web Tokens (JWT) for authentication. 
Tokens are securely stored in the browser's `localStorage`, allowing users to maintain their session across multiple tabs and page refreshes. Role-based access control (RBAC) ensures that only users with the `admin` role can access the `/admin` portal and admin API routes.

## 🧪 Testing

Run backend tests using `pytest`:
```powershell
cd backend
.\venv\Scripts\python.exe -m pytest
```

Run frontend verification and production build tests:
```powershell
cd frontend
npm test
```

---

## 🐳 Running with Docker

EcoTracker is containerized and ready to run with a single command via Docker Compose.

### 1. Prerequisites
- Docker Desktop installed and running
- Ollama running on your host machine (for local AI features)

### 2. Start the Application
From the root directory, run:

```bash
docker compose up -d
```

This will spin up:
- **Frontend Container (`ecotracker-frontend`):** High-performance Nginx web server on `http://localhost:3000`
- **Backend Container (`ecotracker-backend`):** Python Flask API server with Gunicorn on `http://localhost:5000`
- **Host AI Bridge:** Automatically routes AI queries from inside the Docker container to your host machine's Ollama instance at `http://host.docker.internal:11434`

### 3. Stop Containers
```bash
docker compose down
```

