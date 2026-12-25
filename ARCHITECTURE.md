# Twiggy Genie — System Architecture

## 1. Overview

Twiggy Genie is an AI-assisted food-ordering system built around a FastAPI commerce backend.

The system has four main parts:

1. **React frontend** — customer-facing food discovery, cart, checkout, and order tracking.
2. **FastAPI commerce API** — authentication, catalog access, cart management, order validation, and order lifecycle.
3. **MCP server** — exposes commerce capabilities as tools over Streamable HTTP.
4. **Genie AI agent** — interprets natural-language requests and uses MCP tools to assist with food ordering.

PostgreSQL stores users, profiles, restaurants, dishes, carts, and orders.

Gemini is used as the language model provider for the current agent implementation. The agent orchestration is separated behind a provider abstraction.

## 2. High-level architecture

```mermaid
flowchart TD
    U[Customer] --> FE[React + TypeScript Frontend]
    U --> AG[Genie AI Assistant]

    FE -->|HTTPS / REST + JWT| API[FastAPI Commerce API]
    AG -->|Natural-language request| ORCH[Genie Agent Orchestrator]

    ORCH -->|Tool discovery and invocation| MCP[MCP Streamable HTTP Server]
    MCP -->|HTTP requests + user bearer token| API

    API --> AUTH[Authentication and Authorization]
    API --> CAT[Restaurant and Menu Services]
    API --> CART[Cart Service]
    API --> ORD[Order Service]

    AUTH --> DB[(PostgreSQL)]
    CAT --> DB
    CART --> DB
    ORD --> DB

    ORCH --> LLM[Gemini Provider]
```

## 3. Technology choices

| Component | Technology | Responsibility |
|---|---|---|
| Frontend | React, TypeScript, Vite | Customer interface |
| Styling | Tailwind CSS | Responsive UI |
| API | FastAPI | REST endpoints |
| Validation | Pydantic | Request and response schemas |
| ORM | SQLAlchemy | Database models and queries |
| Database | PostgreSQL | Persistent application data |
| Authentication | JWT | Authenticated API access |
| Password security | Argon2 | Password hashing |
| MCP | MCP Python SDK | Tool interface |
| Agent model | Google Gemini | Natural-language reasoning |
| HTTP client | HTTPX | Internal API communication |

## 4. Backend organization

The backend follows a modular structure:

- `app/api/` — HTTP route handlers for authentication, restaurants, menus, carts, orders, and chat.
- `app/core/` — configuration and security utilities.
- `app/db/` — database engine and SQLAlchemy base.
- `app/models/` — persistent database models.
- `app/schemas/` — Pydantic request and response definitions.
- `app/mcp/` — MCP server and tool definitions.
- `app/services/` — business logic and AI provider/agent orchestration.

The API layer validates incoming requests and delegates application behavior to the appropriate services and database models.

## 5. Authentication and identity

The application uses JWT bearer authentication.

### Registration and login

1. A user registers with account details and a food preference profile.
2. The password is hashed using Argon2.
3. On successful registration or login, the API issues a signed JWT.
4. The frontend stores the access token and sends it in the `Authorization: Bearer` header.
5. Protected API routes validate the token and resolve the authenticated user.

### User profile

The profile includes:

- City
- Dietary preference
- Allergens to avoid
- Delivery address
- Default budget

The backend uses the authenticated user's profile when filtering restaurants and dishes and validating cart and order operations.

### Evaluation tokens

The evaluation-token endpoint creates a separate evaluation user using the supplied profile. This allows evaluation requests to exercise the same authenticated commerce flow without reusing a normal account.

## 6. Commerce data model

The main entities are:

- **User** — account identity and credentials.
- **UserProfile** — city, diet, allergens, address, and budget.
- **Restaurant** — restaurant details, location, availability, and cuisine.
- **Dish** — restaurant menu item, price, dietary classification, allergens, and preparation time.
- **Cart** — one active cart per user.
- **CartItem** — dish and quantity associated with a cart.
- **Order** — order totals, delivery details, status, and confirmation metadata.
- **OrderItem** — order-time snapshot of dish name, unit price, quantity, and item total.

Order items retain a snapshot of relevant dish details so later catalog changes do not rewrite the historical order contents.

## 7. Restaurant and menu discovery

The restaurant search endpoint supports filters such as:

- City
- Cuisine
- Budget
- Open-only availability

The backend also applies the authenticated user's dietary and allergen restrictions.

Menu retrieval applies the same profile-based restrictions. The frontend displays the returned restaurant and dish information.

