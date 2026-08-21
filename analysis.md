# EcoTracker Project Analysis

## Overview
EcoTracker is a full-stack web application designed for reporting and managing local environmental issues.

## Architecture
The project is split into two main parts: a React/Vite frontend and a Flask/MongoDB backend API.

### Frontend
- **Framework**: React powered by Vite.
- **Structure**: The `src` folder contains `components`, `context`, `pages`, and `services`.
- **Testing**: End-to-end testing is set up using Playwright (`e2e/`, `playwright.config.js`).
- **Linting**: Uses oxlint (`.oxlintrc.json`).
- **Styling**: Standard CSS (`App.css`, `index.css`).

### Backend
- **Framework**: Python with Flask.
- **Database**: MongoDB for data storage (configured via `MONGODB_URI`).
- **Authentication**: JWT-based authentication.
- **Rate Limiting**: Uses Redis for shared login rate limiting across workers in production.
- **Media Storage**: Uses Cloudinary for storing uploaded report images in production, falling back to local file system for development.
- **Structure**: Modularized into `app/` containing `models.py`, `extensions.py`, `routes/`, and `utils/`.
- **Testing**: API tests are written using `pytest` located in `backend/tests/`.

## Deployment
- **Backend**: Ready for production deployment using Gunicorn (configured via `Procfile`). Requires environment variables for production database, strong secrets, CORS origin, Redis, and Cloudinary.
- **Frontend**: Can be built using `npm run build` to generate static assets in `frontend/dist`.
