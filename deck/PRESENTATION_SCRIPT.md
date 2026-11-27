# Presentation script: LangChain, LangGraph and Langfuse

Deck: `deck/out/LangChain_LangGraph_Langfuse.pptx` (19 slides)
Total time: about 30 minutes (22 min talk and demo, 8 min questions)

Legend: **SAY** = spoken text. **DO** = action on screen. **(m:ss)** = running clock.

---

## Before you go on stage (10 minutes)

1. Start Langfuse: `docker compose -f langfuse/docker-compose.yml -f langfuse/docker-compose.override.yml --project-directory langfuse -p langfuse-local up -d`
2. Check `.env` has `LITELLM_API_KEY` and both Langfuse keys, then run `python -m support.seed_prompts`.
3. Open Langfuse at http://localhost:3100 and log in (`admin@local.test`, password from `langfuse/.env`). Keep it in its own window.
4. Open a terminal in the project folder, activate the venv, and run `python -m support.cli` once so imports are warm. Type `/quit`, then start it again right before the demo.
5. Have `deck/screenshots/trace_refund.png` and `trace_policy.png` ready as a fallback if the model or network fails.
6. Test the clicker and make sure slide 13 onward is easy to reach.

---

## Part 1: Opening and why (0:00 to 4:00)

### Slide 1: Title (0:00)
**SAY:** "Welcome. Today is about three tools that work well together: LangChain, LangGraph and Langfuse. LangChain gives you the building blocks, LangGraph decides the flow, and Langfuse shows you what happened. I will explain each one briefly, and then we will watch all three working in a real customer support agent."

### Slide 2: Agenda (0:30)
**SAY:** "Six parts. Why these tools, then LangChain, LangGraph and Langfuse, then a live demo, then lessons. The first four are concepts for developers. The demo ties them together. We will take about 30 minutes including questions, and please interrupt me if something is unclear."

### Slide 3: Why these tools (1:00)
**SAY:** "A single-prompt demo works in an afternoon. Production needs three things the model cannot give you by itself."
- "Orchestration: real tasks need several steps. Retrieve, call a tool, retry, branch. One prompt is not enough."
- "Reliability: models are non-deterministic. You need typed outputs, guardrails, and a human to approve risky actions."
- "Visibility: without traces and evals you cannot tell why an answer was wrong, what it cost, or whether your last change helped."

**SAY:** "So: three tools, three jobs. Compose, orchestrate, observe."

### Slide 4: The stack at a glance (2:30)
**SAY:** "LangChain is the parts: chat models, prompts, parsers, retrievers, tools. LangGraph is the control flow: nodes and edges over shared state, with loops, pause and resume. Langfuse is the observability layer: traces, versioned prompts, datasets and scores."

**SAY:** "The line at the bottom is the one sentence to remember. LangChain builds each step, LangGraph decides the path, Langfuse records every run. They share one callback mechanism, so tracing is one line of code."

**Transition:** "Let us start with the parts."

---

## Part 2: LangChain (4:00 to 8:00)

### Slide 5: Core concepts (4:00)
**SAY:** "Six pieces cover most apps. Chat models give one interface across providers. In our demo we call Gemini through a LiteLLM proxy, and switching models is a one-line change in `.env`. Prompt templates hold reusable instructions with variables. Output parsers give typed results. Tools are functions the model can call. Retrievers fetch context for RAG."

**SAY:** "The key idea is the Runnable interface. Every piece has `invoke`, `stream` and `batch`, so they compose with the pipe operator. That composition is called LCEL."

### Slide 6: A typed intent router (5:30)
**DO:** Point at the code on the slide.

**SAY:** "This is the router from the demo. The model must return an `IntentResult`: an intent from a fixed list of five, an optional order id, and a standalone version of the question. It is a Pydantic model, so the output is validated. We never parse free text and hope."

**SAY:** "Look at the chain. A prompt, then the model with structured output. And notice the prompt is fetched from Langfuse, so it is versioned. The same building blocks give us RAG, with a retriever over four policy documents, and tool calling, where the model calls `get_order_status` and reads the result."

**Code pointer if asked:** `support/chains.py`, `classify_chain()`.

**Transition:** "A chain is a straight line. Real agents branch and loop, and that is where LangGraph comes in."

---

## Part 3: LangGraph (8:00 to 13:00)

### Slide 7: A graph of steps with shared state (8:00)
**SAY:** "LangGraph models your app as a state machine. State is a typed dict passed between nodes. Nodes are plain Python functions that do the work. Edges say what runs next. Conditional edges look at the state and choose the next node."

**DO:** Trace the diagram: START, classify, then four branches.

**SAY:** "Here the classify node picks one of four branches. Policy questions get a retry loop. Orders get a tool loop. Refunds pause for approval. A conditional edge makes each decision from the state."

