"""The LangGraph support workflow.

    START -> classify --+-- policy_question -> retrieve -> grade --+-- relevant ----> generate -> END
                        |                         ^                +-- not relevant -> rewrite --^
                        |                                          +-- out of retries -> escalate
                        +-- order_status ---> order_agent <-> order_tools -> END
                        +-- refund_request -> refund_check -+-- ineligible -> END
                        |                                   +-- eligible -> refund_approval (interrupt)
                        |                                                       -> refund_finalize -> END
                        +-- human_request --> escalate -> END
                        +-- chitchat -------> chitchat -> END

Run `python -m support.graph` to print the Mermaid diagram.
"""
import uuid
from typing import Annotated, Optional, TypedDict

from langchain_core.messages import AIMessage, AnyMessage, HumanMessage
from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import END, START, StateGraph
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode, tools_condition
from langgraph.types import interrupt

from .chains import (answer_chain, chitchat_chain, classify_chain, grade_chain,
                     order_agent_chain, rewrite_chain)
from .config import MAX_REWRITES
from .kb import format_context, get_retriever
from .tools import check_refund_eligibility, get_order_status, issue_refund


class SupportState(TypedDict, total=False):
    messages: Annotated[list[AnyMessage], add_messages]
    question: str
    intent: str
    order_id: Optional[str]
    query: str
    documents: list
    relevant: bool
    rewrites: int
    refund: dict
    approval: dict


# ---------- helpers ----------

def text_of(msg: AnyMessage) -> str:
    """Message text, handling Anthropic's list-of-blocks content."""
    c = msg.content
    if isinstance(c, str):
        return c
    return "".join(b.get("text", "") for b in c if isinstance(b, dict) and b.get("type") == "text")


def transcript(messages: list[AnyMessage], last_n: int = 6) -> str:
    lines = []
    for m in messages:
        if isinstance(m, HumanMessage):
            lines.append(f"Customer: {text_of(m)}")
        elif isinstance(m, AIMessage) and text_of(m).strip():
            lines.append(f"Assistant: {text_of(m)}")
    return "\n".join(lines[-last_n:])


def _say(text: str) -> dict:
    return {"messages": [AIMessage(content=text)]}


# ---------- nodes ----------

def classify(state: SupportState) -> dict:
    r = classify_chain().invoke({"transcript": transcript(state["messages"])})
    # Reset per-turn fields: the thread state persists across turns.
    return {"intent": r.intent, "order_id": r.order_id, "question": r.standalone_question,
            "query": r.standalone_question, "rewrites": 0, "documents": [],
            "relevant": False, "refund": {}, "approval": {}}


def route_intent(state: SupportState) -> str:
    return {"policy_question": "retrieve", "order_status": "order_agent",
            "refund_request": "refund_check", "human_request": "escalate",
            }.get(state["intent"], "chitchat")


def retrieve(state: SupportState) -> dict:
    return {"documents": get_retriever().invoke(state["query"])}


def grade(state: SupportState) -> dict:
    r = grade_chain().invoke({"question": state["question"], "context": format_context(state["documents"])})
    return {"relevant": r.relevant}


def after_grade(state: SupportState) -> str:
    if state["relevant"]:
        return "generate"
    return "rewrite" if state["rewrites"] < MAX_REWRITES else "escalate"


def rewrite(state: SupportState) -> dict:
    q = rewrite_chain().invoke({"question": state["question"], "query": state["query"]})
    return {"query": q.strip(), "rewrites": state["rewrites"] + 1}


def generate(state: SupportState) -> dict:
    a = answer_chain().invoke({"question": state["question"], "context": format_context(state["documents"])})
    return _say(a)


def order_agent(state: SupportState) -> dict:
    return {"messages": [order_agent_chain().invoke({"messages": state["messages"]})]}


def chitchat(state: SupportState) -> dict:
    return _say(chitchat_chain().invoke({"question": state["question"]}))


