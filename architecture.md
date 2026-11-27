# Architecture

VoltKart support assistant: a customer-support agent built with LangChain (components), LangGraph (orchestration) and Langfuse (observability and evaluation). This page shows the layers, the AI terms used and where each one lives in the code.

## Layered view

```mermaid
flowchart TB
  U["Customer"] --> CLI

  subgraph IF["Interface"]
    CLI["CLI, streaming progress, user feedback<br/>cli.py, runner.py"]
  end

  CLI --> ORCH

  subgraph ORCH["Orchestration: LangGraph (graph.py)"]
    ST["Typed state + checkpointing"]
    RT["Intent routing"]
    RL["Retry loops: grade, rewrite"]
    HI["Human approval: interrupt()"]
  end

  ORCH --> COMP

  subgraph COMP["Components: LangChain"]
    PR["Prompts<br/>prompts.py"]
    CH["Chains, LCEL<br/>chains.py"]
    TO["Typed output, Pydantic"]
    RE["Retriever: BM25 + chunks<br/>kb.py"]
    TL["Tool calling: order lookup<br/>tools.py"]
  end

  COMP --> GW["Model gateway: LiteLLM proxy to Gemini<br/>llm.py"]

  subgraph GR["Guardrails"]
    G1["Refund rules in code, not the LLM"]
    G2["Answer only from retrieved text"]
    G3["Typed output validation"]
    G4["Grading and max 2 retries"]
    G5["Human approves every refund"]
  end

  subgraph DATA["Knowledge and data"]
    D1["Policy docs: 4 markdown files"]
    D2["Orders: 5 mock records"]
    D3["Eval set: 12 questions"]
    D4["Checkpoints: in memory"]
  end

  subgraph LF["Observability and evaluation: Langfuse"]
    L1["Tracing: nested spans"]
    L2["Prompt management: versions, labels"]
    L3["Datasets: 12 test items"]
    L4["Evals: route check + LLM judge"]
    L5["User feedback scores"]
  end

  ORCH -. traces .-> LF
  COMP -. traces .-> LF
  LF -. prompts .-> PR
  RE --> D1
  TL --> D2
  ST --> D4
  L3 --> D3
```

## Graph routing

```mermaid
flowchart LR
  S(["START"]) --> classify
  classify -->|policy_question| retrieve --> grade
  grade -->|relevant| generate --> FIN(["END"])
  grade -->|not relevant| rewrite --> retrieve
  grade -->|retries used up| escalate
  classify -->|order_status| order_agent
  order_agent -->|tool call| order_tools --> order_agent
  order_agent -->|no tool call| FIN
  classify -->|refund_request| refund_check
  refund_check -->|ineligible| FIN
  refund_check -->|eligible| refund_approval --> refund_finalize --> FIN
  classify -->|human_request| escalate
  classify -->|chitchat| chitchat
  escalate --> FIN
  chitchat --> FIN
```

`python -m support.graph` prints the same graph as a Mermaid diagram generated from the code.

## AI terms and where they are

| Term | What it is here | Files |
|---|---|---|
| Orchestration | A stateful graph decides which step runs next | `graph.py` |
| Intent routing | `classify` picks one of five intents, a conditional edge routes | `chains.py`, `graph.py` |
| Corrective RAG | retrieve, grade, rewrite, retry up to 2 times, then escalate | `graph.py`, `kb.py` |
| RAG | BM25 search over 4 policy files, then an answer from that context | `kb.py`, `chains.py` |
| Chunking | 500-character chunks with 60 overlap | `kb.py` |
| Structured output | Pydantic models force a typed router and grader reply | `chains.py` |
| Prompt management | Six prompts stored, versioned and labelled in Langfuse | `prompts.py`, `seed_prompts.py` |
| LCEL chains | `prompt \| model \| parser` pipelines | `chains.py` |
| Tool calling | The model calls `get_order_status`, a `ToolNode` runs it | `tools.py`, `graph.py` |
| Human-in-the-loop | `interrupt()` pauses until a person approves a refund | `graph.py`, `runner.py` |
| Checkpointing | State saved per thread so a paused run can resume | `graph.py` |
| Model gateway | A LiteLLM proxy in front of Gemini | `llm.py` |
| Tracing | Nested spans with tokens, cost and latency | `tracing.py` |
| Sessions and users | Group traces into conversations, filter by user | `tracing.py` |
| Datasets and experiments | A 12-question regression set run against any prompt label | `run_eval.py` |
| Evals | `route_accuracy` (code) and `correctness` (LLM-as-judge) | `run_eval.py` |
| User feedback | `/good` and `/bad` stored as a score on the trace | `cli.py`, `tracing.py` |

## Guardrails in the app

1. Refund eligibility is plain code, so the model can't be argued into a refund.
2. The answer prompt says to use only the retrieved context, and to say "I don't know" otherwise.
3. Pydantic validation rejects replies outside the allowed shape, such as an unknown intent.
4. The grade step and the 2-retry cap stop weak answers, then escalate with a ticket.
5. A human approves every refund before `issue_refund` runs.

## Not implemented

- Input and output filtering such as PII masking or toxicity checks.
- Prompt-injection detection.
- Embeddings and a vector store (retrieval uses BM25 keywords).
- Online evals on live traffic.
- Durable checkpoints (they are in memory only).
- Multi-agent supervisors, caching and rate limiting.
