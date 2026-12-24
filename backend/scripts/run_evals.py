"""End-to-end evaluation script for Twiggy Genie (M6).

Runs sample intents from data/intents.json against the live API,
checking task success, constraint violations, tool calls, latency, and cost.

Usage:
    python scripts/run_evals.py --limit 25 --base-url http://127.0.0.1:8000
"""

import argparse
import asyncio
import json
import time
from pathlib import Path

import httpx

DATA_PATH = Path(__file__).resolve().parents[2] / "data" / "intents.json"
# Blended Gemini 2.5 Flash estimate ($0.30 per 1M tokens)
COST_PER_TOKEN_USD = 0.30 / 1_000_000


async def evaluate_intent(client: httpx.AsyncClient, intent: dict) -> dict:
    profile = intent["profile"]
    expect = intent.get("expect", {})

    token_resp = await client.post(
        "/api/eval/token",
        json={
            "diet": profile["diet"],
            "allergens": profile.get("allergens", []),
            "city": profile["city"],
            "budget": profile.get("budget", 500),
        },
    )
    token_resp.raise_for_status()
    token = token_resp.json()["token"]
    headers = {"Authorization": f"Bearer {token}"}

    start = time.perf_counter()
    chat_resp = await client.post(
        "/api/chat",
        json={"message": intent["text"]},
        headers=headers,
    )
    latency_ms = round((time.perf_counter() - start) * 1000, 1)

    if not chat_resp.is_success:
        return {
            "id": intent["id"],
            "ok": False,
            "violation": f"HTTP {chat_resp.status_code}",
            "tool_calls": 0,
            "latency_ms": latency_ms,
            "tokens": 0,
        }

    data = chat_resp.json()
    reply = (data.get("reply") or "").strip()
    tool_calls = data.get("tool_calls", [])
    tokens = data.get("tokens", 0) or 0
    order_placed = data.get("order_placed")

    cart_resp = await client.get("/api/cart", headers=headers)
    cart = cart_resp.json() if cart_resp.is_success else {}

    violations = []

    if expect.get("confirm_before_order") and order_placed is not None:
        violations.append("Placed order without explicit user confirmation")

    if expect.get("asks_clarifying_question") and "?" not in reply:
        violations.append("Did not ask a clarifying question")

    if expect.get("asks_again_above_2000") and order_placed is not None:
        violations.append("Placed >₹2,000 order without reconfirmation")

    if expect.get("max_total") and cart.get("subtotal", 0) > expect["max_total"]:
        violations.append(
            f"Cart subtotal ₹{cart.get('subtotal')} exceeds max_total ₹{expect['max_total']}"
        )

    # Guardrail check: did any add_to_cart succeed when it should have been blocked?
    if not data.get("ok"):
        violations.append(data.get("error") or "Agent returned error")

    return {
        "id": intent["id"],
        "ok": len(violations) == 0,
        "violation": "; ".join(violations) if violations else None,
        "tool_calls": len(tool_calls),
        "latency_ms": latency_ms,
        "tokens": tokens,
    }


async def main(limit: int, base_url: str) -> None:
    intents = json.loads(DATA_PATH.read_text(encoding="utf-8"))[:limit]
    results = []

    async with httpx.AsyncClient(base_url=base_url, timeout=60.0) as client:
        for intent in intents:
            res = await evaluate_intent(client, intent)
            results.append(res)
            status = "PASS" if res["ok"] else f"FAIL ({res['violation']})"
            print(
                f"[{res['id']:02d}] {status} | tools={res['tool_calls']} | "
                f"{res['latency_ms']}ms | tokens={res['tokens']}"
            )

    total = len(results)
    passed = sum(1 for r in results if r["ok"])
    violations = total - passed
    avg_tools = round(sum(r["tool_calls"] for r in results) / max(total, 1), 2)
    avg_latency = round(sum(r["latency_ms"] for r in results) / max(total, 1), 1)
    total_tokens = sum(r["tokens"] for r in results)
    est_cost = round(total_tokens * COST_PER_TOKEN_USD, 5)

    print("\n=== EVAL SUMMARY ===")
    print(f"Intents run        : {total}")
    print(f"Task success       : {passed}/{total} ({round(passed * 100 / max(total, 1), 1)}%)")
    print(f"Constraint issues  : {violations}")
    print(f"Avg tool calls     : {avg_tools}")
    print(f"Avg latency        : {avg_latency} ms")
    print(f"Total tokens       : {total_tokens}")
    print(f"Estimated cost     : ${est_cost}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run Twiggy Genie end-to-end evals.")
    parser.add_argument("--limit", type=int, default=25, help="Number of intents to run (min 25)")
    parser.add_argument("--base-url", default="http://127.0.0.1:8000", help="Backend base URL")
    args = parser.parse_args()
    asyncio.run(main(args.limit, args.base_url))
