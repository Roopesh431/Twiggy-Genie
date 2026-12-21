# Twiggy Genie backend

## Requirements
- Python 3.11+
- PostgreSQL 14+

## Setup (Windows PowerShell)

```powershell
cd D:\Assignments\IAIO\backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `.env` and set your PostgreSQL username/password and database name.

Create the database in PostgreSQL:

```sql
CREATE DATABASE twiggy_genie;
```

## Run the API

```powershell
$env:PYTHONPATH = (Get-Location).Path
uvicorn app.main:app --reload
```

Open http://127.0.0.1:8000/docs and check http://127.0.0.1:8000/health.

## Import the official dataset

The `data` folder must be alongside `backend` (as in the repository root).

```powershell
$env:PYTHONPATH = (Get-Location).Path
python scripts/seed_catalog.py
```

The importer preserves the original restaurant and dish IDs and is safe to rerun (updates existing records).

Expected initial totals: 120 restaurants and 3,000 dishes.

## Current status
- [x] FastAPI application foundation
- [x] PostgreSQL SQLAlchemy connection
- [x] Restaurant and dish models
- [x] JSON catalog importer
- [ ] Authentication and evaluation token endpoint
- [ ] Commerce endpoints
- [ ] MCP tools
