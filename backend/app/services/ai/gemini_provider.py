
from google import genai
from google.genai import types

from app.core.config import settings
from app.services.ai.base import AIProvider


class GeminiProvider(AIProvider):
    """Gemini implementation of the AI provider interface."""

    def __init__(self):
        self._client = None
        self.model = settings.gemini_model

    @property
    def client(self):
        if self._client is None:
            if not settings.gemini_api_key:
                raise ValueError("GEMINI_API_KEY is not configured.")
            self._client = genai.Client(api_key=settings.gemini_api_key)
        return self._client

    async def generate(
        self,
        system_instruction: str,
        prompt: str,
    ) -> str:
        response = await self.client.aio.models.generate_content(
            model=self.model,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=0.2,
            ),
        )

        if not response.text:
            raise RuntimeError("Gemini returned an empty response.")

        return response.text
