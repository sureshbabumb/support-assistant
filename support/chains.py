"""LangChain building blocks (LCEL). Each builder is called per use so managed
prompts are re-fetched from Langfuse and edits go live without a redeploy."""
from typing import Literal, Optional

from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import MessagesPlaceholder
from pydantic import BaseModel, Field

from .llm import get_llm
from .prompts import prompt_template
from .tools import get_order_status

Intent = Literal["policy_question", "order_status", "refund_request", "human_request", "chitchat"]


class IntentResult(BaseModel):
    """Structured output of the router."""
    intent: Intent
    order_id: Optional[str] = Field(None, description="Order number digits, if one is relevant")
    standalone_question: str = Field(description="Latest message rewritten to stand alone")


class GradeResult(BaseModel):
    relevant: bool = Field(description="True only if the context answers the question")


def classify_chain():
    return (prompt_template("support-classify", ("human", "Conversation:\n{transcript}"))
            | get_llm().with_structured_output(IntentResult)
            ).with_config(run_name="classify_intent")


def grade_chain():
    return (prompt_template("support-grade-docs", ("human", "Question: {question}\n\nContext:\n{context}"))
            | get_llm().with_structured_output(GradeResult)
            ).with_config(run_name="grade_documents")


def rewrite_chain():
    return (prompt_template("support-rewrite-query", ("human", "Original question: {question}\nPrevious query: {query}"))
            | get_llm() | StrOutputParser()
            ).with_config(run_name="rewrite_query")


def answer_chain():
    return (prompt_template("support-answer")
            | get_llm() | StrOutputParser()
            ).with_config(run_name="generate_answer")


def chitchat_chain():
    return (prompt_template("support-chitchat") | get_llm() | StrOutputParser()
            ).with_config(run_name="chitchat")


def order_agent_chain():
    return (prompt_template("support-order-agent", MessagesPlaceholder("messages"))
            | get_llm().bind_tools([get_order_status])
            ).with_config(run_name="order_agent")
