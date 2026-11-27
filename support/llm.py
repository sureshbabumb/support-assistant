"""Chat model served through a LiteLLM proxy (OpenAI-compatible API)."""
from functools import lru_cache

from langchain_openai import ChatOpenAI

from . import config

_SDK_PREFIX = "litellm_proxy/"


def _proxy_model_name(name: str) -> str:
    """`litellm_proxy/<model>` is the LiteLLM *SDK* routing prefix. When talking to the
    proxy over its OpenAI-compatible API directly, the model is just `<model>`."""
    return name[len(_SDK_PREFIX):] if name.startswith(_SDK_PREFIX) else name


@lru_cache(maxsize=1)
def get_llm() -> ChatOpenAI:
    if not config.LITELLM_API_KEY:
        raise RuntimeError("LITELLM_API_KEY is not set. Add it to .env.")
    return ChatOpenAI(
        model=_proxy_model_name(config.LITELLM_MODEL),
        base_url=config.LITELLM_BASE_URL.rstrip("/"),
        api_key=config.LITELLM_API_KEY,
        temperature=0,
        max_tokens=1024,
    )
