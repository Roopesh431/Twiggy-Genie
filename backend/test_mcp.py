
import asyncio
import getpass
import json

import httpx2
from mcp import Client


class BearerAuth(httpx2.Auth):
    def __init__(self, token):
        self.token = token

    def auth_flow(self, request):
        request.headers["Authorization"] = f"Bearer {self.token}"
        yield request


def parse_result(result):
    """Convert MCP text response into a Python dictionary."""
    if not result.content:
        return {}

    for item in result.content:
        if hasattr(item, "text"):
            try:
                return json.loads(item.text)
            except json.JSONDecodeError:
                pass

    return {}


async def main():
    token = getpass.getpass("Enter evaluation bearer token: ").strip()

    if not token:
        print("No token provided.")
        return

    async with Client(
        "http://127.0.0.1:8000/mcp",
        auth=BearerAuth(token),
    ) as client:

        print("\nConnected to Twiggy Genie MCP!")

        # 1. LIST AVAILABLE TOOLS
        tools_result = await client.list_tools()

        print("\n--- AVAILABLE MCP TOOLS ---")
        for tool in tools_result.tools:
            print("-", tool.name)

        # 2. SEARCH RESTAURANTS
        print("\n--- RESTAURANT SEARCH TEST ---")

        search_result = await client.call_tool(
            "search_restaurants",
            {"city": "Bengaluru"},
        )

        print(search_result)

        # 3. CHECK EXISTING CART
        print("\n--- VIEW CART TEST ---")

        cart_result = await client.call_tool(
            "view_cart",
            {},
        )

        print(cart_result)

        cart_data = parse_result(cart_result)

        # Add food only when the cart is empty.
        # This prevents quantities increasing on every test run.
        if cart_data.get("ok"):
            cart = cart_data.get("data", {})

            if not cart.get("items"):
                print("\n--- ADD TO CART TEST ---")

                add_result = await client.call_tool(
                    "add_to_cart",
                    {
                        "dish_id": "D0005",
                        "quantity": 1,
                    },
                )

                print(add_result)
        else:
            print("Could not read cart. Stopping order test.")
            return

        # 4. PREVIEW ORDER
        print("\n--- PREVIEW ORDER TEST ---")

        preview_result = await client.call_tool(
            "preview_order",
            {
                "delivery_address": (
                    "Flat 2B, Example Apartments, "
                    "Bengaluru, Karnataka"
                ),
                "confirm_high_value": False,
            },
        )

        print(preview_result)

        preview_data = parse_result(preview_result)

        if not preview_data.get("ok"):
            print("\nPreview failed. Order cannot be placed.")
            return

        order_data = preview_data.get("data", {})

        confirmation_id = order_data.get("confirmation_id")

        if not confirmation_id:
            print("\nNo confirmation ID returned.")
            return

        if order_data.get("requires_reconfirmation"):
            print(
                "\nThis order requires additional confirmation. "
                "Not placing it automatically."
            )
            return

        # 5. PLACE ORDER
        print("\n--- PLACE ORDER TEST ---")

        order_id = order_data.get("order_id")

        print("Order ID:", order_id)
        print("Total: ₹", order_data.get("total"))
        print("Confirmation ID received successfully.")

        place_result = await client.call_tool(
            "place_order",
            {
                "confirmation_id": confirmation_id,
            },
        )

        print(place_result)

        place_data = parse_result(place_result)

        if not place_data.get("ok"):
            print("\nOrder placement failed.")
            print(place_data)
            return

        print("\nSUCCESS! Order placed through MCP.")
        print("Order details:", place_data.get("data"))

        # 6. TRACK ORDER
        print("\n--- TRACK ORDER TEST ---")

        track_result = await client.call_tool(
            "track_order",
            {
                "order_id": order_id,
            },
        )

        print(track_result)
        track_data = parse_result(track_result)

        if track_data.get("ok") and track_data.get("data", {}).get("status") == "placed":
            print("\n8. Testing cancel_order...")
            cancel_result = await client.call_tool(
            "cancel_order",
            {"order_id": order_id},
            )
            print(json.dumps(parse_result(cancel_result), indent=2))
        else:
            print("Skipping cancellation: order is not in placed status.")
if __name__ == "__main__":
    asyncio.run(main())
