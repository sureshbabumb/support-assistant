"""Stage 1-2 demo, plain LangChain (no graph): python -m support.demo_chain "your question"

Shows LCEL composition, structured output, retrieval, and Langfuse tracing of a
simple chain, before LangGraph adds routing, loops and human approval.

The three steps run under one parent span so Langfuse shows a single nested trace
(each chain invoked on its own would otherwise become a separate trace).
"""
import sys
from contextlib import ExitStack

from rich.console import Console

from .chains import answer_chain, classify_chain
from .config import langfuse_enabled
from .kb import format_context, get_retriever
from .tracing import build_config, flush, trace_url

console = Console()


def main() -> None:
    question = " ".join(sys.argv[1:]) or "How long do I have to return a laptop?"
    config, _ = build_config(thread_id="chain-demo", tags=["support-assistant", "chain-demo"])

    span, trace_id = None, None
    with ExitStack() as stack:
        if langfuse_enabled():
            from langfuse import propagate_attributes

            from .tracing import get_lf

            lf = get_lf()
            stack.enter_context(propagate_attributes(
                trace_name="chain-demo", session_id="chain-demo", user_id="demo-user",
                tags=["support-assistant", "chain-demo"]))
            span = stack.enter_context(lf.start_as_current_observation(
                as_type="span", name="support-chain-demo", input={"question": question}))
            trace_id = lf.get_current_trace_id()

        # 1) Prompt | model | structured-output parser
        intent = classify_chain().invoke({"transcript": f"Customer: {question}"}, config)
        console.print(f"[bold]Structured output:[/] {intent!r}")

        # 2) Retrieval + generation, composed as a chain
        docs = get_retriever().invoke(question, config)
        console.print(f"[bold]Retrieved:[/] {[d.metadata['source'] for d in docs]}")
        answer = answer_chain().invoke({"question": question, "context": format_context(docs)}, config)
        console.print(f"[bold green]Answer:[/] {answer}")
        if span:
            span.update(output={"intent": intent.intent, "answer": answer})

    flush()
    if url := trace_url(trace_id):
        console.print(f"[dim]trace: {url}[/]")
    console.print(f"[dim]trace_id={trace_id}[/]")


if __name__ == "__main__":
    main()