### Slide 8: What the graph gives you (9:30)
**SAY:** "Four reasons to reach for LangGraph. Checkpointing: state is saved at every step, so any thread can resume. Human in the loop: `interrupt()` pauses for a person. Streaming: you get node updates and tokens for your UI. Multi-agent: supervisors and sub-graphs when you grow."

**DO:** Point at the code on the right.

**SAY:** "This is the whole refund pause. The node calls `interrupt()` with the order and amount. Later, `Command(resume=...)` continues the same thread. In the demo we use checkpointing and interrupt for refunds, and streaming to show progress in the CLI."

### Slide 9: LangChain vs LangGraph (11:00)
**SAY:** "They are not competitors. LangChain is the parts catalog. LangGraph is the wiring diagram. LangChain is for single calls, RAG and extraction. LangGraph is for agents and multi-step workflows, and it adds shared state, checkpoints and human approval."

**SAY:** "The rule of thumb at the bottom: use LangChain components inside LangGraph nodes. That is exactly how this demo is built."

**Transition:** "Now, how do we see what all of this is doing?"

---

## Part 4: Langfuse (13:00 to 17:00)

### Slide 10: See what your app is doing (13:00)
**SAY:** "Langfuse is an open-source LLM engineering platform. You can self-host it with Docker or use Langfuse Cloud. Integration with LangChain and LangGraph is a callback handler: create a `CallbackHandler`, pass it in `config`, done."

**SAY:** "Think of it as a loop you repeat every release. Observe with traces, sessions and cost. Evaluate with datasets, judges and feedback. Improve by editing prompts and comparing runs."

### Slide 11: Features we use (14:30)
**SAY:** "Every one of these is in the demo."
- "Tracing: nested spans for every chain, tool and model call."
- "Sessions and users: group a whole conversation and filter by user."
- "Prompt management: versions and labels, so you change a prompt without a redeploy."
- "Datasets and experiments: a 12-question test set you can run against any prompt or model."
- "Scores: an LLM judge, user feedback and custom metrics."
- "Cost and latency for every step."

### Slide 12: What runs in Docker (15:45)
**SAY:** "If you self-host, here is what runs. Your app sends traces to `langfuse-web`, which serves the UI and the ingestion API. Events go through Redis to `langfuse-worker`, which writes to ClickHouse. Postgres holds users, prompts and datasets. MinIO holds raw events. Our compose file runs seven containers, and the diagram leaves out the optional AI gateway. Plan for 2 to 3 GB of RAM. The UI is on localhost:3100."

**Transition:** "Enough slides. Let us look at the real thing."

---

## Part 5: Live demo (17:00 to 25:00)

### Slide 13: VoltKart support assistant (17:00)
**SAY:** "VoltKart is a fictional electronics store. The agent has four policy documents, five mock orders, and Gemini behind a LiteLLM proxy. Four kinds of requests will take four different paths through the graph. Everything is traced."

### Slide 14: Architecture (17:45)
**SAY:** "Top to bottom: the customer talks to a CLI. The CLI runs the LangGraph workflow. Each node uses LangChain building blocks. Model calls go through the LiteLLM proxy. Every run is traced to Langfuse, and prompts are fetched from it."

### Slide 15: One router, four paths (18:15)
**SAY:** "Classify returns one of five intents. Policy questions go retrieve, grade, generate, with a rewrite loop if retrieval was poor, up to two times, then escalate. Orders use a tool loop. Refunds run rules in code and then an interrupt. Escalate and chitchat are single steps."

### Slide 16: A refund pauses for approval (18:45)
**SAY:** "Five steps. The customer asks. Code checks eligibility: delivered 7 days ago, inside the 30-day window. `interrupt()` pauses the graph and state is checkpointed. A human approves. The graph resumes and the refund is issued."

**SAY:** "Two points. The graph really stops, and when the human answers, the same thread resumes. And the resume is a second run, so it appears as a second trace in the same Langfuse session. Only the step with a side effect needs a person's yes."

**DO:** Switch to the terminal (CLI already started and warm).

### Demo steps (19:30 to 25:00)

**Step 1: policy question with RAG (19:30)**
**DO:** Type `what's your return policy?`
**SAY:** "Watch the checkmarks. classify, retrieve, grade, generate. The CLI prints each node as it runs."
**DO:** Open the trace in Langfuse using the printed link, or the Traces page.
**SAY:** "The same nodes are here as nested spans, each with latency and tokens."

**Step 2: order tool call (21:00)**
**DO:** Type `where is order 1002?`
**SAY:** "order_agent calls the tool, reads the result, and answers with the tracking number. Order, tool, order again."

**Step 3: refund with human approval (21:45)**
**DO:** Type `I want a refund for order 1001`
**SAY:** "The graph has stopped and is waiting for me, the human agent."
**DO:** Type `y` to approve.
**SAY:** "Approved, and the refund reference comes back. In Langfuse there are two traces in the same session."

