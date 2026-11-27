"""Push the local default prompts to Langfuse prompt management.

    python -m support.seed_prompts            # create missing prompts (label: production)
    python -m support.seed_prompts --bump     # also create a new version of every prompt, label: candidate

After seeding, edit a prompt in the Langfuse UI (Prompts) and the app picks up the
change within ~60s. Use the `candidate` label with PROMPT_LABEL=candidate to A/B
a change via `python -m support.run_eval --prompt-label candidate`.
"""
import argparse
import sys

from .config import langfuse_enabled
from .prompts import DEFAULTS


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--bump", action="store_true", help="create a new version labelled 'candidate'")
    args = ap.parse_args()
    if not langfuse_enabled():
        sys.exit("Set LANGFUSE_PUBLIC_KEY and LANGFUSE_SECRET_KEY in .env first.")

    from .tracing import get_lf

    lf = get_lf()
    for name, text in DEFAULTS.items():
        try:
            lf.get_prompt(name, label="production")
            exists = True
        except Exception:
            exists = False
        if not exists:
            lf.create_prompt(name=name, prompt=text, labels=["production"], type="text",
                             commit_message="Initial version from local defaults")
            print(f"created  {name} (production)")
        elif args.bump:
            lf.create_prompt(name=name, prompt=text, labels=["candidate"], type="text",
                             commit_message="Candidate version - edit me in the UI")
            print(f"new ver  {name} (candidate)")
        else:
            print(f"exists   {name}")
    lf.flush()


if __name__ == "__main__":
    main()
