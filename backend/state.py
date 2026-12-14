"""Shared state definitions and helper schemas for the 6-agent honeypot pipeline."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, TypedDict


def utc_iso_now() -> str:
    """Return an ISO-8601 UTC timestamp string."""
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def make_trace_entry(
    agent_id: str,
    agent_name: str,
    summary: str,
    metrics: dict[str, Any],
    latency_ms: float,
) -> dict[str, Any]:
    """Build a standardized trace record appended by each LangGraph agent node."""
    return {
        "agent_id": agent_id,
        "agent_name": agent_name,
        "summary": summary,
        "metrics": metrics,
        "timestamp": utc_iso_now(),
        "latency_ms": round(latency_ms, 2),
    }


class HoneypotGraphState(TypedDict, total=False):
    """State passed sequentially through all 6 LangGraph agent nodes."""

    raw_event: dict[str, Any]
    event_id: str
    timestamp: str
    session_id: str
    src_ip: str
    dst_port: int
    protocol: str
    event_type: str
    command: str
    username: str
    sensor: str
    session_duration: float
    command_frequency: int
    unique_commands: int
    failed_logins: int
    classification: str
    ml_probability: float
    mitre_techniques: list[dict[str, str]]
    mitre_tactics: list[str]
    risk_score: int
    severity: str
    deception_action: str
    deception_executed: bool
    deception_hostname: str
    deception_ssh_version: str
    blocked: bool
    containment_action: str
    blocked_ips: list[str]
    skip_side_effects: bool
    agent_trace: list[dict[str, Any]]
