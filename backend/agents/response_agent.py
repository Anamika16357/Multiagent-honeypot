"""Agent 6: Automated containment and blocked IP registry."""

from __future__ import annotations

import threading
import time
from typing import Any

from state import HoneypotGraphState, make_trace_entry, utc_iso_now

_lock = threading.Lock()
_blocked_ips: dict[str, dict[str, Any]] = {}


def get_blocked_ips_snapshot() -> list[dict[str, Any]]:
    """Return a copy of all currently blocked attacker IP entries."""
    with _lock:
        return list(_blocked_ips.values())


def response_node(state: HoneypotGraphState) -> dict[str, Any]:
    """LangGraph Node 6: Enforce automated block if ml_probability >= 0.90 or risk_score >= 85."""
    t0 = time.perf_counter()
    src_ip = str(state.get("src_ip") or "0.0.0.0")
    ml_prob = float(state.get("ml_probability") or 0.0)
    risk_score = int(state.get("risk_score") or 0)
    severity = str(state.get("severity") or "Low")

    should_block = ml_prob >= 0.90 or risk_score >= 85
    reason = (
        f"Auto-containment triggered (ml_probability={ml_prob:.2f}, risk_score={risk_score})"
        if should_block
        else f"Continuous observation (severity={severity})"
    )
    containment_action = (
        "Blocked IP & Isolated Session"
        if should_block
        else ("Flagged for Telemetry Watch" if risk_score >= 50 else "Captured Telemetry")
    )

    with _lock:
        if should_block and src_ip and src_ip != "0.0.0.0":
            _blocked_ips[src_ip] = {
                "ip": src_ip,
                "blocked_at": utc_iso_now(),
                "reason": reason,
                "risk_score": risk_score,
                "ml_probability": ml_prob,
                "classification": state.get("classification", "Unknown"),
            }
        blocked_list = sorted(_blocked_ips.keys())

    latency_ms = (time.perf_counter() - t0) * 1000.0
    trace = list(state.get("agent_trace") or [])
    trace.append(
        make_trace_entry(
            agent_id="agent-behaviour-analysis",
            agent_name="Response Containment Agent",
            summary=f"{containment_action} for {src_ip} ({len(blocked_list)} total blocked IPs).",
            metrics={
                "blocked": should_block,
                "blocked_count": len(blocked_list),
                "containment_action": containment_action,
            },
            latency_ms=latency_ms,
        )
    )
    return {
        "blocked": should_block,
        "containment_action": containment_action,
        "blocked_ips": blocked_list,
        "agent_trace": trace,
    }
