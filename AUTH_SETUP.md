# Twiggy Genie M1 Authentication

1. Copy the patch files into the matching paths in your existing project.
2. Keep your existing `backend/app/db.py`, catalog model and dataset files.
3. Install dependencies from `backend` with `.venv` active:

```powershell
pip install -r requirements.txt
```

4. Keep your current Supabase `DATABASE_URL` in `backend/.env` and add:

```env
JWT_SECRET=YOUR_LONG_RANDOM_SECRET
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
APP_ENV=development
```

Generate a secret with:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

5. Restart:

```powershell
$env:PYTHONPATH = (Get-Location).Path
uvicorn app.main:app --reload
```

The application creates the new `users` and `user_profiles` tables at startup. Existing catalog tables and records are preserved.

## Test evaluator contract

POST `/api/eval/token`:

```json
{
  "profile": {
    "diet": "veg",
    "allergens": ["peanut"],
    "city": "Bengaluru",
    "budget": 500
  }
}
```

Response:

```json
{"token": "..."}
```

Each call creates a fresh isolated user.

## Other endpoints

- POST `/api/auth/register`
- POST `/api/auth/login`
- GET `/api/auth/me` (Bearer token required)
- PUT `/api/auth/me` (Bearer token required)

Do not commit `.env`, JWT secrets or database credentials.
