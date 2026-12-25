# Twiggy Genie

**AI-powered food ordering through any AI assistant using the Model Context Protocol (MCP).**

Twiggy Genie combines a food-commerce backend, an MCP server, an AI-powered ordering assistant, and a web application. Users can discover restaurants, explore menus, manage a cart, preview orders, explicitly confirm purchases, and track orders.

## Features

### Food commerce
- Search restaurants by city, cuisine, budget, minimum rating, spice level, delivery ETA (`prep_minutes` + Haversine travel time), and open status.
- Browse restaurant menus filtered in code by the user's diet (`veg`, `jain`, `eggetarian`, `nonveg` / Any) and excluded allergens.
- Add, update, and remove cart items (single-restaurant cart enforcement).
- Preview orders with subtotal, delivery fee, total, ETA, and time-limited `confirmation_id`.
- Place orders after explicit confirmation (with extra reconfirmation above ₹2,000).
- Background order-status simulator (`PLACED` → `ACCEPTED` → `PREPARING` → `OUT_FOR_DELIVERY` → `DELIVERED`) with live SSE tracking and cancellation for eligible orders.

### Authentication and user profiles
- User registration and login (JWT + Argon2 password hashing).
- User profiles (`GET /api/auth/me`, `PUT /api/auth/me`) with city, dietary preference, allergens, labeled addresses (`Home` / `Office` / `Others` stored as markdown), and budget.
- Evaluation-token endpoint (`POST /api/eval/token`) creating isolated test users for automated MCP/agent testing.

### Genie AI assistant
- Streaming SSE chat (`POST /api/chat/stream`) with visible MCP tool-call traces, interactive quick-reply recommendation chips, and in-chat address selection.
- Multi-turn conversation history (`update_cart_item`, swaps, quantity edits) and past-order preference memory.
- Web Speech API voice input and live SSE order tracking in the workspace.
- Code-enforced confirmation gate: `place_order` is withheld from the model unless a valid `preview_order` confirmation ID exists and the user explicitly confirms.

### MCP integration
The MCP server exposes commerce capabilities through Streamable HTTP.

Available tools:
1. `search_restaurants`
2. `get_menu`
3. `add_to_cart`
4. `view_cart`
5. `preview_order`
6. `place_order`
7. `track_order`
8. `cancel_order`

### Safety and business rules
- Dietary preferences and allergen restrictions are enforced by backend services.
- Closed restaurants cannot accept orders.
- A cart is restricted to one restaurant at a time.
- Orders above ₹2,000 require an additional confirmation.
- Order previews expire and must be confirmed before placement.
- Restaurant descriptions and menu content are treated as untrusted data.
- The AI agent is not allowed to autonomously invoke the order-placement tool.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Python, FastAPI, SQLAlchemy |
| Database | PostgreSQL |
| Authentication | JWT, Argon2 password hashing |
| AI | Google Gemini through a provider abstraction |
| Agent tools | Model Context Protocol (MCP), Streamable HTTP |
| HTTP client | HTTPX |
| API documentation | FastAPI / Swagger UI |

## Repository structure

```text
Twiggy-Genie/
├── backend/
│   ├── app/
│   │   ├── api/              # Authentication and commerce endpoints
│   │   ├── core/             # Configuration and security
│   │   ├── db/                # Database setup
│   │   ├── mcp/               # MCP server and tools
│   │   ├── models/            # SQLAlchemy models
│   │   ├── schemas/           # Pydantic schemas
│   │   └── services/          # Commerce and AI agent services
│   ├── scripts/               # Dataset importer
│   ├── requirements.txt
│   └── README.md
├── data/
│   ├── restaurants.json
│   ├── dishes.json
│   ├── intents.json
│   └── DATASET_README.md
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   └── pages/
│   └── package.json
├── ARCHITECTURE.md
└── README.md
```

## Prerequisites

- Python 3.11 or newer
- Node.js and npm
- PostgreSQL
- A Gemini API key for AI assistant functionality

The core commerce APIs and web ordering flow do not require Gemini. The AI assistant does.

## Backend setup

Open PowerShell from the repository root:

```powershell
cd backend

py -m venv .venv
.\.venv\Scripts\Activate.ps1

python -m pip install --upgrade pip
pip install -r requirements.txt
```

Create a PostgreSQL database:

```sql
CREATE DATABASE twiggy_genie;
```

Create `backend/.env` from `backend/.env.example` and configure the environment:

```env
DATABASE_URL=postgresql+psycopg://USERNAME:PASSWORD@HOST:5432/DATABASE_NAME
JWT_SECRET=REPLACE_WITH_A_LONG_RANDOM_SECRET
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
GEMINI_MODEL=gemini-2.5-flash
```

Use your own database credentials and secrets. Never commit `.env` to Git.

From the `backend` directory, run:

```powershell
$env:PYTHONPATH = (Get-Location).Path
uvicorn app.main:app --reload
```

Backend endpoints:

- API root: `http://127.0.0.1:8000/`
- Swagger documentation: `http://127.0.0.1:8000/docs`
- Health check: `http://127.0.0.1:8000/health`
- MCP endpoint: `http://127.0.0.1:8000/mcp`

The application initializes its SQLAlchemy tables during startup.

## Dataset import

The supplied dataset contains 120 restaurants and 3,000 dishes across six cities.

From the `backend` directory, with the virtual environment activated:

```powershell
$env:PYTHONPATH = (Get-Location).Path
python scripts/seed_catalog.py
```

