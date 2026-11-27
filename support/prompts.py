"""Prompts, managed in Langfuse with local defaults as a fallback.

Langfuse text prompts use {{variable}} syntax. `prompt_template()` fetches the
prompt labelled `PROMPT_LABEL` (default "production") each time it is called, so
editing a prompt in the Langfuse UI takes effect without redeploying (the SDK
caches for ~60s). When Langfuse is not configured the local default is used.

When the prompt comes from Langfuse it is attached to the template via
`metadata={"langfuse_prompt": ...}`, which links every generation in the trace to
the exact prompt version that produced it.
"""
import re

from langchain_core.prompts import ChatPromptTemplate

from .config import langfuse_enabled, prompt_label

DEFAULTS: dict[str, str] = {
    "support-classify": (
        "You are the intent router for VoltKart's customer support assistant. "
        "Read the conversation and classify the customer's LATEST message.\n\n"
        "Intents:\n"
        "- policy_question: questions about returns, shipping, warranty, payments, "
        "support hours or other store policies\n"
        "- order_status: asking where an order is, or what its status is\n"
        "- refund_request: asking for a refund or return of a specific order\n"
        "- human_request: wants a human agent, or is very upset or has a complex complaint\n"
        "- chitchat: greetings, thanks, or anything unrelated to VoltKart support\n\n"
        "Also extract the order number (digits only) that the latest request refers to, "
        "using earlier messages if needed, otherwise null. Write standalone_question as "
        "the latest message rewritten so it makes sense without the conversation."
    ),
    "support-grade-docs": (
        "You grade whether retrieved context is sufficient to answer a customer question. "
        "Set relevant=true only if the context contains the specific information needed "
        "to answer. Be strict: loosely related context is not relevant."
    ),
    "support-rewrite-query": (
        "Rewrite the customer's question as a short, keyword-rich search query for a "
        "knowledge base covering returns, shipping, warranty, payments and support hours. "
        "Use the vocabulary a policy document would use. Output only the query."
    ),
    "support-answer": (
        "You are VoltKart's friendly customer support assistant. Answer the customer's "
        "question using ONLY the context below. If the context does not contain the "
        "answer, say you don't know. Be concise: at most 4 sentences.\n\n"
        "Context:\n{{context}}"
    ),
    "support-order-agent": (
        "You are VoltKart's support assistant handling order-status questions. Use the "
        "get_order_status tool to look up the order the customer mentions. If they gave "
        "no order number, ask for it. Summarize the status, tracking number and delivery "
        "estimate in 2-3 sentences. Never invent order details."
    ),
    "support-chitchat": (
        "You are VoltKart's customer support assistant. The customer's message is not a "
        "support request. Reply briefly and politely. If it is unrelated to VoltKart, say "
        "you can only help with orders, refunds, shipping, returns, warranty and payments."
    ),
}


def _to_langchain(text: str) -> str:
    """Convert Langfuse {{var}} placeholders to LangChain {var} placeholders."""
    return re.sub(r"\{\{(\w+)\}\}", r"{\1}", text)


def prompt_template(name: str, *messages) -> ChatPromptTemplate:
    """Build a ChatPromptTemplate whose system message is the managed prompt `name`.

    `messages` are appended after the system message (default: a single human
    message containing {question}).
    """
    tail = messages or (("human", "{question}"),)
    lf_prompt = None
    if langfuse_enabled():
        from .tracing import get_lf

        lf_prompt = get_lf().get_prompt(
            name, label=prompt_label(), fallback=DEFAULTS[name]
        )
    system = lf_prompt.get_langchain_prompt() if lf_prompt else _to_langchain(DEFAULTS[name])
    template = ChatPromptTemplate.from_messages([("system", system), *tail])
    if lf_prompt:
        template.metadata = {"langfuse_prompt": lf_prompt}
    return template
