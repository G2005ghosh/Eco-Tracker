# EcoTracker

EcoTracker is a React/Vite frontend with a Flask/MongoDB API for reporting and managing local environmental issues.

## Local development

1. Copy `backend/.env.example` to `backend/.env` and configure MongoDB and JWT values.
2. Copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL=http://localhost:5000/api`.
3. Install backend dependencies and start Flask:

   ```powershell
   cd backend
   .\venv\Scripts\python.exe -m pip install -r requirements.txt
   .\venv\Scripts\python.exe app.py
   ```

4. Start the frontend in a second terminal:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

## Production deployment

### Backend

- Set `MONGODB_URI` to the production MongoDB database.
- Set a long random `JWT_SECRET_KEY` and a strong `SEED_ADMIN_PASSWORD`.
- Set `CLIENT_ORIGIN` to the exact deployed frontend origin.
- Deploy the `backend` directory with the included `Procfile`, or run:

  ```bash
  gunicorn -w 2 -b 0.0.0.0:$PORT app:app
  ```

- Do not enable Flask debug mode in production.

### Frontend

- Set `VITE_API_URL` to the deployed backend API URL, including `/api`.
- Build with `npm run build` and serve the generated `frontend/dist` directory.
- Configure the host to rewrite client-side routes to `index.html` so `/login`, `/home`, and `/admin` work after refresh.
- Use HTTPS for both frontend and backend.

## Tests

Backend API tests are in `backend/tests`. Run them from the `backend` directory:

```powershell
.\venv\Scripts\python.exe -m pytest
```

The responsive layout contract test checks that the mobile layout rules remain present for the application pages. Visual device checks should still be performed in the deployed browser environment.
