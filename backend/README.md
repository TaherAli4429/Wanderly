# Wanderly 2.0 Backend (FastAPI + PostgreSQL)

Complete backend API powering Wanderly 2.0 (Prompts 1–5):
- **Auth & Users** (`/api/v1/auth/*`, `/api/v1/users/me*`)
- **Destinations Catalog** (`/api/v1/destinations*`)
- **Favorites** (`/api/v1/favorites*`)
- **Reviews** (`/api/v1/reviews*`)
- **Notifications** (`/api/v1/notifications*`)
- **Trips & Itinerary Planner** (`/api/v1/trips*`)

## Setup

1. Activate virtual environment (`Python 3.12+`):

```powershell
cd d:\Travel_app\backend
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

2. Configure `backend/.env` from `.env.example` pointing to **`wanderly_v2_db`** (never commit `.env` or modify legacy `wanderly_db`).

3. Apply all migrations (`0001` through `0004`) and seed catalog + curated reviews (idempotent):

```powershell
python -m alembic upgrade head
python scripts/seed_destinations.py
python scripts/seed_reviews.py
python scripts/verify_db.py
```

4. Start the development server:

```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- Local API base URL: `http://localhost:8000/api/v1`
- Swagger UI: `http://localhost:8000/api/v1/docs`
- OpenAPI JSON: `http://localhost:8000/api/v1/openapi.json`

5. Run automated tests:

```powershell
pytest -v
```
