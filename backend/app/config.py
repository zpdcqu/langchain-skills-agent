"""
Configuration Management

Centralized configuration for the FastAPI backend.
"""

import os
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv

# Load environment variables
load_dotenv(override=True)


class Settings:
    """Application settings"""

    # API Settings
    api_host: str = os.getenv("API_HOST", "0.0.0.0")
    api_port: int = int(os.getenv("API_PORT", "8000"))
    api_reload: bool = os.getenv("API_RELOAD", "true").lower() in ("true", "1", "yes")

    # CORS Settings
    cors_origins: list[str] = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173"
    ).split(",")

    # Anthropic API Settings
    anthropic_api_key: Optional[str] = os.getenv("ANTHROPIC_API_KEY") or os.getenv("ANTHROPIC_AUTH_TOKEN")
    anthropic_base_url: Optional[str] = os.getenv("ANTHROPIC_BASE_URL")

    # Agent Default Settings
    default_model: str = os.getenv("CLAUDE_MODEL", "claude-sonnet-4-5-20250929")
    default_max_tokens: int = int(os.getenv("MAX_TOKENS", "16000"))
    default_thinking_budget: int = int(os.getenv("THINKING_BUDGET", "10000"))
    default_enable_thinking: bool = True

    # Project Settings
    project_root: Path = Path(__file__).parent.parent.parent
    backend_root: Path = Path(__file__).parent.parent

    # Skills Settings
    skills_paths: list[Path] = [
        project_root / ".claude" / "skills",
        Path.home() / ".claude" / "skills",
    ]

    def __init__(self):
        """Initialize settings"""
        # Convert to absolute paths
        self.skills_paths = [
            p.expanduser().resolve() if "~" in str(p) else p.resolve()
            for p in self.skills_paths
        ]

    @property
    def working_directory(self) -> Path:
        """Default working directory for agent operations"""
        return self.project_root

    def check_api_credentials(self) -> bool:
        """Check if API credentials are configured"""
        return self.anthropic_api_key is not None


# Global settings instance
settings = Settings()
