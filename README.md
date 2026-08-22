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
.\venv\Scripts\python.exe app.py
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