def escalate(state: SupportState) -> dict:
    ticket = f"TCK-{uuid.uuid4().hex[:6].upper()}"
    if state.get("intent") == "policy_question":
        why = "I couldn't find a reliable answer to that in our knowledge base."
    else:
        why = "I'll connect you with a human agent."
    return _say(f"{why} I've created ticket {ticket} and a member of our team will follow up "
                "during support hours (Mon-Fri 8am-8pm ET, Sat 9am-5pm ET).")


def refund_check(state: SupportState) -> dict:
    oid = state.get("order_id")
    if not oid:
        return {**_say("Happy to help with a refund. What's your order number?"), "refund": {}}
    r = check_refund_eligibility(oid)
    if not r["eligible"]:
        return {**_say(f"Sorry, order {oid} isn't eligible for a refund. {r['reason']}"), "refund": r}
    return {"refund": r}


def after_refund_check(state: SupportState) -> str:
    return "refund_approval" if state.get("refund", {}).get("eligible") else END


def refund_approval(state: SupportState) -> dict:
    """Human-in-the-loop. The graph pauses here (state is checkpointed) until a
    human resumes it with Command(resume={...}). On resume this node re-runs from
    the top, so it must have no side effects before interrupt()."""
    r = state["refund"]
    decision = interrupt({
        "type": "refund_approval",
        "order_id": r["order_id"],
        "amount": r["amount"],
        "items": r["items"],
        "reason": r["reason"],
    })
    return {"approval": decision if isinstance(decision, dict) else {"approved": bool(decision)}}


def refund_finalize(state: SupportState) -> dict:
    r, ap = state["refund"], state["approval"]
    if ap.get("approved"):
        done = issue_refund(r["order_id"], r["amount"])
        return _say(f"Good news: your refund of ${done['amount']:.2f} for order {done['order_id']} was approved "
                    f"(reference {done['reference']}). It goes back to your original payment method and should "
                    "appear in 5 to 7 business days after we receive the returned item.")
    note = ap.get("note") or "it didn't meet our refund criteria"
    return _say(f"I'm sorry, a team member reviewed your refund request for order {r['order_id']} and couldn't "
                f"approve it ({note}). Reply 'human' if you'd like to discuss it with an agent.")


# ---------- graph ----------

def build_graph(checkpointer=None):
    g = StateGraph(SupportState)
    for name, fn in [("classify", classify), ("retrieve", retrieve), ("grade", grade),
                     ("rewrite", rewrite), ("generate", generate), ("order_agent", order_agent),
                     ("chitchat", chitchat), ("escalate", escalate), ("refund_check", refund_check),
                     ("refund_approval", refund_approval), ("refund_finalize", refund_finalize)]:
        g.add_node(name, fn)
    g.add_node("order_tools", ToolNode([get_order_status]))

    g.add_edge(START, "classify")
    g.add_conditional_edges("classify", route_intent,
                            ["retrieve", "order_agent", "refund_check", "escalate", "chitchat"])
    g.add_edge("retrieve", "grade")
    g.add_conditional_edges("grade", after_grade, ["generate", "rewrite", "escalate"])
    g.add_edge("rewrite", "retrieve")
    g.add_conditional_edges("order_agent", tools_condition, {"tools": "order_tools", END: END})
    g.add_edge("order_tools", "order_agent")
    g.add_conditional_edges("refund_check", after_refund_check, ["refund_approval", END])
    g.add_edge("refund_approval", "refund_finalize")
    for terminal in ("generate", "chitchat", "escalate", "refund_finalize"):
        g.add_edge(terminal, END)

    # MemorySaver is in-process. For durable pause/resume across restarts, use
    # langgraph-checkpoint-sqlite / -postgres instead.
    return g.compile(checkpointer=checkpointer or MemorySaver())


if __name__ == "__main__":
    print(build_graph().get_graph().draw_mermaid())
