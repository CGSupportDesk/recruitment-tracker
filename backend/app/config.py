from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Empty optional environment variables should not override explicit values
    # in tests or deployment-specific settings. Required values still fail
    # validation, and optional AI keys remain fail-closed when truly absent.
    model_config = SettingsConfigDict(env_file='.env', env_ignore_empty=True, populate_by_name=True, extra='ignore')

    database_url: str = Field(alias='DATABASE_URL')
    redis_url: str = Field(default='redis://localhost:6379/0', alias='REDIS_URL')
    jwt_secret: str = Field(min_length=32, alias='JWT_SECRET')
    jwt_expiry_minutes: int = Field(default=480, ge=5, le=1440, alias='JWT_EXPIRY_MINUTES')
    resume_storage_root: str = Field(default='/var/lib/truhyre/resumes', alias='RESUME_STORAGE_ROOT')
    # The archive importer contains resumes up to 11.2 MiB. Keep a bounded
    # upload limit while allowing those legitimate files through.
    max_resume_bytes: int = Field(default=15 * 1024 * 1024, alias='MAX_RESUME_BYTES')
    max_bulk_resume_count: int = Field(default=25, ge=1, le=100, alias='MAX_BULK_RESUME_COUNT')
    # Keep the approved hosted surfaces safe by default if an operator forgets
    # to copy the optional environment override. Local development can still
    # provide an explicit FRONTEND_ORIGINS value when needed.
    frontend_origins: str = Field(
        default='https://truhyre.theclosinggap.net,https://careers.theclosinggap.net',
        alias='FRONTEND_ORIGINS',
    )
    api_public_url: str = Field(default='', alias='API_PUBLIC_URL')
    public_career_rate_limit: int = Field(default=10, alias='PUBLIC_CAREER_RATE_LIMIT')
    public_career_rate_window_seconds: int = Field(default=300, alias='PUBLIC_CAREER_RATE_WINDOW_SECONDS')
    staff_login_rate_limit: int = Field(default=10, alias='STAFF_LOGIN_RATE_LIMIT')
    staff_login_rate_window_seconds: int = Field(default=300, alias='STAFF_LOGIN_RATE_WINDOW_SECONDS')
    internal_chat_rate_limit: int = Field(default=120, alias='INTERNAL_CHAT_RATE_LIMIT')
    internal_chat_rate_window_seconds: int = Field(default=60, alias='INTERNAL_CHAT_RATE_WINDOW_SECONDS')
    # Cost 10 remains a strong bcrypt work factor while avoiding multi-second
    # logins on the 1 GB Always Free VM. Existing stronger hashes are lowered
    # only after a successful login through the adaptive rehash path.
    bcrypt_rounds: int = Field(default=10, ge=10, le=14, alias='BCRYPT_ROUNDS')
    candidate_retention_days: int = Field(default=730, ge=1, alias='CANDIDATE_RETENTION_DAYS')
    readiness_timeout_seconds: float = Field(default=5.0, gt=0, le=30, alias='READINESS_TIMEOUT_SECONDS')
    require_resume_storage_ready: bool = Field(default=False, alias='REQUIRE_RESUME_STORAGE_READY')
    min_resume_free_bytes: int = Field(default=0, ge=0, alias='MIN_RESUME_FREE_BYTES')
    # The product requires a private resume volume of at least 50 GiB. Keep
    # this default aligned with the deployment helpers so a direct backend
    # startup cannot silently bypass the production storage requirement.
    min_resume_total_bytes: int = Field(default=50 * 1024 * 1024 * 1024, ge=0, alias='MIN_RESUME_TOTAL_BYTES')
    groq_api_key_1: str = Field(default='', alias='GROQ_API_KEY_1')
    groq_api_key_2: str = Field(default='', alias='GROQ_API_KEY_2')
    groq_model: str = Field(default='openai/gpt-oss-20b', alias='GROQ_MODEL')

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.frontend_origins.split(',') if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
