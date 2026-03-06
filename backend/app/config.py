from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    db_host: str = "localhost"
    db_port: int = 5432
    db_name: str = "catasto_storico"
    db_user: str = "postgres"
    db_password: str = ""
    db_schema: str = "public"

    jwt_secret: str = "cambia-questa-stringa-in-produzione"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 480  # 8 ore

    cors_origins: List[str] = ["http://localhost:5173"]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
