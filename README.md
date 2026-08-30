# 🌱 EcoTracker — Next-Gen Smart City Environmental & Civic Intelligence Platform

<div align="center">

[![Live Demo](https://img.shields.io/badge/🌐%20Live%20Website-eco--tracker--1--frontend.onrender.com-059669?style=for-the-badge&logo=render&logoColor=white)](https://eco-tracker-1-frontend.onrender.com/)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%7C%20Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
[![Python](https://img.shields.io/badge/Backend-Python%203.11%20%7C%20Flask-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://flask.palletsprojects.com/)
[![MongoDB](https://img.shields.io/badge/Database-MongoDB%20Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Docker](https://img.shields.io/badge/Container-Docker%20%7C%20Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
[![Ollama](https://img.shields.io/badge/Local%20AI-Ollama%20%7C%20LLaVA-000000?style=for-the-badge&logo=ollama&logoColor=white)](https://ollama.ai/)
[![Cloudinary](https://img.shields.io/badge/Media-Cloudinary%20CDN-3448C5?style=for-the-badge&logo=cloudinary&logoColor=white)](https://cloudinary.com/)

<p align="center">
  <strong>An AI-powered civic reporting, environmental tracking, and autonomous municipal dispatch ecosystem.</strong><br />
  Enabling real-time citizen-to-government collaboration through GIS mapping, multi-modal vision AI, predictive hazard models, and live IoT telemetry.
</p>

<p align="center">
  <a href="https://eco-tracker-1-frontend.onrender.com/"><strong>🚀 Explore Live Deployment »</strong></a>
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="#-quickstart--installation"><strong>⚡ Quickstart Setup »</strong></a>
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="#-visual-showcase--interface-gallery"><strong>📸 View Interface Gallery »</strong></a>
</p>

</div>

---

## 📸 Visual Showcase & Interface Gallery

<div align="center">

### 🗺️ Live GIS Community Map & Spatial Intelligence
*Full-featured interactive incident map with real-time incident pins, live IoT telemetry streams, and AI hazard forecast layers.*

<a href="./docs/screenshots/map-portal.png">
  <img src="./docs/screenshots/map-portal.png" alt="EcoTracker Live Map Portal" width="96%" style="border-radius: 10px; border: 1px solid #e2e8f0; box-shadow: 0 8px 30px rgba(0,0,0,0.08);" />
</a>

<br/><br/>

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <h4>📍 Multi-Modal Incident Reporting</h4>
      <p><em>Instant GPS locking, voice-to-text dictation, and direct Cloudinary camera upload.</em></p>
      <a href="./docs/screenshots/report-modal.png">
        <img src="./docs/screenshots/report-modal.png" alt="Multi-Modal Incident Dropper Modal" width="100%" style="border-radius: 8px; border: 1px solid #e2e8f0;" />
      </a>
    </td>
    <td width="55%" align="center" valign="top">
      <h4>📋 Citizen Report History & Badges</h4>
      <p><em>Personalized report tracking with real-time status updates and gamified milestone badges.</em></p>
      <a href="./docs/screenshots/my-reports.png">
        <img src="./docs/screenshots/my-reports.png" alt="Citizen Report History and Badges" width="100%" style="border-radius: 8px; border: 1px solid #e2e8f0;" />
      </a>
    </td>
  </tr>
  <tr>
    <td width="45%" align="center" valign="top">
      <h4>🏛️ Executive Command Center</h4>
      <p><em>Scheme-wise workload queues, auto-escalations, and AI budget expenditure forecasts.</em></p>
      <a href="./docs/screenshots/admin-dashboard.png">
        <img src="./docs/screenshots/admin-dashboard.png" alt="Executive Admin Command Center" width="100%" style="border-radius: 8px; border: 1px solid #e2e8f0;" />
      </a>
    </td>
    <td width="55%" align="center" valign="top">
      <h4>🏆 Community Leaderboard & Podium</h4>
      <p><em>Real-time points calculation with dynamic rank tiers, contribution metrics, and top-3 podium.</em></p>
      <a href="./docs/screenshots/leaderboard.png">
        <img src="./docs/screenshots/leaderboard.png" alt="Community Leaderboard and Rankings" width="100%" style="border-radius: 8px; border: 1px solid #e2e8f0;" />
      </a>
    </td>
  </tr>
</table>

</div>

---

## 🌟 Core Pillars & Key Features

### 👨‍💻 1. Citizen Engagement & Reporting Portal
- **Interactive OpenStreetMap (Leaflet):** Real-time spatial visualization of community incidents categorized by *Waste*, *Infrastructure*, *Water*, *Public Property*, and *Other*.
- **Multimodal Issue Submission:**
  - **Camera / Photo Capture:** Upload direct evidence seamlessly stored on Cloudinary with automatic optimization.
  - **🎙️ Voice Dictation:** Integrated browser Speech-to-Text for effortless hands-free incident reporting.
  - **GPS Geolocation:** One-click instant coordinate lock (`navigator.geolocation`) with interactive pin adjustments.
- **Community Interaction:** Upvote critical neighborhood issues, post verified updates, and follow ongoing ticket progress.
- **Personal Dashboard (`/my-reports`):** Live tracking of submitted issues, status history timelines, and municipal feedback.
- **🏆 Community Gamification & Leaderboard (`/leaderboard`):** Dynamic points allocation (reports, upvotes, comments), rank badges (*Champion*, *Expert*, *Advanced*), and top-tier podium rankings.

---

### 🛡️ 2. Executive Municipal Command Center
- **District Analytics & Operations:** Live metrics tracking open, in-progress, and resolved complaints across administrative schemes.
- **Autonomous SLA Watchdog:** Auto-detects tickets breaching regulatory resolution timeframes and auto-escalates severity to **CRITICAL**.
- **Autonomous Municipal Work Order Dispatcher:** Generates standardized, printable work orders detailing required equipment, crew size, safety protocols, and budget allocations.
- **Vehicle Route Optimizer (Greedy TSP):** Calculates the most fuel-efficient transit route connecting active open issues for municipal response trucks.
- **User Governance:** Role-Based Access Control (RBAC), permission elevation, and suspicious activity suspension.
- **Data Exporting:** One-click CSV reports generation for external auditing and council reporting.

---

### 🤖 3. Autonomous AI & Sensor Intelligence Suite
- **📸 LLaVA Visual Auto-Categorization:** Evaluates uploaded evidence photos to determine the hazard category and priority level autonomously.
- **🔍 AI Before & After Verification:** Evaluates post-cleanup evidence against initial reports to assign an objective resolution score before closing tickets.
- **🔮 Predictive Hazard Forecasting:** Projects glowing geospatial risk circles predicting impending environmental risks based on historical clustering.
- **📡 Simulated Smart City IoT Sensor Stream:** Live simulated telemetry nodes on the map monitoring Air Quality Index (AQI), Water Pipeline Pressure, Acoustic Noise, and Drainage levels.
- **💰 AI Maintenance Budget Forecaster:** Aggregates real-time estimated repair costs and contractor allocations into a Year-To-Date (YTD) municipal fiscal overview.

---

## 🏗️ System Architecture

```mermaid
graph TD
    subgraph "Client Layer (React 18 + Vite)"
        A[Citizen Web & Mobile PWA]
        B[Admin Command Dashboard]
    end

    subgraph "Gateway & Application Tier"
        C[Nginx Reverse Proxy / Static Host]
        D[Flask REST API + Gunicorn]
        E[JWT Auth & RBAC Security Layer]
    end

    subgraph "AI & Storage Services"
        F[(MongoDB Atlas Cluster)]
        G[Cloudinary Media CDN]
        H[Local / Remote Ollama LLaVA AI]
    end

    A -->|HTTPS / REST| C
    B -->|HTTPS / REST| C
    C -->|Reverse Proxy /api| D
    D --> E
    E --> F
    D -->|Media Uploads| G
    D -->|Inference Requests| H
```

---

## 🛠️ Technology Stack

| Domain | Technology | Description |
|---|---|---|
| **Frontend Framework** | React 18 + Vite | Lightning-fast component rendering with modern build toolchain |
| **Geospatial & Mapping** | Leaflet + React-Leaflet | Open-source interactive map rendering and spatial telemetry layers |
| **Styling & UI** | Pure Modern CSS + Lucide Icons | Responsive glassmorphic UI, high-contrast dark/light accents |
| **Backend Runtime** | Python 3.11 + Flask | Lightweight, secure RESTful microservice architecture |
| **Production WSGI** | Gunicorn | Multi-worker concurrent HTTP process manager |
| **Database** | MongoDB Atlas | Cloud-hosted NoSQL cluster with geo-spatial indexing capabilities |
| **Vision & Language AI** | Ollama (`llava` model) | Private, local-first multimodal vision and natural language models |
| **Cloud Storage** | Cloudinary API | Automated image optimization, resizing, and global CDN delivery |
| **Containerization** | Docker & Docker Compose | Containerized multi-service development and production deployment |

---

## 🚀 Quickstart & Installation

### Option A: 🐳 Docker Compose (Recommended)

Run the entire full-stack ecosystem with a single command:

1. **Clone the repository:**
   ```bash
   git clone https://github.com/G2005ghosh/Eco-Tracker.git
   cd Eco-Tracker
   ```

2. **Configure Backend Environment:**
   Create or edit `backend/.env`:
   ```env
   PORT=5000
   MONGODB_URI=your_mongodb_atlas_connection_string
   JWT_SECRET_KEY=your_super_secret_jwt_key
   CLIENT_ORIGIN=http://localhost:3000,http://localhost:5173

   # Cloudinary Media Configuration
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret

   # Ollama AI Configuration
   OLLAMA_URL=http://host.docker.internal:11434/api/generate
   OLLAMA_MODEL=llava
   ```

3. **Launch Containers:**
   ```bash
   docker compose up -d --build
   ```

4. **Access the Portals:**
   - 🌐 **Citizen Portal & Map:** [http://localhost:3000](http://localhost:3000)
   - ⚙️ **Backend API Server:** [http://localhost:5000](http://localhost:5000)

---

### Option B: 💻 Manual Local Setup

#### 1. Backend Setup
```bash
cd backend
python -m venv venv

# Windows:
.\venv\Scripts\activate
# macOS / Linux:
# source venv/bin/activate

pip install -r requirements.txt
python run.py
```

#### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

#### 3. Optional: Ollama Vision Model
```bash
ollama run llava
```

---

## 🔑 Default Administrator Seed Account

To populate or reset the initial Superadmin profile in MongoDB:

```bash
# Inside the backend environment:
python seed_admin.py
```

- **Email:** `admin@ecotracker.com`
- **Password:** `admin@123`
- **Role:** `admin` *(Grants instant access to `/admin` Command Center)*

---

## 📡 Key REST API Endpoints

### 🔐 Authentication & Accounts
- `POST /api/auth/register` — Create citizen account
- `POST /api/auth/login` — Authenticate and retrieve JWT token

### 📍 Incident Reporting
- `GET /api/issues` — Retrieve all active community reports
- `POST /api/issues` — File a new environmental report
- `POST /api/issues/upload-image` — Upload evidence directly to Cloudinary
- `POST /api/issues/parse-voice` — AI-assisted voice transcript parser
- `GET /api/issues/leaderboard` — Community points and ranking board
- `GET /api/issues/predictive-hazards` — AI forecasted risk clusters
- `GET /api/issues/iot-sensors` — Real-time smart sensor readings

### 🛡️ Municipal Operations
- `GET /api/admin/users` — List registered users
- `PATCH /api/admin/issues/:id/status` — Update issue status (Pending / In Progress / Resolved)
- `POST /api/admin/run-sla-watchdog` — Trigger autonomous SLA scan
- `GET /api/admin/work-order/:issueId` — Generate automated municipal work order

---

## 🔒 Security & Best Practices
- **Strict Role-Based Access Control (RBAC):** Admin endpoints protected with `@admin_required` decorators.
- **Zero Raw Credential Baking:** Complete decoupling via environment variables.
- **Fail-Safe Cloudinary Fallbacks:** Automated fallback to local disk storage if cloud credentials are absent.
- **Resilient Database Handshakes:** Automatic reconnect hooks on worker pool bootup to eliminate cold-start dropouts.

---

## 📄 License
Distributed under the **MIT License**. See `LICENSE` for more information.

<div align="center">
  <sub>Built with ❤️ for sustainable, resilient, and responsive smart cities.</sub>
</div>
