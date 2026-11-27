"""Run the eval dataset as a Langfuse experiment.

    python -m support.run_eval                          # prompts labelled "production"
    python -m support.run_eval --prompt-label candidate # compare a prompt variant

Each dataset item runs through the full graph (refunds are auto-approved). Two
evaluators score every item:
  * route_accuracy  - deterministic: did the router pick the expected intent?
  * correctness     - LLM-as-judge against the reference answer (0..1)
Open Datasets -> support-assistant-eval in Langfuse to compare runs side by side.
"""
import argparse
import json
import os
import sys
import uuid
from datetime import datetime

from pydantic import BaseModel, Field

from .config import DATA_DIR, langfuse_enabled

DATASET = "support-assistant-eval"

JUDGE_PROMPT = (
    "You are a strict grader for a customer support assistant. Given the customer question, a "
    "reference description of a correct answer, and the assistant's actual answer, score from 0 to 1: "
    "1.0 = fully correct and consistent with the reference, 0.5 = partially correct or missing key "
    "facts, 0.0 = wrong, contradictory, or fabricated. Judge facts, not wording."
)


class Judgement(BaseModel):
    score: float = Field(ge=0, le=1)
    reasoning: str


def ensure_dataset(lf) -> None:
    try:
        lf.get_dataset(DATASET)
        return
    except Exception:
        pass
    lf.create_dataset(name=DATASET, description="VoltKart support assistant regression set")
    for row in json.loads((DATA_DIR / "eval_dataset.json").read_text(encoding="utf-8")):
        lf.create_dataset_item(
            dataset_name=DATASET,
            input={"question": row["question"]},
            expected_output=row["reference"],
            metadata={"expected_intent": row["expected_intent"], "category": row["category"]},
        )
    print(f"Created dataset '{DATASET}'")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--prompt-label", default=os.getenv("PROMPT_LABEL", "production"))
    ap.add_argument("--concurrency", type=int, default=2)
    args = ap.parse_args()
    os.environ["PROMPT_LABEL"] = args.prompt_label
    if not langfuse_enabled():
        sys.exit("Set LANGFUSE_PUBLIC_KEY and LANGFUSE_SECRET_KEY in .env first.")

    from langfuse import Evaluation

    from .graph import build_graph
    from .llm import get_llm
    from .runner import run_turn
    from .tracing import get_lf

    lf = get_lf()
    ensure_dataset(lf)
    graph = build_graph()
    judge = get_llm().with_structured_output(Judgement)

    def task(*, item, **kwargs):
        question = (item["input"] if isinstance(item, dict) else item.input)["question"]
        res = run_turn(graph, question, thread_id=str(uuid.uuid4()), user_id="eval-bot",
                       approver=lambda _payload: {"approved": True}, tags=["support-assistant", "eval"])
        return {"answer": res.answer, "intent": res.intent, "path": res.nodes}

    def route_accuracy(*, input, output, expected_output, metadata=None, **kwargs):
        expected = (metadata or {}).get("expected_intent")
        ok = output["intent"] == expected
        return Evaluation(name="route_accuracy", value=1.0 if ok else 0.0,
                          comment=f"expected={expected} got={output['intent']}")

    def correctness(*, input, output, expected_output, metadata=None, **kwargs):
        j = judge.invoke([("system", JUDGE_PROMPT),
                          ("human", f"Question: {input['question']}\nReference: {expected_output}\n"
                                    f"Assistant answer: {output['answer']}")])
        return Evaluation(name="correctness", value=j.score, comment=j.reasoning)

    run_name = f"{args.prompt_label}-{datetime.now():%Y%m%d-%H%M%S}"
    result = lf.run_experiment(
        name="support-assistant-regression",
        run_name=run_name,
        data=lf.get_dataset(DATASET).items,
        task=task,
        evaluators=[route_accuracy, correctness],
        max_concurrency=args.concurrency,
        metadata={"prompt_label": args.prompt_label},
    )
    print(result.format())
    lf.flush()


if __name__ == "__main__":
    main()
