from pydantic_settings import BaseSettings
from typing import Optional
import os
from pathlib import Path


class Settings(BaseSettings):
    """Application settings and configuration"""
    
    # Auth0 Configuration
    auth0_domain: str
    auth0_api_audience: str
    auth0_client_id: str
    auth0_client_secret: str
    
    # Gemini Configuration
    gemini_api_key: str
    gemini_model: str = "gemini-2.5-flash"
    
    # Application Configuration
    app_name: str = "KobERP AI Backend"
    app_version: str = "1.0.0"
    debug: bool = False
    
    # Database Configuration
    database_url: str
    database_username: str
    database_password: str
    database_pool_size: int = 5
    database_max_overflow: int = 10

    # MinIO Configuration
    minio_url: str = "http://host.docker.internal:9000"
    minio_public_url: str = "http://localhost:9000"
    minio_access_key: str = "minioadmin"
    minio_secret_key: str = "minioadmin"
    minio_bucket_name: str = "cv-bucket"
    cv_pool_prefix: str = "cv-pool"

    class Config:
        # Look for .env in parent directory (backend folder)
        env_file = str(Path(__file__).parent.parent / ".env")
        case_sensitive = False


settings = Settings()
