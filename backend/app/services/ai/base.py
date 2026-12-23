
from abc import ABC, abstractmethod


class AIProvider(ABC):
    """Common interface for all supported AI providers."""

    @abstractmethod
    async def generate(
        self,
        system_instruction: str,
        prompt: str,
    ) -> str:
        """Generate a response using the configured AI provider."""
        raise NotImplementedError
