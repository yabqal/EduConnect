"""
config.py — Centralised configuration using dataclasses.
All settings loaded from environment once at startup.
"""
import os
from dataclasses import dataclass
from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class DatabaseConfig:
    host:     str = os.getenv("DB_HOST", "localhost")
    port:     int = int(os.getenv("DB_PORT", "5432"))
    name:     str = os.getenv("DB_NAME", "educonnect")
    user:     str = os.getenv("DB_USER", "postgres")
    password: str = os.getenv("DB_PASSWORD", "")

    @property
    def url(self) -> str:
        return (
            f"postgresql+psycopg2://{self.user}:{self.password}"
            f"@{self.host}:{self.port}/{self.name}"
        )


@dataclass(frozen=True)
class RecommenderConfig:
    default_top_n:       int   = int(os.getenv("REC_TOP_N", "5"))
    default_alpha:       float = float(os.getenv("REC_ALPHA", "0.6"))
    tfidf_max_features:  int   = int(os.getenv("REC_TFIDF_FEATURES", "5000"))
    cache_ttl_seconds:   int   = int(os.getenv("REC_CACHE_TTL", "300"))  # 5 min


@dataclass(frozen=True)
class AppConfig:
    port:  int = int(os.getenv("FLASK_PORT", "8000"))
    debug: bool = os.getenv("FLASK_DEBUG", "false").lower() == "true"
    db:    DatabaseConfig = DatabaseConfig()
    rec:   RecommenderConfig = RecommenderConfig()


settings = AppConfig()
