"""Interactive chat: python -m support.cli

Commands:  /good [comment]  /bad [comment]  rate the last answer (sent to Langfuse as a score)
           /new  start a new conversation (new session)     /quit  exit
"""
import argparse
import time
import uuid

from rich.console import Console
from rich.panel import Panel

from .config import langfuse_enabled

console = Console()

STEP_LABELS = {
    "classify": "understanding your question",
    "retrieve": "searching the knowledge base",
    "grade": "checking the retrieved context",
    "rewrite": "rephrasing the search",
    "generate": "writing the answer",
    "order_agent": "looking up your order",
    "order_tools": "calling the order system",
    "refund_check": "checking refund eligibility",
    "refund_approval": "waiting for approval",
    "refund_finalize": "finishing the refund",
    "escalate": "creating a ticket",
    "chitchat": "replying",
}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--user", default="demo-user", help="Langfuse user id")
    args = ap.parse_args()

    # Heavy imports + connections happen once here, behind a spinner, so the first
    # question doesn't look frozen.
    t0 = time.time()
    with console.status("[bold cyan]Starting up (loading LangChain/LangGraph, connecting to the model and Langfuse)..."):
        from .graph import build_graph
        from .kb import get_retriever
        from .llm import get_llm
        from .prompts import prompt_template
        from .runner import run_turn
        from .tracing import get_lf, score_trace, trace_url

        graph = build_graph()
        get_retriever()
        get_llm()
        if langfuse_enabled():
            get_lf()
            prompt_template("support-classify")  # warm the prompt cache + connection
    console.print(f"[dim]ready in {time.time() - t0:.0f}s[/]")

    thread = str(uuid.uuid4())
    last_trace = None
    console.print(Panel("VoltKart support assistant. Try: 'what's your return policy?', 'where is order 1002?', "
                        "'refund order 1001', 'talk to a human'.\n"
                        + ("Langfuse tracing: [green]ON[/]" if langfuse_enabled()
                           else "Langfuse tracing: [red]OFF[/] (add keys to .env)"), border_style="cyan"))

    while True:
        text = console.input("\n[bold cyan]You:[/] ").strip()
        if not text:
            continue
        if text == "/quit":
            break
        if text == "/new":
            thread, last_trace = str(uuid.uuid4()), None
            console.print("[dim]New conversation started.[/]")
            continue
        if text.startswith(("/good", "/bad")):
            cmd, _, comment = text.partition(" ")
            ok = score_trace(last_trace, "user_feedback", 1.0 if cmd == "/good" else 0.0, comment)
            console.print("[dim]Feedback sent to Langfuse.[/]" if ok else "[dim]Nothing to rate (or tracing is off).[/]")
            continue

        started = time.time()
        with console.status("[bold cyan]Thinking...") as status:

            def on_step(node: str) -> None:
                status.update(f"[bold cyan]{STEP_LABELS.get(node, node)}...")
                console.print(f"[dim]  ✓ {node}[/]")

            def human_approver(payload: dict) -> dict:
                """Plays the support agent: approve or reject the refund the graph paused on."""
                status.stop()  # the spinner would fight with the input prompt
                console.print(Panel(
                    f"Order [bold]{payload['order_id']}[/]  |  ${payload['amount']:.2f}\n"
                    f"Items: {', '.join(payload['items'])}\nEligibility: {payload['reason']}",
                    title="[yellow]Graph paused: refund needs human approval (interrupt)[/]",
                    border_style="yellow"))
                approved = console.input("[yellow]Approve refund? [y/N] [/]").strip().lower() == "y"
                note = "" if approved else console.input("[yellow]Reason for rejecting: [/]").strip()
                status.start()
                return {"approved": approved, "note": note}

            res = run_turn(graph, text, thread_id=thread, user_id=args.user,
                           approver=human_approver, on_step=on_step)

        last_trace = res.trace_id
        console.print(f"[dim]intent: {res.intent}   ({time.time() - started:.1f}s)[/]")
        console.print(f"[bold green]Assistant:[/] {res.answer}")
        if url := trace_url(res.trace_id):
            console.print(f"[dim]trace: {url}[/]")


if __name__ == "__main__":
    main()