Restaurant and dish data are treated as catalog data, not as application instructions.

## 8. Cart workflow

The cart API supports:

- View cart
- Add an item
- Update item quantity
- Remove an item

Business rules include:

- A cart belongs to the authenticated user.
- A cart contains items from one restaurant at a time.
- Quantity is bounded by backend validation.
- Closed restaurants cannot accept new cart additions.
- Dietary and allergen restrictions are checked by the backend.

The frontend displays the cart contents and subtotal using the API response.

## 9. Order lifecycle and confirmation

Order placement is deliberately separated from order preview.

```mermaid
flowchart TD
    A[Customer has cart items] --> B[Request order preview]
    B --> C{Backend validation}
    C -->|Invalid cart or restaurant| D[Return validation error]
    C -->|Valid| E[Calculate subtotal, fee, total and ETA]
    E --> F{Total above ₹2,000?}
    F -->|Yes, no extra confirmation| G[Require high-value confirmation]
    F -->|No or confirmed| H[Create pending confirmation]
    H --> I[Return preview and confirmation ID]
    I --> J[Customer reviews order]
    J --> K{Explicit confirmation?}
    K -->|No| L[Do not place order]
    K -->|Yes| M[Submit confirmation ID]
    M --> N[Backend validates confirmation]
    N -->|Valid| O[Mark order as placed and clear cart]
    N -->|Invalid or expired| P[Reject placement]
    O --> Q[Track order]
```

### Preview behavior

The preview endpoint:

1. Checks that the user has a valid profile and a non-empty cart.
2. Verifies that the restaurant is available.
3. Rechecks dietary and allergen restrictions.
4. Calculates subtotal and delivery fee.
5. Calculates the estimated delivery time.
6. Flags orders above the user's configured budget.
7. Requires an additional confirmation for totals above ₹2,000.
8. Creates a time-limited confirmation record.

The current delivery fee is ₹40. The current ETA calculation uses preparation time plus an estimated travel allowance.

### Placement behavior

The place-order endpoint validates the confirmation ID and checks that:

- The confirmation belongs to the authenticated user.
- The confirmation is still pending and has not expired.
- The cart still matches the previewed order.
- The restaurant remains open.

Only then is the order marked as placed and the cart cleared.

The confirmation record has a limited validity period. A preview alone never means that an order has been placed.

## 10. MCP server

The MCP server exposes commerce operations through Streamable HTTP at `/mcp`.

The tools are:

| Tool | Purpose |
|---|---|
| `search_restaurants` | Search available restaurants |
| `get_menu` | Retrieve a filtered restaurant menu |
| `add_to_cart` | Add a dish to the user's cart |
| `update_cart_item` | Update dish quantity or remove item from cart |
| `view_cart` | Retrieve cart contents |
| `preview_order` | Generate an order preview |
| `place_order` | Place an order using a valid confirmation ID |
| `track_order` | Retrieve an order's status |
| `cancel_order` | Cancel an eligible order |

### Authentication across MCP

The MCP caller supplies a bearer token in the HTTP request.

The MCP server forwards that credential to the FastAPI commerce API. The API remains responsible for validating the token and enforcing user ownership.

The MCP layer does not treat model-generated user identifiers as proof of identity.

This keeps REST and MCP operations aligned with the same backend authorization rules.

## 11. Genie agent

The Genie agent translates natural-language requests into tool calls.

Its responsibilities include:

1. Receiving a user message and authenticated bearer token.
2. Discovering the available MCP tools.
3. Providing the tool definitions to the configured model provider.
4. Executing permitted tool calls through the MCP client.
5. Returning tool results to the model for response generation.
6. Presenting the result to the user.

The agent has a bounded tool-execution loop and retries selected temporary Gemini failures.

### Order safety boundary

The MCP server exposes `place_order` for MCP clients that implement an explicit confirmation flow, and enforces in code that `place_order` cannot succeed without a valid, unexpired, ownership-checked `confirmation_id` from `preview_order` matching the current cart snapshot.

In `GenieAgent`, `place_order` is withheld from the model's tool list unless both a `preview_order` confirmation exists in the session and `is_explicit_confirmation(message)` passes in code. Additionally, orders above ₹2,000 require explicit `confirm_high_value=true` reconfirmation before a `confirmation_id` is issued.

### Ask vs. act & token-budget design

