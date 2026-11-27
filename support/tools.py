"""Mock order system. Dates in orders.json are relative so the demo never goes stale."""
import json
import uuid
from datetime import date, timedelta

from langchain_core.tools import tool

from .config import DATA_DIR

RETURN_WINDOW_DAYS = 30
_REFUNDED: dict[str, str] = {}  # order_id -> refund reference (in-memory)


def _load_orders() -> dict[str, dict]:
    raw = json.loads((DATA_DIR / "orders.json").read_text(encoding="utf-8"))
    return {o["order_id"]: o for o in raw}


def find_order(order_id: str) -> dict | None:
    order = _load_orders().get(str(order_id).strip().lstrip("#"))
    if order is None:
        return None
    today = date.today()
    out = dict(order)
    if "delivered_days_ago" in out:
        out["delivered_on"] = (today - timedelta(days=out.pop("delivered_days_ago"))).isoformat()
    if "shipped_days_ago" in out:
        out["shipped_on"] = (today - timedelta(days=out.pop("shipped_days_ago"))).isoformat()
    if "eta_days_from_now" in out:
        out["estimated_delivery"] = (today + timedelta(days=out.pop("eta_days_from_now"))).isoformat()
    return out


@tool
def get_order_status(order_id: str) -> dict:
    """Look up a VoltKart order by its order number (digits only, e.g. "1002").

    Returns status (processing, shipped or delivered), items, total, tracking
    number, carrier and relevant dates, or an error if the order is not found.
    """
    order = find_order(order_id)
    return order if order else {"error": f"No order found with number {order_id}."}


def check_refund_eligibility(order_id: str) -> dict:
    """Deterministic business rules for refunds (deliberately not left to the LLM)."""
    order = find_order(order_id)
    if order is None:
        return {"eligible": False, "order_id": order_id, "reason": "I couldn't find that order number."}
    base = {"order_id": order["order_id"], "amount": order["total"],
            "items": [i["name"] for i in order["items"]]}
    if order["order_id"] in _REFUNDED:
        return {**base, "eligible": False, "reason": "This order has already been refunded."}
    if order["status"] != "delivered":
        return {**base, "eligible": False,
                "reason": f"The order is still '{order['status']}'. Refunds start after delivery "
                          "(an order that is still processing can simply be cancelled)."}
    if any(i.get("final_sale") for i in order["items"]):
        return {**base, "eligible": False,
                "reason": "It contains a final-sale clearance item, which can't be returned."}
    delivered = date.fromisoformat(order["delivered_on"])
    days = (date.today() - delivered).days
    if days > RETURN_WINDOW_DAYS:
        return {**base, "eligible": False,
                "reason": f"It was delivered {days} days ago, outside our {RETURN_WINDOW_DAYS}-day return window."}
    return {**base, "eligible": True, "reason": f"Delivered {days} days ago, within the return window."}


def issue_refund(order_id: str, amount: float) -> dict:
    """Side-effecting action. Only called after human approval."""
    ref = f"RF-{uuid.uuid4().hex[:8].upper()}"
    _REFUNDED[order_id] = ref
    return {"order_id": order_id, "amount": amount, "reference": ref}
