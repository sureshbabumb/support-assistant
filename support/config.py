"""Central configuration. Loads .env before anything imports Langfuse."""
import os
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")

DATA_DIR = ROOT / "data"
POLICY_DIR = DATA_DIR / "policies"

LITELLM_API_KEY = os.getenv("LITELLM_API_KEY", "")
LITELLM_BASE_URL = os.getenv("LITELLM_BASE_URL", "https://wmps-litellm.onwavemaker.com")
LITELLM_MODEL = os.getenv("LITELLM_MODEL", "litellm_proxy/gemini/gemini-3.5-flash")
MAX_REWRITES = 2  # corrective-RAG loop limit before escalating


def prompt_label() -> str:
    """Langfuse prompt label to fetch. Read lazily so scripts can override it."""
    return os.getenv("PROMPT_LABEL", "production")


def langfuse_enabled() -> bool:
    return bool(os.getenv("LANGFUSE_PUBLIC_KEY") and os.getenv("LANGFUSE_SECRET_KEY"))
