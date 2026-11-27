"""Langfuse wiring: client, callback handler, run config, scores."""
import os
import ssl
from contextlib import contextmanager
from functools import lru_cache
from typing import Optional

from .config import langfuse_enabled


@contextmanager
def _skip_ca_loading():
    """Make ssl.create_default_context cheap while the Langfuse client is constructed."""
    original = ssl.create_default_context

    def no_ca(*args, **kwargs):
        ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
        return ctx

    ssl.create_default_context = no_ca
    try:
        yield
    finally:
        ssl.create_default_context = original


@lru_cache(maxsize=1)
def get_lf():
    """The shared Langfuse client (registered as the SDK singleton).

    Why not just `get_client()`: the SDK builds its HTTP clients (sync and async), and each
    one makes Python load the CA bundle, ~6 s per client on some Windows machines. For a
    plain http:// Langfuse (local Docker) TLS is irrelevant, so CA loading is skipped while
    the clients are constructed. https:// URLs (e.g. Langfuse Cloud) use the SDK default,
    with full certificate verification.
    """
    from langfuse import Langfuse, get_client

    base = os.getenv("LANGFUSE_BASE_URL") or os.getenv("LANGFUSE_HOST") or ""
    if base.startswith("http://"):
        with _skip_ca_loading():
            Langfuse()
    else:
        Langfuse()
    return get_client()


def build_config(thread_id: str, session_id: Optional[str] = None, user_id: str = "demo-user",
                 tags: Optional[list[str]] = None):
    """RunnableConfig for a graph run, plus the Langfuse handler (or None).

    * thread_id: LangGraph checkpoint thread (conversation state)
    * langfuse_session_id: groups all traces of one conversation in Langfuse
    * langfuse_user_id / langfuse_tags: filtering and per-user analytics
    """
    config = {
        "configurable": {"thread_id": thread_id},
        "metadata": {
            "langfuse_session_id": session_id or thread_id,
            "langfuse_user_id": user_id,
            "langfuse_tags": tags or ["support-assistant"],
        },
    }
    handler = None
    if langfuse_enabled():
        from langfuse.langchain import CallbackHandler

        get_lf()
        handler = CallbackHandler()
        config["callbacks"] = [handler]
    return config, handler


def score_trace(trace_id: Optional[str], name: str, value: float, comment: str = "") -> bool:
    """Attach a score (user feedback, eval result, ...) to a trace."""
    if not (langfuse_enabled() and trace_id):
        return False
    get_lf().create_score(trace_id=trace_id, name=name, value=value,
                          data_type="NUMERIC", comment=comment or None)
    return True


def trace_url(trace_id: Optional[str]) -> Optional[str]:
    if not (langfuse_enabled() and trace_id):
        return None
    return get_lf().get_trace_url(trace_id=trace_id)


def flush() -> None:
    if langfuse_enabled():
        get_lf().flush()