**Step 4: refund rejected by rules (23:00)**
**DO:** Type `refund order 1003`
**SAY:** "Rejected instantly. This order was delivered 58 days ago. No model made that decision. It is plain code, so no one can talk the assistant into an exception."

**Step 5: escalation and feedback (23:45)**
**DO:** Type `I want to talk to a human`, then `/good`.
**SAY:** "A ticket number is created. And `/good` sends a `user_feedback` score to that trace."

**Step 6: prompt change without redeploy (24:15, optional if time allows)**
**DO:** In Langfuse, open Prompts, edit `support-answer` (for example, "answer in a pirate voice"), set the `production` label on the new version. Chat again after about 60 seconds.
**SAY:** "No code change, no redeploy. The prompt is fetched by label at call time, with about a 60 second cache. In traces, every generation links to the exact prompt version."
**Tip:** If you are short on time, do this edit before you start and just show the result.

### Slide 17: Traces and evals in Langfuse (25:00)
**DO:** Back to the slides.
**SAY:** "On the left, one policy question as a trace. Classify took 5.7 seconds. Retrieve took 0.1 seconds because it is BM25 over local files. Grade took 3.9 seconds. End to end was about 15 seconds and 2,000 tokens. Each LLM call is visible, so we know where to optimise."

**SAY:** "On the right, our 12-question regression set. Routing accuracy was 100 percent, and average correctness from the LLM judge was 0.96. One refund question scored lower than the rest, and that is exactly the item you would open in Langfuse to find out why."

**SAY (honest caveat):** "The LLM judge varies a little between runs, so compare runs against each other rather than trusting a single number. Change a prompt, rerun, and compare."

**Optional DO:** Open Datasets, `support-assistant-eval`, Runs, and show a comparison of `production` versus `candidate`.

---

## Part 6: Wrap-up (25:00 to 30:00)

### Slide 18: Lessons learned (26:00)
**SAY:** "Six lessons. The first two matter most."
1. "Rules in code, language in the model. Refund eligibility is plain code."
2. "Humans before side effects. `interrupt()` guards anything irreversible."
3. "Type your outputs. Pydantic makes routing reliable."
4. "Retry before giving up. Grade, rewrite, retry, then escalate with a ticket."
5. "Version prompts outside the code."
6. "Trace and evaluate from day one. A dataset turns every prompt change into a measurable comparison."

### Slide 19: Next steps (27:30)
**SAY:** "Where to take it next, roughly in order of value."
- "Vector store: swap BM25 for embeddings with Chroma or FAISS. It is one function, `get_retriever()`."
- "Durable checkpoints: Postgres or SQLite, so a paused refund survives a restart. Today it uses in-memory storage."
- "Multi-agent supervisor with sub-graphs."
- "Online evals: run LLM judges on live traffic from Langfuse."
- "Guardrails: PII masking and output checks on every trace."

**SAY:** "The code is in the `support-assistant` repository and I am happy to share it. Questions?"

---

## Questions and answers (28:00 to 30:00 and beyond)

| Question | Answer |
|---|---|
| Why BM25 and not embeddings? | It needs no extra dependency or key. The app only depends on the retriever interface, so `kb.get_retriever()` is the single swap point. |
| What if the process restarts during an approval? | `MemorySaver` is in memory, so the pause is lost. Use the SQLite or Postgres checkpointer. |
| How do prompt changes avoid a redeploy? | `prompt_template()` fetches the prompt by label each call and the SDK caches it for about 60 seconds. The local default is the fallback. |
| Why is a policy answer about 15 seconds? | Three sequential LLM calls (classify, grade, generate). The trace shows exactly which is slowest. A faster model or fewer grading calls are the levers. |
| Why not let the LLM decide refunds? | Money decisions need deterministic rules and an audit trail. The model handles language; code handles policy. |
| Do I need Langfuse to run the app? | No. Without keys it runs untraced, with local default prompts. |
| LangChain or LangGraph, which first? | Start with LangChain components. Add LangGraph when you need loops, branching, state or approval. |
| Can the graph handle many customers at once? | Each conversation is a separate `thread_id`. For production, use a durable checkpointer. |

---

## If something goes wrong

- **Model times out or errors:** say "that is the live model for you", switch to the screenshots in `deck/screenshots/`, and walk the trace.
- **Langfuse is not up:** run the CLI anyway (it works untraced) and use the screenshots for the trace views.
- **Running over time:** skip demo steps 5 and 6, and skip slide 12 detail. Keep slides 16, the refund demo, and slide 18.
- **Running under time:** add the prompt edit live and the `production` versus `candidate` dataset comparison.

## Timing summary

| Section | Slides | Minutes |
|---|---|---|
| Opening and why | 1 to 4 | 4 |
| LangChain | 5 to 6 | 4 |
| LangGraph | 7 to 9 | 5 |
| Langfuse | 10 to 12 | 4 |
| Demo and architecture | 13 to 17 | 8 |
| Wrap-up | 18 to 19 | 3 |
| Questions | | 2 to 8 |
