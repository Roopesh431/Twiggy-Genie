
import asyncio

from app.services.ai import GeminiProvider


async def main():
    provider = GeminiProvider()

    response = await provider.generate(
        system_instruction=(
            "You are Genie, a friendly food-ordering assistant."
        ),
        prompt="Introduce yourself in one short sentence.",
    )

    print("Gemini response:")
    print(response)


if __name__ == "__main__":
    asyncio.run(main())