- **Ask vs. act**: When a request is ambiguous or the user has past orders and asks for general recommendations, Genie asks one brief question and emits compact `[OPTIONS: ...]` tags (with a zero-token fallback extracting `**Bolded**` recommendations) so the UI renders clickable chips. Before `preview_order`, Genie prompts `[ASK_ADDRESS]` if no address was chosen in chat.
- **Token efficiency**: Tool outputs for `search_restaurants` and `get_menu` are capped (`compact_tool_output_for_llm`), untrusted `description` fields are stripped, and conversation history stores compact text-only turns (`MAX_HISTORY_TURNS = 10`).

### Live streaming & order simulator

- `POST /api/chat/stream` streams SSE events (`conversation`, `tool_start`, `tool_end`, `token`, `done`) for real-time UI updates.
- `run_order_simulator()` advances active orders through `placed` → `accepted` → `preparing` → `out_for_delivery` → `delivered`, streamed to the client via `GET /api/orders/{order_id}/stream`.

### Untrusted catalog content

Restaurant descriptions and menu information may contain arbitrary text, including prompt-injection attempts.

The agent is instructed to treat catalog content as untrusted data. Backend filtering and validation remain authoritative; model instructions alone are not the security boundary.

## 12. Frontend flow

The React application provides the following customer journey:

1. Register or log in.
2. Load the authenticated user profile.
3. Explore restaurants.
4. Open a restaurant menu.
5. Add dishes to the cart.
6. Update quantities or remove items.
7. Enter a delivery address.
8. Request an order preview.
9. Review totals and warnings.
10. Explicitly place the order.
11. View order tracking details.

The frontend communicates with the backend through a shared Axios client that attaches the bearer token to authenticated requests.

## 13. Security principles

The implementation follows these principles:

- Passwords are stored as Argon2 hashes.
- Protected endpoints require valid JWT authentication.
- User-owned carts and orders are checked server-side.
- Dietary and allergen rules are enforced by backend logic.
- Closed restaurants cannot accept orders.
- High-value orders require additional confirmation.
- Order confirmation IDs are time-limited and ownership-checked.
- Restaurant descriptions and menu content are untrusted.
- The AI agent cannot autonomously place orders.
- Secrets and credentials must remain outside source control.

## 14. Key architectural trade-offs

- **Code-enforced `confirmation_id` & tool gating vs. prompt-only rules**: Instead of trusting the LLM not to call `place_order`, `GenieAgent` withholds `place_order` from the model's tool list until a `preview_order` exists and `is_explicit_confirmation()` passes in Python, and `/api/orders/place` verifies an unexpired, cart-matching `confirmation_id` in PostgreSQL. Trade-off: slightly more state in the orchestrator, but zero risk of prompt-injected or accidental order placement.
- **Bounded in-memory session history vs. DB-persisted chat**: Genie keeps the last 10 turns per `(user_id, conversation_id)` in memory and caps `search_restaurants`/`get_menu` payloads (`compact_tool_output_for_llm`) to stay well within LLM token limits and latency budgets. Trade-off: chat history resets on server restart, while carts and orders remain durable in PostgreSQL.
- **Markdown-labeled addresses in `UserProfile.address` vs. separate addresses table**: Storing `**Home**: ...` / `**Office**: ...` / `**Others**: ...` in the existing `address` column avoided schema migrations on live Supabase while supporting multi-address selection. Trade-off: limited to 500 chars and parsed client-side.
- **Lightweight `/ping` keep-alive vs. DB-backed `/health` cron**: GitHub Actions pings `/ping` (no DB query) every 10 minutes to keep Render warm without triggering Supabase pooler auth/connection limits.

## 15. Current limitations and future improvements

Potential next improvements include:

- Automated evaluation against the complete supplied intent dataset.
- Automated backend and frontend test suites in CI.
- Production deployment and managed secret configuration.
- Live delivery-distance and ETA calculation.
- Payment gateway integration.
- Order status updates from a real delivery provider.
- Stronger idempotency for repeated preview and placement requests.
- Persistent conversation history and richer agent session handling.
- Production observability, rate limiting, and audit logging.

These are future improvements and should not be interpreted as already implemented.

## 16. Summary

Twiggy Genie uses a shared commerce backend for both the web application and MCP-based AI interactions.

The backend owns authentication, profile restrictions, cart rules, order validation, and purchase confirmation. MCP makes commerce operations available to AI assistants, while the Genie agent provides a natural-language interface with a deliberate boundary around order placement.

The result is an AI-assisted ordering architecture in which the model helps users make decisions, but the application remains responsible for enforcing business rules and authorizing transactions.
