
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_env: str = "development"

    database_url: str = (
        "postgresql+psycopg://postgres:postgres@localhost:5432/twiggy_genie"
    )

    jwt_secret: str = "CHANGE_THIS_DEVELOPMENT_SECRET"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440

    # Gemini AI configuration
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"

    # Comma-separated CORS origins or "*"
    allowed_origins: str = "*"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
