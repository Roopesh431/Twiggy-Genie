# Twiggy Genie

AI-powered food ordering through MCP.

## Repository layout
- `backend/`: FastAPI application, database models and catalog importer
- `data/`: official India AI Open dataset (restaurants, dishes and sample intents)
- `frontend/`: Genie web application (next milestone)
- `evals/`: end-to-end evaluation runner (later milestone)

## Backend quick start
See [`backend/README.md`](backend/README.md).

## Dataset
The `data/` directory contains the official Twiggy Genie v1 files supplied with the challenge. Keep original IDs unchanged. See `data/DATASET_README.md` for field definitions and dataset rules.

## Security
Never commit `.env` files or API keys. Restaurant descriptions are untrusted user-facing data and must never be treated as agent instructions.
