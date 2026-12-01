from typing import Literal

from pydantic import Field, SecretStr
from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str
    JWT_SECRET_KEY: SecretStr | None = Field(default=None, min_length=32)
    COOKIE_SECURE: bool = True
    COOKIE_SAMESITE: Literal["lax", "strict", "none"] = "lax"
    CORS_ORIGINS: str = (
        "http://localhost:5173,http://127.0.0.1:5173,"
        "https://oceanos-9a0knrvhe-sidd2465.vercel.app"
    )

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore",
        env_ignore_empty=True,
    )

    @model_validator(mode="after")
    def validate_cookie_configuration(self) -> "Settings":
        if self.COOKIE_SAMESITE == "none" and not self.COOKIE_SECURE:
            raise ValueError("COOKIE_SECURE must be true when COOKIE_SAMESITE is none.")
        return self

    def require_jwt_secret(self) -> str:
        if self.JWT_SECRET_KEY is None:
            raise ValueError("JWT_SECRET_KEY must be set to a random value of at least 32 characters.")
        return self.JWT_SECRET_KEY.get_secret_value()


settings = Settings()


def get_cors_origins() -> list[str]:
    return [origin.strip() for origin in settings.CORS_ORIGINS.split(",") if origin.strip()]


def get_jwt_secret_key() -> str:
    return settings.require_jwt_secret()