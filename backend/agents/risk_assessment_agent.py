"""Agent 4: Composite 0-100 threat risk scoring and severity evaluation."""

from __future__ import annotations

import time
from typing import Any

from state import HoneypotGraphState, make_trace_entry

_TECHNIQUE_WEIGHTS: dict[str, int] = {
    "T1105": 28,  # Ingress Tool Transfer
    "T1548": 24,  # Privilege Escalation
    "T1552": 22,  # Unsecured Credentials
    "T1110": 15,  # Brute Force
    "T1082": 12,  # System Information Discovery
}


def compute_risk(state: HoneypotGraphState) -> tuple[int, str]:
    """Calculate a clamped 0-100 risk_score and discrete severity label."""
    ml_prob = float(state.get("ml_probability") or 0.0)
    techniques = state.get("mitre_techniques") or []
    failed_logins = int(state.get("failed_logins") or 0)
    command_frequency = int(state.get("command_frequency") or 0)
    command = str(state.get("command") or "").lower()

    score = ml_prob * 48.0

    if techniques:
        top_weight = max(_TECHNIQUE_WEIGHTS.get(t["id"], 8) for t in techniques)
        extra = max(0, len(techniques) - 1) * 5
        score += top_weight + extra

    score += min(18, failed_logins * 4)
    score += min(10, command_frequency)

    if any(tok in command for tok in ("| sh", "| bash", "/etc/shadow", "id_rsa", ".aws/credentials", "rm -rf")):
        score += 12

    risk_score = max(0, min(100, int(round(score))))

    if risk_score >= 85:
        severity = "Critical"
    elif risk_score >= 65:
        severity = "High"
    elif risk_score >= 35:
        severity = "Medium"
    else:
        severity = "Low"

    return risk_score, severity


def risk_assessment_node(state: HoneypotGraphState) -> dict[str, Any]:
    """LangGraph Node 4: Compute composite 0-100 risk_score and severity."""
    t0 = time.perf_counter()
    risk_score, severity = compute_risk(state)
    latency_ms = (time.perf_counter() - t0) * 1000.0

    trace = list(state.get("agent_trace") or [])
    trace.append(
        make_trace_entry(
            agent_id="agent-risk-assessment",
            agent_name="Risk Assessment Agent",
            summary=f"Computed risk_score={risk_score}/100 ({severity}) for {state.get('src_ip', '0.0.0.0')}.",
            metrics={
                "risk_score": risk_score,
                "severity": severity,
                "ml_probability": state.get("ml_probability", 0.0),
            },
            latency_ms=latency_ms,
        )
    )
    return {
        "risk_score": risk_score,
        "severity": severity,
        "agent_trace": trace,
    }
