# VoltKart Support Assistant: LangChain + LangGraph + Langfuse demo

A customer-support assistant for a fictional electronics store. One small app that shows what
each tool is for:

| Tool | Role in this app | Where |
|---|---|---|
| **LangChain** | Components: managed prompts, LCEL chains, structured output, RAG retriever, tool calling | `support/chains.py`, `kb.py`, `tools.py`, `prompts.py` |
| **LangGraph** | Control flow: intent routing, corrective-RAG loop, tool loop, human-in-the-loop refund approval, checkpointed state | `support/graph.py` |
| **Langfuse** | Tracing, sessions/users, prompt management and versioning, datasets, experiments, LLM-as-judge scores, user feedback | `support/tracing.py`, `prompts.py`, `seed_prompts.py`, `run_eval.py` |

## Setup

```bash
python -m venv .venv
.venv\Scripts\activate            # Windows  (macOS/Linux: source .venv/bin/activate)
pip install -r requirements.txt
copy .env.example .env            # then fill in the keys
```

`.env` needs `LITELLM_API_KEY` (plus `LITELLM_BASE_URL` and `LITELLM_MODEL`, already defaulted in `.env.example`). The model is called through the LiteLLM proxy's OpenAI-compatible API; a leading `litellm_proxy/` in the model name is stripped automatically. For Langfuse, create a project at https://cloud.langfuse.com (or
self-host) and add `LANGFUSE_PUBLIC_KEY` / `LANGFUSE_SECRET_KEY`. Without Langfuse keys the app
still runs, just untraced.

## Local Langfuse (Docker)

`langfuse/` holds Langfuse's official compose file plus a local override (all ports bound to
`127.0.0.1`, Postgres not published, web UI on **http://localhost:3100**). Secrets and the first-boot
org/project/admin user/API keys live in `langfuse/.env` (gitignored); the app's `.env` points at them.

```bash
# start (first run pulls ~2 GB of images)
docker compose -f langfuse/docker-compose.yml -f langfuse/docker-compose.override.yml --project-directory langfuse -p langfuse-local up -d
# stop (add -v to also delete all data)
docker compose -p langfuse-local down
```

Log in with `admin@local.test` and the `LANGFUSE_INIT_USER_PASSWORD` from `langfuse/.env`.
The stack needs about 2-3 GB of RAM.

## The graph

```
START -> classify --+-- policy_question -> retrieve -> grade --+-- relevant ----> generate -> END
                    |                         ^                +-- not relevant -> rewrite --^   (max 2x)
                    |                                          +-- out of retries -> escalate
                    +-- order_status ---> order_agent <-> order_tools -> END
                    +-- refund_request -> refund_check -+-- ineligible -> END
                    |                                   +-- eligible -> refund_approval [interrupt]
                    |                                                       -> refund_finalize -> END
                    +-- human_request --> escalate -> END
                    +-- chitchat -------> chitchat -> END
```

`python -m support.graph` prints the Mermaid diagram.

## Demo script (about 15 minutes)

**1. Plain LangChain chain, traced** (`python -m support.demo_chain "Can I return a laptop?"`)
Prompt | model | structured output, then retrieval + generation. In Langfuse, open the trace and show
the nested spans, token counts, cost and latency.

**2. LangGraph agent** (`python -m support.cli`)
Try these in one conversation:
- `what's your return policy?` shows RAG with grading. Try a vaguely worded question to see `rewrite -> retrieve` loop.
- `where is order 1002?` shows tool calling (`order_agent -> order_tools -> order_agent`).
- `I want a refund for order 1001` pauses the graph for **human approval** (`interrupt`). Approve or reject at the prompt.
- `refund order 1003` is rejected by deterministic business rules (outside the 30-day window); no LLM involved in that decision.
- `I want to talk to a human` shows escalation with a ticket number.

The CLI prints the graph path taken for each turn. Open the same turn in Langfuse and the trace shows the same nodes.
Note that the refund approval resume appears as a second trace in the same **session**.

**3. Feedback scores**: type `/good` or `/bad some comment` after an answer. It appears as a `user_feedback` score on that trace.

**4. Prompt management**
```bash
python -m support.seed_prompts
```
In the Langfuse UI go to Prompts, edit `support-answer` (e.g. "answer in a pirate voice"), set the `production` label on the new
version, and chat again within about 60 seconds. No redeploy needed. Generations in traces link to the exact prompt version.

**5. Evaluation and experiments**
```bash
python -m support.seed_prompts --bump          # creates a 'candidate' version of each prompt
python -m support.run_eval                     # baseline: production prompts
python -m support.run_eval --prompt-label candidate
```
Edit the candidate prompts in the UI between runs. In Langfuse go to Datasets, `support-assistant-eval`, Runs and compare
`route_accuracy` and `correctness` (LLM-as-judge), cost and latency between runs.

## Notes and extension ideas
- Checkpointing uses in-memory `MemorySaver`. Swap in `langgraph-checkpoint-sqlite`/`-postgres` so a paused refund survives a restart.
- Retrieval is BM25 for zero extra dependencies. Swap `kb.get_retriever()` for Chroma/FAISS plus an embedding model.
- Mock data lives in `data/` (policies in `data/policies/*.md`, orders in `data/orders.json` with dates relative to today).
- Refunds are in-memory and reset when the process restarts.
- Model is set by `LITELLM_MODEL`; switching models is a one-line `.env` change.
- Extra ideas: a supervisor multi-agent variant, online LLM-as-judge evaluators configured in the Langfuse UI, guardrails/PII masking on traces.
