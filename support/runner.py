"""Run one customer turn through the graph, handling human-approval interrupts.

Shared by the interactive CLI and the evaluation script.
"""
from dataclasses import dataclass, field
from typing import Callable, Optional

from langchain_core.messages import AIMessage, HumanMessage
from langgraph.types import Command

from .graph import text_of
from .tracing import build_config, flush

Approver = Callable[[dict], dict]


@dataclass
class TurnResult:
    answer: str
    intent: Optional[str]
    nodes: list[str] = field(default_factory=list)
    trace_id: Optional[str] = None
    paused_for_approval: bool = False


def run_turn(graph, text: str, *, thread_id: str, session_id: Optional[str] = None,
             user_id: str = "demo-user", approver: Optional[Approver] = None,
             on_step: Optional[Callable[[str], None]] = None,
             tags: Optional[list[str]] = None) -> TurnResult:
    config, handler = build_config(thread_id, session_id, user_id, tags)
    payload = {"messages": [HumanMessage(content=text)]}
    nodes: list[str] = []
    paused = False

    while True:
        for update in graph.stream(payload, config, stream_mode="updates"):
            for node in update:
                if node.startswith("__"):
                    continue
                nodes.append(node)
                if on_step:
                    on_step(node)
        snapshot = graph.get_state(config)
        pending = [i for t in snapshot.tasks for i in t.interrupts]
        if not pending:
            break
        paused = True
        # Resume with the human's decision. The resume is a second graph run, so it
        # shows up as a second trace in the same Langfuse session.
        decision = approver(pending[0].value) if approver else {"approved": False, "note": "no approver available"}
        payload = Command(resume=decision)

    values = graph.get_state(config).values
    last_ai = next((m for m in reversed(values["messages"]) if isinstance(m, AIMessage) and text_of(m).strip()), None)
    flush()
    return TurnResult(answer=text_of(last_ai) if last_ai else "", intent=values.get("intent"),
                      nodes=nodes, trace_id=getattr(handler, "last_trace_id", None),
                      paused_for_approval=paused)