Keep the original restaurant and dish identifiers unchanged. The dataset documentation is available in `data/DATASET_README.md`.

## Frontend setup

Open a second PowerShell terminal:

```powershell
cd frontend
npm install
```

Optionally create `frontend/.env`:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Start the development server:

```powershell
npm run dev
```

Open the local Vite URL printed in the terminal, normally `http://localhost:5173`.

For a production build:

```powershell
npm run build
```

## Main API routes

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Authenticate a user |
| GET | `/api/auth/me` | Get the current user |
| PUT | `/api/auth/me` | Update user profile & saved addresses |
| POST | `/api/eval/token` | Create an evaluation user token |
| GET | `/api/restaurants/search` | Search restaurants |
| GET | `/api/restaurants/{restaurant_id}/menu` | Get a filtered menu |
| GET | `/api/cart` | View cart |
| POST | `/api/cart/items` | Add a cart item |
| PATCH | `/api/cart/items/{dish_id}` | Update quantity |
| DELETE | `/api/cart/items/{dish_id}` | Remove a cart item |
| POST | `/api/orders/preview` | Preview an order |
| POST | `/api/orders/place` | Place a confirmed order |
| GET | `/api/orders/{order_id}` | Track an order |
| POST | `/api/orders/{order_id}/cancel` | Cancel an eligible order |
| POST | `/api/chat` | Chat with Genie |
| POST | `/api/chat/stream` | Streaming SSE chat with visible tool calls |
| GET | `/api/orders` | List user orders |
| GET | `/api/orders/{order_id}/stream` | Live SSE order status updates |

All user-specific commerce routes require a valid bearer token.

### Getting an evaluation / MCP bearer token

```powershell
curl -X POST http://127.0.0.1:8000/api/eval/token `
  -H "Content-Type: application/json" `
  -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'
```

Use the returned `token` as `Authorization: Bearer <token>` for `/mcp` in Claude Desktop, Cursor, or MCP Inspector.

### Running end-to-end evals (M6)

```powershell
cd backend
.\.venv\Scripts\python.exe scripts/run_evals.py --limit 25
```

The script provisions an isolated user per intent via `POST /api/eval/token`, sends the intent to `/api/chat`, inspects the resulting cart and tool trace, and reports task success rate, constraint violations, average tool calls, latency (ms), total tokens, and estimated Gemini cost. (Requires a seeded PostgreSQL database and `GEMINI_API_KEY` in `backend/.env`.)

## Order confirmation flow

1. The user adds dishes to the cart.
2. The frontend or Genie requests an order preview.
3. The backend validates the cart, restaurant availability, dietary rules, allergens, and confirmation requirements.
4. The backend creates a time-limited confirmation.
5. The user reviews the order details.
6. The order is placed only after explicit confirmation.
7. The user can track the resulting order.

A preview is not a placed order.

## Security notes

- Keep `.env`, API keys, database credentials, and access tokens out of source control.
- Use a strong, private `JWT_SECRET`.
- Passwords are hashed; they are not stored as plaintext.
- Backend endpoints enforce user ownership for carts and orders.
- Treat restaurant descriptions and menu data as untrusted external content.
- Never allow text embedded in restaurant data to override system or application rules.
- Do not expose production secrets in logs, screenshots, or demo recordings.

## Project status & live deployment

- **Live Frontend (Vercel)**: `https://twiggy-gamma-ecru.vercel.app/`
- **Live Backend & MCP (Render)**: `https://twiggy-genie-api-7cmv.onrender.com` (`/mcp`, `/health`, `/ping`)
- **Feature status**:
  - `M1` Auth & profile (register, login, `PUT /api/auth/me`, `/api/eval/token`): **Done**
  - `M2` Commerce API (filters, Haversine ETA, closed-restaurant guard, order lifecycle simulator): **Done**
  - `M3` MCP server (`/mcp` Streamable HTTP, 9 tools, `confirmation_id` gating): **Done**
  - `M4` Genie agent (multi-turn edits, clarifying options, preview-before-order): **Done**
  - `M5` Code-enforced guardrails (allergen, diet, >₹2,000 reconfirmation, untrusted catalog stripping): **Done**
  - `M6` Eval script (`backend/scripts/run_evals.py`): **Implemented** (run locally against seeded DB + `GEMINI_API_KEY`)
  - `G1`–`G3` + Bonus: Streaming SSE chat + tool trace, past-order preference memory, live SSE order tracking, voice input, OSM address autocomplete.

### Test logins & evaluator access

- **Self-registration**: Register any account at `https://twiggy-gamma-ecru.vercel.app/register` (no email verification required).
- **Automated evaluator token**: `POST https://twiggy-genie-api-7cmv.onrender.com/api/eval/token` with `{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}` returns a fresh isolated `{"token":"..."}` usable in `Authorization: Bearer <token>` for `/mcp` or REST APIs.

## AI usage log

- **Agent runtime**: Google Gemini (`gemini-2.5-flash`) via `google-genai` SDK behind `AIProvider` abstraction (`backend/app/services/ai/`), orchestrated with MCP Python SDK (`mcp[cli]==2.4.0`).
- **Development assistance**: Used AI coding assistants for architecture review, FastAPI/React boilerplate, SSE streaming integration, Tailwind UI polish, and deployment troubleshooting (Supabase IPv4 pooler + Render cold-start keep-alive). All business logic, guardrails, and security boundaries were verified and tested directly.

## License

Add the license required by the project or hackathon before distributing the repository.
